// API both areas share: signing in and out, setting a password with a one-time link, own settings.
import { IDLE_HOURS, PASSWORD_MAX, auditEntry, changePassword, findLink, passwordProblem, redeemLink, signIn, signOut } from './auth.js';
import { EMAIL, HttpError, json, line, readJson } from './http.js';

const WAIT = 'Too many wrong attempts. Please wait 15 minutes and try again.';
const LINK_GONE = 'This link no longer works.';

/** What the app may know about the signed-in person. */
export const publicUser = (user) => user && {
  id: user.id, name: user.name, email: user.email, isOwner: Boolean(user.is_owner),
  company: user.client_id ? { name: user.client_name, location: user.client_location, country: user.client_country } : null,
};

export async function login(ctx) {
  const body = await readJson(ctx.request);
  const email = line(body.email).slice(0, 254);
  const password = String(body.password ?? '');
  if (!EMAIL.test(email) || !password) throw new HttpError(400, 'Please enter your email and your password.');
  const result = password.length > PASSWORD_MAX ? {} : await signIn(ctx, email, password);
  if (result.locked) throw new HttpError(429, WAIT);
  if (!result.user) throw new HttpError(401, 'The email or the password is not correct.');
  return json(ctx.url, { ok: true }, 200, result.cookie);
}

export const logout = async (ctx) => json(ctx.url, { ok: true }, 200, ctx.user ? await signOut(ctx) : '');

// The token of a link travels in the body, so it does not end up in logs of addresses
export async function linkCheck(ctx) {
  const token = (await readJson(ctx.request)).token;
  const link = await findLink(ctx.db, ctx.area, token);
  if (!link) throw new HttpError(410, LINK_GONE);
  return { purpose: link.purpose, name: link.name, email: link.email };
}

export async function linkUse(ctx) {
  const body = await readJson(ctx.request);
  const link = await findLink(ctx.db, ctx.area, body.token);
  if (!link) throw new HttpError(410, LINK_GONE);
  const password = String(body.password ?? '');
  const problem = passwordProblem(password, String(body.repeat ?? ''), link.email);
  if (problem) throw new HttpError(422, problem);
  const result = await redeemLink(ctx, body.token, password);
  if (!result) throw new HttpError(410, LINK_GONE);
  return json(ctx.url, { ok: true }, 200, result.cookie);
}

export async function accountName(ctx) {
  const name = line((await readJson(ctx.request)).name);
  if (!name || name.length > 120) throw new HttpError(422, 'Please enter your name (up to 120 characters).');
  await ctx.db.batch([
    ['UPDATE portal.users SET name = $2 WHERE id = $1', [ctx.user.id, name]],
    auditEntry(ctx.user.id, 'name_changed', ctx.user.client_id, null),
  ]);
  return { name };
}

export async function accountPassword(ctx) {
  const body = await readJson(ctx.request);
  const current = String(body.current ?? '');
  const password = String(body.password ?? '');
  const problem = passwordProblem(password, String(body.repeat ?? ''), ctx.user.email);
  if (problem) throw new HttpError(422, problem);
  const changed = current && current.length <= PASSWORD_MAX ? await changePassword(ctx, current, password) : false;
  if (changed === 'locked') throw new HttpError(429, WAIT);
  if (!changed) throw new HttpError(422, 'The current password is not correct.');
  return { ok: true };
}

/** Where the person is signed in at the moment. */
export async function devices({ db, user }) {
  const list = await db.query(
    `SELECT (id = $2) AS here, created_at, last_seen_at, user_agent FROM portal.sessions
     WHERE user_id = $1 AND expires_at > now() AND last_seen_at > now() - make_interval(hours => $3) ORDER BY (id = $2) DESC, last_seen_at DESC`, [user.id, user.sessionId, IDLE_HOURS]);
  return { devices: list };
}

/** Signs the person out everywhere but here. */
export async function devicesLeave({ db, user }) {
  await db.batch([
    ['DELETE FROM portal.sessions WHERE user_id = $1 AND id <> $2', [user.id, user.sessionId]],
    auditEntry(user.id, 'sign_out', user.client_id, { others: true }),
  ]);
  return { ok: true };
}
