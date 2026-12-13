// API of the client records in the admin area: the list of companies, one company with its tasks, notes, messages
// and history, and the people of a company who can sign in to the portal. The bookkeeping itself is in accounting.js.
import { LINK_DAYS, auditEntry, createLink } from './auth.js';
import { statesOf, today } from './books.js';
import { EMAIL, HttpError, UUID, line, lines, readJson } from './http.js';
import { settings } from './intuit.js';
import { refreshPictures } from './pictures.js';
import { detailsOf, refreshStale } from './quickbooks.js';

const COUNTRIES = ['us', 'uk', 'uae'];
const STAGES = ['onboarding', 'active', 'paused'];
const SERVICES = ['accounting', 'reports', 'receivables', 'tax_records', 'annual', 'setup', 'migration', 'cleanup'];
const EVERY = ['month', 'quarter', 'year', 'once'];
const EMAIL_TAKEN = 'This email address already has an account. Each person needs their own address.';
const ARCHIVED = 'This client is archived. Restore it under Access first.';

export const refuse = (message, status = 422) => { throw new HttpError(status, message); };

// Messages of a client count as open until somebody has answered, or said that no answer is needed
const UNANSWERED = `(SELECT count(*) FROM portal.messages x WHERE x.client_id = c.id AND NOT x.from_staff AND x.created_at > c.staff_read_at)::int AS unanswered`;

// ---------- The list ----------
export async function clients(ctx) {
  refreshStale(ctx);
  refreshPictures(ctx);
  const states = await statesOf(ctx.db);
  return {
    configured: Boolean(settings(ctx.env)),
    today: today(),
    clients: states.map(({ closed_months, changed_months, started, tasks, unpaid, ...client }) => client),
  };
}

/** The colleagues who can be an account manager. */
const activeStaff = (db) => db.query(`SELECT id, name FROM portal.users WHERE role = 'staff' AND status = 'active' ORDER BY lower(name)`);
export const staff = async ({ db }) => ({ staff: await activeStaff(db) });

// ---------- The record of a company ----------
// Its text fields: [column, name in a message, maximum length]
const TEXTS = [
  ['location', 'location', 120], ['legal_name', 'legal name', 160], ['industry', 'industry', 80], ['entity_type', 'legal form', 80],
  ['tax_number', 'tax number', 40], ['phone', 'phone number', 40], ['email', 'email address', 254], ['website', 'website', 200],
  ['billing_name', 'name on our invoices', 160], ['billing_email', 'email for our invoices', 254],
];

const FEE = 'Please enter the fee as a plain number, for example 450.';
function dayOf(value, problem) {
  const day = line(value) || null;
  if (day && (!/^(19|20)\d\d-\d\d-\d\d$/.test(day) || Number.isNaN(Date.parse(day)))) refuse(problem);
  return day;
}
/** What was agreed for each service: { accounting: { fee, every, since } }. */
const termsOf = (terms, services) => Object.fromEntries(services.map((key) => {
  const { fee, every, since } = terms[key] || {};
  const amount = amountOf(fee, FEE);
  if (Number(amount) > 9999999) refuse('The fee is too high.');
  return [key, { fee: amount, every: EVERY.includes(every) ? every : 'month', since: dayOf(since, 'Please enter a valid date for the start of the service.') }];
}));

/** The fields of a company, checked, as { column: value }. */
async function companyOf(db, form) {
  const company = { name: line(form.name), country: String(form.country), account_manager_id: String(form.manager || '') || null, stage: String(form.stage || 'onboarding') };
  if (!company.name || company.name.length > 160) refuse('Please enter the company name (up to 160 characters).');
  if (!COUNTRIES.includes(company.country)) refuse('Please choose a country.');
  if (!STAGES.includes(company.stage)) refuse('Please choose a status.');
  if (company.account_manager_id && !(await activeStaff(db)).some((person) => person.id === company.account_manager_id)) refuse('Please choose an account manager from the list.');
  for (const [field, label, max] of TEXTS) {
    company[field] = line(form[field]) || null;
    if (company[field]?.length > max) refuse(`The ${label} is too long (maximum ${max} characters).`);
  }
  if (company.email && !EMAIL.test(company.email)) refuse('Please enter a valid email address.');
  if (company.website) {
    if (!/^https?:\/\//i.test(company.website)) company.website = `https://${company.website}`;
    if (!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(company.website) || company.website.length > 200) refuse('Please enter the website like example.com.');
  }
  if (company.billing_email && !EMAIL.test(company.billing_email)) refuse('Please enter a valid email address for our invoices.');
  for (const field of ['address', 'billing_address']) {
    company[field] = lines(form[field]) || null;
    if (company[field]?.length > 400) refuse('The address is too long (maximum 400 characters).');
  }
  company.services = SERVICES.filter((key) => Array.isArray(form.services) && form.services.includes(key));
  if (form.service_terms) {
    company.service_terms = termsOf(form.service_terms, company.services);
    // The monthly fee is the sum of what is billed every month
    const monthly = Object.values(company.service_terms).filter((terms) => terms.every === 'month' && terms.fee);
    company.monthly_fee = monthly.length ? monthly.reduce((sum, terms) => sum + Number(terms.fee), 0).toFixed(2) : null;
  } else company.monthly_fee = amountOf(form.monthly_fee, FEE);
  if (Number(company.monthly_fee) > 9999999) refuse('The monthly fee is too high.');
  company.client_since = dayOf(form.client_since, 'Please enter a valid date for “Client since”.');
  company.year_end = Number(form.year_end) || null;
  if (company.year_end && !(Number.isInteger(company.year_end) && company.year_end >= 1 && company.year_end <= 12)) refuse('Please choose the month in which the financial year ends.');
  company.basis = ['accrual', 'cash'].includes(form.basis) ? form.basis : null;
  if (/^20\d\d-(0[1-9]|1[0-2])-01$/.test(form.books_from)) company.books_from = form.books_from;
  if (Number.isInteger(Number(form.books_due_day)) && Number(form.books_due_day) >= 1 && Number(form.books_due_day) <= 28) company.books_due_day = Number(form.books_due_day);
  return company;
}

/** Name and email of a new person, checked. */
export function personOf(name, email) {
  const person = { name: line(name), email: line(email) };
  if (!person.name || person.name.length > 120) refuse('Please enter the name of the person (up to 120 characters).');
  if (!EMAIL.test(person.email) || person.email.length > 254) refuse('Please enter a valid email address.');
  return person;
}

export async function saveNew(db, statements) {
  try {
    await db.batch(statements);
  } catch (error) {
    if (error.code === '23505') refuse(EMAIL_TAKEN);
    throw error;
  }
}

/** A fresh access link. It is part of this one answer only; the database keeps just its hash. */
export async function linkFor(ctx, person, purpose, clientId = null) {
  const token = await createLink(ctx.db, { purpose, userId: person.id, createdBy: ctx.user.id, clientId });
  // Clients set their password on the portal's host, colleagues here on the admin host
  return { url: `${clientId ? ctx.hosts.portal : ctx.hosts.admin}/invite/?token=${token}`, purpose, days: LINK_DAYS, name: person.name, email: person.email, client: Boolean(clientId) };
}

/** A new client. Portal access for a first person is optional and can be added later. */
export async function clientCreate(ctx) {
  const form = await readJson(ctx.request);
  const company = await companyOf(ctx.db, form);
  const person = line(form.person) || line(form.person_email) ? { id: crypto.randomUUID(), ...personOf(form.person, form.person_email) } : null;
  const id = crypto.randomUUID();
  const inquiryId = UUID.test(String(form.inquiry)) ? String(form.inquiry) : null;
  const columns = Object.keys(company);
  await saveNew(ctx.db, [
    [`INSERT INTO portal.clients (id, ${columns.join(', ')}) VALUES ($1, ${columns.map((_, index) => `$${index + 2}`).join(', ')})`, [id, ...Object.values(company)]],
    ...(person ? [[`INSERT INTO portal.users (id, role, client_id, email, name) VALUES ($1, 'client', $2, $3, $4)`, [person.id, id, person.email, person.name]]] : []),
    ...(inquiryId ? [[`UPDATE portal.inquiries SET client_id = $1, status = 'done', updated_at = now(), updated_by = $2 WHERE id = $3::uuid AND client_id IS NULL`,
      [id, ctx.user.id, inquiryId]]] : []),
    auditEntry(ctx.user.id, 'client_created', id, person && { person: person.id }),
  ]);
  return { id, link: person && await linkFor(ctx, person, 'invite', id) };
}

async function loadClient({ db, params }) {
  const client = await db.one(
    `SELECT c.id, c.name, c.legal_name, c.country, c.location, c.stage, c.industry, c.entity_type, c.tax_number, c.email, c.phone, c.website,
            c.address, c.services, c.service_terms, c.monthly_fee, c.billing_name, c.billing_email, c.billing_address, c.client_since, c.year_end, c.basis, c.account_manager_id, c.archived_at, c.is_firm, c.books_from, c.books_due_day,
            m.name AS manager, q.company
     FROM portal.clients c LEFT JOIN portal.users m ON m.id = c.account_manager_id LEFT JOIN portal.qbo_connections q ON q.client_id = c.id
     WHERE c.id = $1`, [params.id]);
  if (!client) throw new HttpError(404);
  const { company, ...own } = client;
  // The fields that QuickBooks fills; they are changed there, not here
  return { ...own, locked: Object.keys(detailsOf(company)) };
}

export const PEOPLE_SQL = `SELECT u.id, u.name, u.email, u.status, u.is_owner, u.password_set_at, u.last_login_at,
    (SELECT max(l.expires_at) FROM portal.access_links l WHERE l.user_id = u.id AND l.used_at IS NULL AND l.expires_at > now()) AS link_until
  FROM portal.users u`;

/** One client: the record, the state of its books and what there is to do, and its people. */
export async function client(ctx) {
  const item = await loadClient(ctx);
  const [[state], people] = await Promise.all([statesOf(ctx.db, item.id), ctx.db.query(`${PEOPLE_SQL} WHERE u.client_id = $1 ORDER BY u.created_at`, [item.id])]);
  const { months, books, todos, unanswered, unsorted, quickbooks, environment, asked, requests, picture } = state;
  return { ...item, picture, people, months, books, todos, unanswered, unsorted, quickbooks, environment, asked, requests, today: today() };
}

export async function clientSave(ctx) {
  const form = await readJson(ctx.request);
  const item = await loadClient(ctx);
  const company = await companyOf(ctx.db, { ...form, ...(item.locked.includes('name') && { name: item.name }), ...(item.locked.includes('country') && { country: item.country }) });
  for (const field of item.locked) delete company[field];
  const fields = Object.keys(company).map((column, index) => `${column} = $${index + 2}`).join(', ');
  await ctx.db.batch([
    [`UPDATE portal.clients SET ${fields} WHERE id = $1`, [item.id, ...Object.values(company)]],
    // Transactions without a category are counted from the first month we keep, so they have to be read again
    ...(company.books_from && company.books_from !== item.books_from ? [['UPDATE portal.qbo_connections SET changed_at = now() WHERE client_id = $1', [item.id]]] : []),
    auditEntry(ctx.user.id, 'client_updated', item.id, null),
  ]);
  return { ok: true };
}

export async function clientArchive(ctx) {
  const archive = (await readJson(ctx.request)).archived === true;
  const item = await loadClient(ctx);
  await ctx.db.batch([
    [`UPDATE portal.clients SET archived_at = ${archive ? 'COALESCE(archived_at, now())' : 'NULL'} WHERE id = $1`, [item.id]],
    // Archiving signs the people out everywhere and makes their open links useless for good
    ...(archive ? [
      ['DELETE FROM portal.sessions WHERE user_id IN (SELECT id FROM portal.users WHERE client_id = $1)', [item.id]],
      ['DELETE FROM portal.access_links WHERE used_at IS NULL AND user_id IN (SELECT id FROM portal.users WHERE client_id = $1)', [item.id]],
    ] : []),
    auditEntry(ctx.user.id, archive ? 'client_archived' : 'client_restored', item.id, null),
  ]);
  return { ok: true };
}

// ---------- Notes of the team; the client never sees them ----------
export const notes = async ({ db, params }) => ({
  notes: await db.query(
    `SELECT n.id, n.body, n.created_at, u.name AS author_name
     FROM portal.client_notes n LEFT JOIN portal.users u ON u.id = n.author_id
     WHERE n.client_id = $1 ORDER BY n.created_at DESC LIMIT 200`, [params.id]),
});

export async function noteAdd(ctx) {
  const body = lines((await readJson(ctx.request)).body);
  const item = await loadClient(ctx);
  if (!body) refuse('Please write a note first.');
  if (body.length > 4000) refuse('The note is too long (maximum 4,000 characters).');
  await ctx.db.query('INSERT INTO portal.client_notes (client_id, author_id, body) VALUES ($1, $2, $3)', [item.id, ctx.user.id, body]);
  return { ok: true };
}

export async function noteRemove({ db, params }) {
  if (!await db.one('DELETE FROM portal.client_notes WHERE id = $1 AND client_id = $2 RETURNING id', [params.note, params.id])) throw new HttpError(404);
  return { ok: true };
}

// ---------- People of a client with access to the portal ----------
export async function personAdd(ctx) {
  const form = await readJson(ctx.request);
  const item = await loadClient(ctx);
  if (item.archived_at) refuse(ARCHIVED);
  const person = { id: crypto.randomUUID(), ...personOf(form.name, form.email) };
  await saveNew(ctx.db, [
    [`INSERT INTO portal.users (id, role, client_id, email, name) VALUES ($1, 'client', $2, $3, $4)`, [person.id, item.id, person.email, person.name]],
    auditEntry(ctx.user.id, 'person_added', item.id, { person: person.id }),
  ]);
  return { link: await linkFor(ctx, person, 'invite', item.id) };
}

export async function personLink(ctx) {
  const item = await loadClient(ctx);
  const person = await ctx.db.one(
    `SELECT id, name, email, password_set_at FROM portal.users WHERE id = $1 AND client_id = $2 AND status = 'active'`, [ctx.params.uid, item.id]);
  if (!person) throw new HttpError(404);
  if (item.archived_at) refuse(ARCHIVED);
  return { link: await linkFor(ctx, person, person.password_set_at ? 'reset' : 'invite', item.id) };
}

export const statusOf = async (request) => ((await readJson(request)).status === 'active' ? 'active' : 'disabled');

/** Disabling signs the person out everywhere and makes open links useless. */
export const setStatus = (id, status) => [
  ['UPDATE portal.users SET status = $2 WHERE id = $1', [id, status]],
  ...(status === 'disabled' ? [
    ['DELETE FROM portal.sessions WHERE user_id = $1', [id]],
    ['DELETE FROM portal.access_links WHERE user_id = $1 AND used_at IS NULL', [id]],
  ] : []),
];

export async function personStatus(ctx) {
  const status = await statusOf(ctx.request);
  const item = await loadClient(ctx);
  const person = await ctx.db.one('SELECT id FROM portal.users WHERE id = $1 AND client_id = $2', [ctx.params.uid, item.id]);
  if (!person) throw new HttpError(404);
  await ctx.db.batch([
    ...setStatus(person.id, status),
    auditEntry(ctx.user.id, status === 'disabled' ? 'access_disabled' : 'access_enabled', item.id, { person: person.id }),
  ]);
  return { ok: true };
}

// ---------- Tasks ----------
const REPEATS = { month: '1 month', quarter: '3 months', year: '1 year' };

/** The tasks that were done last; the open ones are part of the client itself. */
export const tasksDone = async ({ db, params }) => ({
  tasks: await db.query(
    `SELECT t.id, t.title, t.due, t.repeat, t.done_at, u.name AS done_by FROM portal.tasks t LEFT JOIN portal.users u ON u.id = t.done_by
     WHERE t.client_id = $1 AND t.done_at IS NOT NULL ORDER BY t.done_at DESC LIMIT 20`, [params.id]),
});

export async function taskAdd(ctx) {
  const form = await readJson(ctx.request);
  const item = await loadClient(ctx);
  const title = line(form.title);
  const due = line(form.due) || null;
  const repeat = REPEATS[form.repeat] ? form.repeat : null;
  if (!title) refuse('Please write what there is to do.');
  if (title.length > 200) refuse('The task is too long (maximum 200 characters).');
  if (due && (!/^20\d\d-\d\d-\d\d$/.test(due) || Number.isNaN(Date.parse(due)))) refuse('Please enter a valid date.');
  if (repeat && !due) refuse('A task that repeats needs a date.');
  await ctx.db.query('INSERT INTO portal.tasks (client_id, title, due, repeat, created_by) VALUES ($1, $2, $3, $4, $5)', [item.id, title, due, repeat, ctx.user.id]);
  return { ok: true };
}

/** Done, or open again. A repeating task leaves the next one behind; opening it again takes that one back. */
export async function taskDone(ctx) {
  const { done } = await readJson(ctx.request);
  const keys = [ctx.params.task, ctx.params.id];
  const task = await ctx.db.one(
    done === true ? 'UPDATE portal.tasks SET done_at = now(), done_by = $3 WHERE id = $1 AND client_id = $2 AND done_at IS NULL RETURNING title, due, repeat'
      : 'UPDATE portal.tasks SET done_at = NULL, done_by = NULL WHERE id = $1 AND client_id = $2 AND done_at IS NOT NULL RETURNING title, due, repeat', done === true ? [...keys, ctx.user.id] : keys);
  if (!task) throw new HttpError(404);
  if (task.repeat) {
    const next = [ctx.params.id, task.title, task.due, task.repeat, REPEATS[task.repeat]];
    await ctx.db.query(done === true ? 'INSERT INTO portal.tasks (client_id, title, due, repeat, created_by) VALUES ($1, $2, ($3::date + $5::interval)::date, $4, $6)'
      : 'DELETE FROM portal.tasks WHERE client_id = $1 AND title = $2 AND due = ($3::date + $5::interval)::date AND repeat = $4 AND done_at IS NULL', done === true ? [...next, ctx.user.id] : next);
  }
  return { ok: true };
}

export async function taskRemove({ db, params }) {
  if (!await db.one('DELETE FROM portal.tasks WHERE id = $1 AND client_id = $2 RETURNING id', [params.task, params.id])) throw new HttpError(404);
  return { ok: true };
}

/** "18,640.50" becomes "18640.50", nothing becomes null; anything else is refused. */
export function amountOf(value, problem = 'Please enter revenue and expenses as plain numbers, for example 18640 or 18640.50.') {
  const text = line(value).replace(/[,\s]/g, '');
  if (!text) return null;
  if (!/^\d{1,11}(\.\d{1,2})?$/.test(text)) refuse(problem);
  return text;
}

// ---------- History: everything that happened with a client, from all the places where it is kept ----------
const SHOWN = ['client_created', 'client_updated', 'client_archived', 'client_restored', 'person_added', 'link_created', 'password_set', 'access_disabled', 'access_enabled',
  'quickbooks_connected', 'quickbooks_disconnected', 'month_closed', 'month_opened'];

export const history = async ({ db, params }) => ({
  events: await db.query(
    `SELECT e.*, u.name AS who, (u.role = 'client') AS by_client FROM (
       SELECT a.action AS kind, a.at, a.actor_id, a.detail->>'month' AS text, (SELECT p.name FROM portal.users p WHERE p.id::text = coalesce(a.detail->>'person', a.detail->>'for')) AS person, 1 AS count
         FROM portal.audit_log a WHERE a.client_id = $1 AND a.action = ANY($2::text[])
       UNION ALL
       -- What is often done many times on one day is one line
       SELECT a.action, max(a.at), a.actor_id, CASE WHEN count(*) = 1 THEN min(a.detail->>'name') || coalesce(': ' || min(a.detail->>'to'), '') END, NULL, count(*)::int
         FROM portal.audit_log a WHERE a.client_id = $1 AND a.action IN ('category_set', 'text_set', 'entry_added', 'entry_removed', 'document_sent') GROUP BY a.action, a.actor_id, a.at::date
       UNION ALL
       SELECT 'sign_in', max(a.at), a.actor_id, NULL, NULL, 1
         FROM portal.audit_log a JOIN portal.users p ON p.id = a.actor_id WHERE p.client_id = $1 AND a.action = 'sign_in' GROUP BY a.actor_id, a.at::date
       UNION ALL
       SELECT 'message', m.created_at, m.author_id, left(m.body, 300), NULL, 1 FROM portal.messages m WHERE m.client_id = $1
       UNION ALL
       SELECT 'note', n.created_at, n.author_id, left(n.body, 300), NULL, 1 FROM portal.client_notes n WHERE n.client_id = $1
       UNION ALL
       SELECT 'task_done', t.done_at, t.done_by, t.title, NULL, 1 FROM portal.tasks t WHERE t.client_id = $1 AND t.done_at IS NOT NULL
       UNION ALL
       SELECT 'inquiry', i.created_at, NULL, left(i.message, 300), i.name, 1 FROM portal.inquiries i WHERE i.client_id = $1
     ) e LEFT JOIN portal.users u ON u.id = e.actor_id
     ORDER BY e.at DESC LIMIT 150`, [params.id, SHOWN]),
});

// ---------- Messages between the client and the firm ----------
export const THREAD_SQL = `SELECT * FROM (
    SELECT m.id, m.body, m.from_staff, m.author_id, m.created_at, u.name AS author_name
    FROM portal.messages m LEFT JOIN portal.users u ON u.id = m.author_id
    WHERE m.client_id = $1 ORDER BY m.created_at DESC LIMIT 200
  ) latest ORDER BY created_at`;

export const clientMessages = async ({ db, params }) => ({ messages: await db.query(THREAD_SQL, [params.id]) });

/** The last message of the client needs no answer. */
export async function messagesSettled({ db, params }) {
  await db.query('UPDATE portal.clients SET staff_read_at = now() WHERE id = $1', [params.id]);
  return { ok: true };
}

export async function clientMessageSend(ctx) {
  const body = lines((await readJson(ctx.request)).body);
  const item = await loadClient(ctx);
  if (!body) refuse('Please write a message first.');
  if (body.length > 4000) refuse('The message is too long (maximum 4,000 characters).');
  if (item.archived_at) refuse(ARCHIVED);
  await ctx.db.batch([
    ['INSERT INTO portal.messages (client_id, author_id, from_staff, body) VALUES ($1, $2, true, $3)', [item.id, ctx.user.id, body]],
    ['UPDATE portal.clients SET staff_read_at = now() WHERE id = $1', [item.id]],
  ]);
  return { ok: true };
}

export const conversations = async ({ db }) => ({
  conversations: await db.query(
    `SELECT c.id, c.name, left(last.body, 240) AS body, last.created_at, last.from_staff, ${UNANSWERED}
     FROM portal.clients c
     JOIN LATERAL (SELECT body, created_at, from_staff FROM portal.messages WHERE client_id = c.id ORDER BY created_at DESC LIMIT 1) last ON true
     WHERE c.archived_at IS NULL
     ORDER BY last.created_at DESC LIMIT 200`),
});
