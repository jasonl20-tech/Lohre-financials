// API of the admin area (admin.lohregroup.com): the numbers of the navigation, inquiries from the website and the team.
// The start page is in overview.js, the client records in clients.js, QuickBooks in quickbooks.js. Everything here requires a
// signed-in member of staff.
import { auditEntry } from './auth.js';
import { today } from './books.js';
import { linkFor, personOf, refuse, saveNew, setStatus, statusOf } from './clients.js';
import { HttpError, lines, readJson } from './http.js';

/** Numbers next to the navigation entries. */
export const counts = ({ db }) => db.one(
  `SELECT (SELECT count(*) FROM portal.inquiries WHERE status = 'new')::int AS inquiries,
          (SELECT count(DISTINCT m.client_id) FROM portal.messages m JOIN portal.clients c ON c.id = m.client_id
            WHERE NOT m.from_staff AND m.created_at > c.staff_read_at AND c.archived_at IS NULL)::int AS messages`);

// ---------- Inquiries from the contact form ----------
export const inquiries = async ({ db }) => ({
  inquiries: await db.query(
    `SELECT i.id, i.created_at, i.name, i.company, i.email, i.country, i.status, left(coalesce(i.message, ''), 240) AS message, i.client_id, c.name AS client_name
     FROM portal.inquiries i LEFT JOIN portal.clients c ON c.id = i.client_id ORDER BY i.created_at DESC LIMIT 500`),
});

export async function inquiry({ db, params }) {
  const item = await db.one(
    `SELECT i.id, i.created_at, i.name, i.company, i.email, i.phone, i.country, i.message, i.status, i.note,
            i.updated_at, i.client_id, u.name AS updated_by_name, c.name AS client_name
     FROM portal.inquiries i
     LEFT JOIN portal.users u ON u.id = i.updated_by
     LEFT JOIN portal.clients c ON c.id = i.client_id
     WHERE i.id = $1`, [params.id]);
  if (!item) throw new HttpError(404);
  return item;
}

export async function inquirySave(ctx) {
  const form = await readJson(ctx.request);
  const item = await inquiry(ctx);
  // The list changes the status only; the note then stays as it is
  const note = form.note === undefined ? item.note || '' : lines(form.note);
  if (!['new', 'in_progress', 'done'].includes(form.status)) refuse('Please choose a status.');
  if (note.length > 2000) refuse('The note is too long (maximum 2,000 characters).');
  await ctx.db.batch([
    ['UPDATE portal.inquiries SET status = $2, note = $3, updated_at = now(), updated_by = $4 WHERE id = $1', [item.id, form.status, note || null, ctx.user.id]],
    auditEntry(ctx.user.id, 'inquiry_updated', null, { inquiry: item.id, status: form.status }),
  ]);
  return { ok: true };
}

export async function inquiryDelete(ctx) {
  const item = await inquiry(ctx);
  await ctx.db.batch([
    ['DELETE FROM portal.inquiries WHERE id = $1', [item.id]],
    auditEntry(ctx.user.id, 'inquiry_deleted', null, { inquiry: item.id }),
  ]);
  return { ok: true };
}

// ---------- Team: the people of the firm who can sign in here ----------
export const team = async ({ db }) => ({
  today: today(),
  people: await db.query(
    `SELECT u.id, u.name, u.email, u.status, u.is_owner, u.password_set_at, u.last_login_at,
            (SELECT max(l.expires_at) FROM portal.access_links l WHERE l.user_id = u.id AND l.used_at IS NULL AND l.expires_at > now()) AS link_until,
            (SELECT max(s.last_seen_at) FROM portal.sessions s WHERE s.user_id = u.id) AS last_seen_at,
            (SELECT coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) ORDER BY lower(c.name)), '[]')
              FROM portal.clients c WHERE c.account_manager_id = u.id AND c.archived_at IS NULL) AS clients,
            (SELECT count(*) FROM portal.audit_log a WHERE a.actor_id = u.id AND a.action IN ('category_set', 'entry_added') AND a.at >= date_trunc('month', now()))::int AS posted,
            (SELECT count(*) FROM portal.audit_log a WHERE a.actor_id = u.id AND a.action = 'month_closed' AND a.at >= date_trunc('month', now()))::int AS closed
     FROM portal.users u WHERE u.role = 'staff' ORDER BY u.is_owner DESC, (u.status = 'active') DESC, lower(u.name)`),
});

export async function teamAdd(ctx) {
  const form = await readJson(ctx.request);
  const person = { id: crypto.randomUUID(), ...personOf(form.name, form.email) };
  await saveNew(ctx.db, [
    [`INSERT INTO portal.users (id, role, email, name) VALUES ($1, 'staff', $2, $3)`, [person.id, person.email, person.name]],
    auditEntry(ctx.user.id, 'colleague_added', null, { person: person.id }),
  ]);
  return { link: await linkFor(ctx, person, 'invite') };
}

export async function teamLink(ctx) {
  const person = await ctx.db.one(
    `SELECT id, name, email, password_set_at, is_owner FROM portal.users WHERE id = $1 AND role = 'staff' AND status = 'active'`, [ctx.params.uid]);
  if (!person) throw new HttpError(404);
  if (person.is_owner && person.id !== ctx.user.id) refuse('Only the owner can create a password link for the owner.', 403);
  return { link: await linkFor(ctx, person, person.password_set_at ? 'reset' : 'invite') };
}

export async function teamStatus(ctx) {
  const status = await statusOf(ctx.request);
  if (ctx.params.uid === ctx.user.id) refuse('You cannot disable your own access.');
  const person = await ctx.db.one(`SELECT id, is_owner FROM portal.users WHERE id = $1 AND role = 'staff'`, [ctx.params.uid]);
  if (!person) throw new HttpError(404);
  if (person.is_owner) refuse('The access of the owner cannot be disabled.', 403);
  await ctx.db.batch([
    ...setStatus(person.id, status),
    ...(status === 'disabled' ? [['UPDATE portal.clients SET account_manager_id = NULL WHERE account_manager_id = $1', [person.id]]] : []),
    auditEntry(ctx.user.id, status === 'disabled' ? 'access_disabled' : 'access_enabled', null, { person: person.id }),
  ]);
  return { ok: true };
}
