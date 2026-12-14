// API for letters on our letterhead. The pages and the PDF are drawn in the browser (src/admin/letter.js).
import { auditEntry } from './auth.js';
import { today } from './books.js';
import { refuse } from './clients.js';
import { HttpError, UUID, line, lines, readJson } from './http.js';

// What the letterhead can say: [field, how it is called, longest value]
const HEAD = [
  ['name', 'name', 80], ['owner', 'owner', 80], ['street', 'street', 80], ['city', 'postcode and city', 80], ['country', 'country', 60], ['email', 'email address', 120], ['website', 'website', 120],
  ['taxNumber', 'tax number', 40], ['vatId', 'VAT ID', 40], ['bank', 'bank', 80], ['iban', 'IBAN', 42], ['bic', 'BIC', 14],
];
// Until the owner has filled it in
const START = { name: 'Lohre & Co. Financial Group', email: 'inquire@lohregroup.com', website: 'lohregroup.com' };
const headOf = async (db) => (await db.one('SELECT data FROM portal.letterhead'))?.data || START;

/** The list, the letterhead, and the clients a letter can go to. */
export const letters = async ({ db }) => ({
  today: today(),
  letterhead: await headOf(db),
  letters: await db.query(
    `SELECT l.id, l.date, l.subject, l.language, split_part(l.recipient, E'\\n', 1) AS recipient, l.updated_at, l.client_id, c.name AS client_name, u.name AS created_by
     FROM portal.letters l LEFT JOIN portal.clients c ON c.id = l.client_id LEFT JOIN portal.users u ON u.id = l.created_by
     ORDER BY l.date DESC, l.created_at DESC LIMIT 1000`),
  clients: await db.query('SELECT id, name, legal_name, billing_address FROM portal.clients WHERE archived_at IS NULL ORDER BY lower(name)'),
});

export async function letter({ db, params }) {
  const found = await db.one('SELECT id, client_id, language, recipient, date, reference, subject, body, closing, signer, letterhead FROM portal.letters WHERE id = $1', [params.id]);
  if (!found) throw new HttpError(404);
  return found;
}

/** Saves a new letter, or an existing one when the address names it. It takes over the letterhead of today. */
export async function letterSave(ctx) {
  const form = await readJson(ctx.request);
  const limit = (value, max, what) => (value.length > max ? refuse(`The ${what} is too long (maximum ${max.toLocaleString('en-US')} characters).`) : value);
  const id = ctx.params.id || crypto.randomUUID();
  const subject = limit(line(form.subject), 200, 'subject');
  const recipient = limit(lines(form.recipient), 480, 'address');
  if (!subject) refuse('Please write a subject first.');
  if (!recipient) refuse('Please say who the letter is for.');
  if (!['de', 'en'].includes(form.language)) refuse('Please choose the language.');
  if (!/^20\d\d-\d\d-\d\d$/.test(form.date) || Number.isNaN(Date.parse(form.date))) refuse('Please choose the date of the letter.');
  const client = form.client ? await ctx.db.one('SELECT id FROM portal.clients WHERE id = $1', [UUID.test(form.client) ? form.client : null]) : null;
  const values = [id, client?.id || null, form.language, recipient, form.date, limit(line(form.reference), 60, 'reference') || null, subject,
    limit(lines(form.body), 20000, 'text'), limit(line(form.closing), 80, 'closing') || null, limit(lines(form.signer), 160, 'name below the letter') || null, JSON.stringify(await headOf(ctx.db))];
  const [saved] = await ctx.db.batch([
    ctx.params.id
      ? [`UPDATE portal.letters SET client_id = $2, language = $3, recipient = $4, date = $5, reference = $6, subject = $7, body = $8, closing = $9, signer = $10, letterhead = $11::jsonb, updated_at = now() WHERE id = $1 RETURNING id`, values]
      : [`INSERT INTO portal.letters (id, client_id, language, recipient, date, reference, subject, body, closing, signer, letterhead, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12) RETURNING id`, [...values, ctx.user.id]],
    auditEntry(ctx.user.id, 'letter_saved', client?.id || null, { letter: id, subject }),
  ]);
  if (!saved.length) throw new HttpError(404);
  return { id };
}

export async function letterDelete(ctx) {
  const { id, subject, client_id: client } = await letter(ctx);
  await ctx.db.batch([['DELETE FROM portal.letters WHERE id = $1', [id]], auditEntry(ctx.user.id, 'letter_deleted', client, { letter: id, subject })]);
  return { ok: true };
}

/** Only the owner changes the letterhead, because it names the bank account clients pay to. */
export async function letterheadSave(ctx) {
  if (!ctx.user.is_owner) refuse('Only the owner can change the letterhead.', 403);
  const form = await readJson(ctx.request);
  const data = Object.fromEntries(HEAD.map(([field, what, max]) => {
    const value = line(form[field]);
    if (value.length > max) refuse(`The ${what} is too long (maximum ${max} characters).`);
    return [field, value];
  }));
  if (!data.name) refuse('Please enter the name of the firm.');
  await ctx.db.batch([
    ['INSERT INTO portal.letterhead (data, updated_by) VALUES ($1::jsonb, $2) ON CONFLICT (one) DO UPDATE SET data = EXCLUDED.data, updated_by = EXCLUDED.updated_by, updated_at = now()', [JSON.stringify(data), ctx.user.id]],
    auditEntry(ctx.user.id, 'letterhead_saved'),
  ]);
  return { ok: true };
}
