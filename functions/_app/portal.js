// API of the client portal (portal.lohregroup.com). A client only ever sees data of their own company:
// every query here takes the company from the signed-in session, never from the request.
import { THREAD_SQL } from './clients.js';
import { HttpError, lines, readJson } from './http.js';

/** Unread messages for the navigation, and the name of the account manager. */
export async function counts({ db, user }) {
  const row = await db.one(
    `SELECT (SELECT count(*) FROM portal.messages m WHERE m.client_id = c.id AND m.from_staff AND m.created_at > c.client_read_at)::int AS messages,
            u.name AS manager
     FROM portal.clients c LEFT JOIN portal.users u ON u.id = c.account_manager_id AND u.status = 'active'
     WHERE c.id = $1`, [user.client_id]);
  return { messages: row?.messages || 0, manager: row?.manager || '' };
}

export async function overview({ db, user }) {
  const [periods, messages] = await db.batch([
    [`SELECT month, status, summary, progress, request, revenue, expenses FROM portal.periods
      WHERE client_id = $1 AND month > now() - interval '13 months' ORDER BY month DESC`, [user.client_id]],
    [`SELECT * FROM (
        SELECT m.id, m.body, m.from_staff, m.author_id, m.created_at, u.name AS author_name
        FROM portal.messages m LEFT JOIN portal.users u ON u.id = m.author_id
        WHERE m.client_id = $1 ORDER BY m.created_at DESC LIMIT 3
      ) latest ORDER BY created_at`, [user.client_id]],
  ]);
  return { periods, messages: messages.map(forClient) };
}

// Clients read "Lohre & Co.", not which colleague wrote
const forClient = (message) => (message.from_staff ? { ...message, author_name: null, author_id: null } : message);

export async function messages({ db, user }) {
  const [items] = await db.batch([
    [THREAD_SQL, [user.client_id]],
    // Opening the conversation marks it as read for this company
    [`UPDATE portal.clients c SET client_read_at = now() WHERE id = $1
      AND EXISTS (SELECT 1 FROM portal.messages m WHERE m.client_id = c.id AND m.from_staff AND m.created_at > c.client_read_at)`, [user.client_id]],
  ]);
  return { messages: items.map(forClient) };
}

export async function messageSend({ request, db, user }) {
  const body = lines((await readJson(request)).body);
  if (!body) throw new HttpError(422, 'Please write a message first.');
  if (body.length > 4000) throw new HttpError(422, 'The message is too long (maximum 4,000 characters).');
  // At most 30 messages an hour per company keep a runaway script from filling the inbox
  const [sent] = await db.batch([
    [`INSERT INTO portal.messages (client_id, author_id, from_staff, body)
      SELECT $1, $2, false, $3
      WHERE (SELECT count(*) FROM portal.messages WHERE client_id = $1 AND NOT from_staff AND created_at > now() - interval '1 hour') < 30
      RETURNING id`, [user.client_id, user.id, body]],
    ['UPDATE portal.clients SET client_read_at = now() WHERE id = $1', [user.client_id]],
  ]);
  if (!sent.length) throw new HttpError(429, 'That was a lot of messages in a short time. Please try again in an hour.');
  return { ok: true };
}
