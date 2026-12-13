// Who is signed in, signing in and out, and the one-time links with which people set their password.
// There is no registration: accounts are created by staff in the admin area.
import { clientAddress, isToken, keyedHash, passwordDigest, randomToken, readCookie, sha256Hex } from './security.js';

/** The two separate areas, each on its own host. A session of one never opens the other. */
export const AREAS = {
  admin: { key: 'admin', role: 'staff', cookie: 'lohre_admin', sessionDays: 7 },
  portal: { key: 'portal', role: 'client', cookie: 'lohre_portal', sessionDays: 14 },
};

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 200;
export const LINK_DAYS = 7;
export const IDLE_HOURS = 12; // a session ends after this long without a request
const WINDOW = "interval '15 minutes'";
const MAX_FAILS_PER_EMAIL = 5;
const MAX_FAILS_PER_ADDRESS = 30;
const BCRYPT_COST = 12; // about 0.3 seconds per password in the database

// bcrypt hash of random text nobody knows. When no account matches, the password is checked against
// it, so a wrong email takes exactly as long as a wrong password and reveals nothing.
const NO_ACCOUNT_HASH = '$2a$12$BNlODKaiybyxSGETEIYxouxrhGQoB3rl2svIiIa9flPL.ZtPB3P5K';

// On https the "__Host-" prefix ties the cookie to this exact host; it cannot be set from a subdomain
const cookieName = (area, url) => (url.protocol === 'https:' ? `__Host-${area.cookie}` : area.cookie);

function sessionCookie(area, url, value, maxAge) {
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${cookieName(area, url)}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}
export const clearedCookie = (area, url) => sessionCookie(area, url, '', 0);

/** The signed-in person of this request, or null. */
export async function currentUser({ request, url, db, area, waitUntil }) {
  const token = readCookie(request, cookieName(area, url));
  if (!isToken(token)) return null;
  const sessionId = await sha256Hex(token);
  const row = await db.one(
    `SELECT u.id, u.role, u.name, u.email, u.client_id, u.is_owner,
            (s.last_seen_at < now() - interval '5 minutes') AS stale,
            c.name AS client_name, c.country AS client_country, c.location AS client_location,
            c.account_manager_id, c.client_read_at
     FROM portal.sessions s
     JOIN portal.users u ON u.id = s.user_id
     LEFT JOIN portal.clients c ON c.id = u.client_id
     WHERE s.id = $1 AND s.expires_at > now() AND s.last_seen_at > now() - make_interval(hours => $2)
       AND u.status = 'active' AND u.role = $3 AND (u.client_id IS NULL OR c.archived_at IS NULL)`,
    [sessionId, IDLE_HOURS, area.role],
  );
  if (!row) return null;
  if (row.stale) waitUntil(db.query('UPDATE portal.sessions SET last_seen_at = now() WHERE id = $1', [sessionId]).catch(() => {}));
  return { ...row, sessionId };
}

/**
 * Counts and records one password attempt. Returns null when this email or this network address
 * has had too many wrong attempts in the last 15 minutes; then the password is not even looked at.
 */
async function admitAttempt({ request, env, db }, email) {
  const [emailHash, addressHash] = await Promise.all([
    keyedHash(env, 'email', email.toLowerCase()),
    keyedHash(env, 'address', clientAddress(request)),
  ]);
  // One transaction. The locks make attempts for the same email or from the same address wait
  // for each other, so many parallel requests cannot slip past the limit.
  const results = await db.batch([
    ['SELECT pg_advisory_xact_lock(1, hashtext($1))', [emailHash]],
    ['SELECT pg_advisory_xact_lock(2, hashtext($1))', [addressHash]],
    [`WITH recent AS (
        SELECT count(*) FILTER (WHERE email_hash = $1) AS by_email, count(*) FILTER (WHERE ip_hash = $2) AS by_address
        FROM portal.login_attempts
        WHERE NOT ok AND at > now() - ${WINDOW} AND (email_hash = $1 OR ip_hash = $2)
      ), added AS (
        INSERT INTO portal.login_attempts (email_hash, ip_hash, ok)
        SELECT $1, $2, false FROM recent WHERE by_email < $3 AND by_address < $4
        RETURNING id
      )
      SELECT (SELECT id FROM added) AS attempt_id`, [emailHash, addressHash, MAX_FAILS_PER_EMAIL, MAX_FAILS_PER_ADDRESS]],
  ]);
  const attemptId = results[2][0]?.attempt_id;
  return attemptId ? { attemptId, emailHash } : null;
}

/**
 * Checks email and password. Returns { user, cookie } on success, { locked: true } after too many
 * wrong attempts, or {} when email and password do not match an account of this area.
 */
export async function signIn({ request, url, env, db, area }, email, password) {
  const attempt = await admitAttempt({ request, env, db }, email);
  if (!attempt) return { locked: true };
  const { attemptId, emailHash } = attempt;

  const digest = await passwordDigest(password);
  const user = await db.one(
    `SELECT u.id, u.name, u.role, u.status, (c.archived_at IS NOT NULL) AS archived,
            COALESCE(crypt($2, COALESCE(u.password_hash, $3)) = u.password_hash, false) AS password_ok
     FROM (SELECT $1::citext AS email) wanted
     LEFT JOIN portal.users u ON u.email = wanted.email
     LEFT JOIN portal.clients c ON c.id = u.client_id`,
    [email, digest, NO_ACCOUNT_HASH],
  );
  if (!user.password_ok || user.status !== 'active' || user.role !== area.role || user.archived) {
    await audit(db, user.password_ok ? user.id : null, 'sign_in_refused', null, { area: area.key });
    return {};
  }

  const oldToken = readCookie(request, cookieName(area, url));
  const session = await newSession({ request, url, area }, user.id);
  await db.batch([
    session.insert,
    ['UPDATE portal.users SET last_login_at = now() WHERE id = $1', [user.id]],
    ['UPDATE portal.login_attempts SET ok = true WHERE id = $1', [attemptId]],
    // A correct password clears the wrong attempts for this email; old rows go after two days
    [`DELETE FROM portal.login_attempts WHERE (email_hash = $1 AND NOT ok) OR at < now() - interval '2 days'`, [emailHash]],
    // The session of the cookie that was sent along ends, and so do sessions that have run out
    [`DELETE FROM portal.sessions WHERE id = $1 OR expires_at < now() OR last_seen_at < now() - make_interval(hours => $2)`,
      [isToken(oldToken) ? await sha256Hex(oldToken) : '', IDLE_HOURS]],
    [`DELETE FROM portal.access_links WHERE expires_at < now() - interval '30 days'`],
    auditEntry(user.id, 'sign_in', null, { area: area.key }),
  ]);
  return { user, cookie: session.cookie };
}

/** A new session: the cookie for the browser and the statement that stores its hash. */
async function newSession({ request, url, area }, userId) {
  const token = randomToken();
  const agent = (request.headers.get('User-Agent') || '').slice(0, 300);
  return {
    cookie: sessionCookie(area, url, token, area.sessionDays * 86400),
    insert: [
      `INSERT INTO portal.sessions (id, user_id, expires_at, user_agent) VALUES ($1, $2, now() + make_interval(days => $3), $4)`,
      [await sha256Hex(token), userId, area.sessionDays, agent],
    ],
  };
}

export async function signOut({ db, area, url, user }) {
  await db.batch([
    ['DELETE FROM portal.sessions WHERE id = $1', [user.sessionId]],
    auditEntry(user.id, 'sign_out', null, { area: area.key }),
  ]);
  return clearedCookie(area, url);
}

/** Returns a message when the password cannot be accepted, otherwise ''. */
export function passwordProblem(password, repeat, email = '') {
  if (password.length < PASSWORD_MIN) return `Your password needs at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Your password can have at most ${PASSWORD_MAX} characters.`;
  if (new Set(password).size < 5) return 'Please choose a password with more different characters.';
  if (email && password.toLowerCase() === email.toLowerCase()) return 'Please do not use your email address as the password.';
  if (password !== repeat) return 'The two passwords are not the same.';
  return '';
}

/**
 * A new one-time link for a person. Earlier unused links of that person stop working.
 * Returns the token; only its hash is stored, so the link can be shown exactly once.
 */
export async function createLink(db, { purpose, userId, createdBy, clientId = null }) {
  const token = randomToken();
  await db.batch([
    ['DELETE FROM portal.access_links WHERE user_id = $1 AND used_at IS NULL', [userId]],
    [`INSERT INTO portal.access_links (id, purpose, user_id, created_by, expires_at) VALUES ($1, $2, $3, $4, now() + make_interval(days => $5))`,
      [await sha256Hex(token), purpose, userId, createdBy, LINK_DAYS]],
    auditEntry(createdBy, 'link_created', clientId, { purpose, for: userId }),
  ]);
  return token;
}

/** The person a link belongs to, if the link can still be used in this area. */
export async function findLink(db, area, token) {
  if (!isToken(token)) return null;
  return db.one(
    `SELECT l.purpose, u.name, u.email
     FROM portal.access_links l JOIN portal.users u ON u.id = l.user_id
     WHERE l.id = $1 AND l.used_at IS NULL AND l.expires_at > now() AND l.purpose IN ('invite', 'reset')
       AND u.status = 'active' AND u.role = $2
       AND NOT EXISTS (SELECT 1 FROM portal.clients c WHERE c.id = u.client_id AND c.archived_at IS NOT NULL)`,
    [await sha256Hex(token), area.role],
  );
}

/** Uses up a link and sets the password in one step, so a link works exactly once. Signs the person in. */
export async function redeemLink(ctx, token, password) {
  const { db, area } = ctx;
  if (!isToken(token)) return null;
  const digest = await passwordDigest(password);
  const user = await db.one(
    `WITH link AS (
       UPDATE portal.access_links l SET used_at = now()
       FROM portal.users u
       WHERE l.id = $1 AND l.used_at IS NULL AND l.expires_at > now() AND l.purpose IN ('invite', 'reset')
         AND u.id = l.user_id AND u.status = 'active' AND u.role = $3
         AND NOT EXISTS (SELECT 1 FROM portal.clients c WHERE c.id = u.client_id AND c.archived_at IS NOT NULL)
       RETURNING l.user_id, l.purpose
     ), changed AS (
       UPDATE portal.users u SET password_hash = crypt($2, gen_salt('bf', ${BCRYPT_COST})), password_set_at = now()
       FROM link WHERE u.id = link.user_id
       RETURNING u.id, u.name, u.client_id, link.purpose
     ), ended AS (
       DELETE FROM portal.sessions s USING changed WHERE s.user_id = changed.id
     )
     SELECT id, name, client_id, purpose FROM changed`,
    [await sha256Hex(token), digest, area.role],
  );
  if (!user) return null;
  const session = await newSession(ctx, user.id);
  await db.batch([
    session.insert,
    ['UPDATE portal.users SET last_login_at = now() WHERE id = $1', [user.id]],
    auditEntry(user.id, 'password_set', user.client_id, { by: user.purpose }),
  ]);
  return { user, cookie: session.cookie };
}

/**
 * Changes the password of the signed-in person after checking the current one. Other devices are
 * signed out. Returns 'locked' after too many wrong attempts, false for a wrong current password.
 */
export async function changePassword(ctx, current, next) {
  const { db, user } = ctx;
  const attempt = await admitAttempt(ctx, user.email);
  if (!attempt) return 'locked';
  const [currentDigest, nextDigest] = await Promise.all([passwordDigest(current), passwordDigest(next)]);
  const row = await db.one(
    `UPDATE portal.users SET password_hash = crypt($3, gen_salt('bf', ${BCRYPT_COST})), password_set_at = now()
     WHERE id = $1 AND password_hash = crypt($2, password_hash)
     RETURNING id`,
    [user.id, currentDigest, nextDigest],
  );
  if (!row) return false;
  await db.batch([
    ['UPDATE portal.login_attempts SET ok = true WHERE id = $1', [attempt.attemptId]],
    ['DELETE FROM portal.sessions WHERE user_id = $1 AND id <> $2', [user.id, user.sessionId]],
    ['DELETE FROM portal.access_links WHERE user_id = $1 AND used_at IS NULL', [user.id]],
    auditEntry(user.id, 'password_changed', user.client_id, null),
  ]);
  return true;
}

// ---------- Record of who did what ----------
export const auditEntry = (actorId, action, clientId = null, detail = null) => [
  'INSERT INTO portal.audit_log (actor_id, action, client_id, detail) VALUES ($1, $2, $3, $4::jsonb)',
  [actorId, action, clientId, detail ? JSON.stringify(detail) : null],
];
export const audit = (db, ...entry) => db.query(...auditEntry(...entry));
