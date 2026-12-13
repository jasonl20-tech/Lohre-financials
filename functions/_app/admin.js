// API of the admin area (admin.lohregroup.com): the overview, inquiries from the website and the team.
// The client records are in clients.js, QuickBooks in quickbooks.js. Everything here requires a
// signed-in member of staff.
import { auditEntry } from './auth.js';
import { statesOf, today } from './books.js';
import { PEOPLE_SQL, linkFor, personOf, refuse, saveNew, setStatus, statusOf } from './clients.js';
import { HttpError, lines, readJson } from './http.js';
import { refreshStale } from './quickbooks.js';

/** Numbers next to the navigation entries. */
export const counts = ({ db }) => db.one(
  `SELECT (SELECT count(*) FROM portal.inquiries WHERE status = 'new')::int AS inquiries,
          (SELECT count(DISTINCT m.client_id) FROM portal.messages m JOIN portal.clients c ON c.id = m.client_id
            WHERE NOT m.from_staff AND m.created_at > c.staff_read_at AND c.archived_at IS NULL)::int AS messages`);

// ---------- Overview ----------
/** What is waiting across all clients, and the open inquiries. */
export async function overview(ctx) {
  refreshStale(ctx);
  const [states, inquiries] = await Promise.all([
    statesOf(ctx.db),
    ctx.db.query(`SELECT id, created_at, name, company, country, status FROM portal.inquiries
      WHERE status <> 'done' ORDER BY (status = 'new') DESC, created_at DESC LIMIT 6`),
  ]);
  const todos = states.flatMap(({ id, name, todos: own }) => own.map((todo) => ({ client: { id, name }, ...todo })));
  const soon = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
  return {
    today: today(),
    stats: {
      clients: states.filter((client) => !client.archived && client.stage !== 'paused').length,
      overdue: states.filter(({ books }) => books.overdue).length, open: states.filter(({ books }) => books.waiting && !books.overdue).length,
    },
    // Late ones first, then what can be done now, then what is due within two weeks
    todos: [...todos.filter((todo) => todo.late).sort((a, b) => a.due.localeCompare(b.due)), ...todos.filter((todo) => !todo.late && !todo.due),
      ...todos.filter((todo) => !todo.late && todo.due && todo.due <= soon).sort((a, b) => a.due.localeCompare(b.due))],
    waiting: states.filter((client) => !client.archived && (client.asked || client.requests.length)).map(({ id, name, asked, requests }) => ({ id, name, asked, requests })),
    inquiries,
  };
}

// ---------- Inquiries from the contact form ----------
export const inquiries = async ({ db }) => ({
  inquiries: await db.query(
    `SELECT id, created_at, name, company, country, status, left(coalesce(message, ''), 240) AS message
     FROM portal.inquiries ORDER BY created_at DESC LIMIT 500`),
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
  const note = lines(form.note);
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
  people: await db.query(`${PEOPLE_SQL} WHERE u.role = 'staff' ORDER BY u.is_owner DESC, (u.status = 'active') DESC, lower(u.name)`),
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
