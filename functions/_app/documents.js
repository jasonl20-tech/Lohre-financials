// API for documents: bills, invoices, receipts and bank statements that a client sends in the portal, or one of us in
// the admin area. The files are kept in QuickBooks, among the attachments of the client's company, and are attached to
// their transaction there. Our own list only says who sent a file, what it is, and whether there is still work with it.
import { auditEntry } from './auth.js';
import { monthOf, shiftMonth, today } from './books.js';
import { refuse } from './clients.js';
import { attach } from './entries.js';
import { HttpError, fileAnswer, line, readForm, readJson } from './http.js';
import { entityNamed, readFiles } from './ledger.js';
import { storeFiles, withBooks } from './quickbooks.js';

const KINDS = ['bill', 'invoice', 'statement', 'other'];
// What QuickBooks accepts as an attachment. The ending decides, not what the sender says.
const TYPES = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', tif: 'image/tiff', tiff: 'image/tiff', csv: 'text/csv', txt: 'text/plain', rtf: 'application/rtf', xml: 'text/xml',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ods: 'application/vnd.oasis.opendocument.spreadsheet',
};
const LIMIT = 15 * 1024 * 1024;

/** Stores the file of a form in the QuickBooks company of a client and adds it to our list. Returns its number. */
async function store(ctx, fromClient) {
  const form = await readForm(ctx.request, LIMIT + 64 * 1024).catch((error) => { throw error.status === 413 ? new HttpError(413, 'This file is too large. A file can have up to 15 MB.') : error; });
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) refuse('Please choose a file first.');
  const name = line(file.name).replace(/[\\/]/g, ' ').slice(-120);
  const type = TYPES[name.split('.').at(-1).toLowerCase()];
  if (!type) refuse('This kind of file cannot be used. PDF, photos (JPG, PNG), Word, Excel and CSV work.');
  const kind = KINDS.includes(form.get('kind')) ? form.get('kind') : 'other';
  const note = line(form.get('note')).slice(0, 500) || null;
  const kept = await withBooks(ctx, async ({ upload }) => upload({ name, type, bytes: new Uint8Array(await file.arrayBuffer()) }));
  await ctx.db.batch([
    [`INSERT INTO portal.documents (client_id, qbo_id, name, type, size, kind, note, from_client, sent_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (client_id, qbo_id) DO UPDATE SET kind = EXCLUDED.kind, note = EXCLUDED.note, from_client = EXCLUDED.from_client, sent_by = EXCLUDED.sent_by`,
      [ctx.params.id, String(kept.Id), name, type, file.size, kind, note, fromClient, ctx.user.id]],
    auditEntry(ctx.user.id, 'document_sent', ctx.params.id, { document: String(kept.Id), name }),
  ]);
  return { id: String(kept.Id) };
}

/** Takes over which transactions a file belongs to, as fileOf describes it after a change in QuickBooks. */
export const storeEntries = ({ db, params }, file) => db.query('UPDATE portal.documents SET entries = $3::jsonb WHERE client_id = $1 AND qbo_id = $2', [params.id, file.id, JSON.stringify(file.entries)]);

// ---------- For us ----------
const LIST = `SELECT d.qbo_id AS id, d.name, d.type, d.size, d.kind, d.note, d.from_client, d.sent_at, u.name AS sent_by, d.entries, d.settled_at, d.account_id, d.month
  FROM portal.documents d LEFT JOIN portal.users u ON u.id = d.sent_by WHERE d.client_id = $1 ORDER BY d.sent_at DESC LIMIT 1000`;

/** All files of a client since the first month we keep, those sent in here and those added in QuickBooks itself. */
export const documents = (ctx) => withBooks(ctx, async ({ read, currency, accounts }) => {
  const client = await ctx.db.one('SELECT books_from FROM portal.clients WHERE id = $1', [ctx.params.id]);
  const since = [client.books_from, shiftMonth(monthOf(today()), -11)].sort().at(-1);
  const results = await ctx.db.batch([...storeFiles(ctx.params.id, await readFiles(read, since), since), [LIST, [ctx.params.id]]]);
  return { currency, accounts, documents: results.at(-1) };
});

export const documentAdd = (ctx) => store(ctx, false);

const idIn = (value) => (/^\d{1,20}$/.test(value) ? String(value) : refuse('Please choose a document first.'));

/** The content of a file, for the preview. */
export const documentFile = async (ctx) => {
  const id = idIn(ctx.url.searchParams.get('id'));
  const known = await ctx.db.one('SELECT name, type FROM portal.documents WHERE client_id = $1 AND qbo_id = $2', [ctx.params.id, id]);
  if (!known) throw new HttpError(404);
  return withBooks(ctx, async ({ open }) => fileAnswer(ctx.url, { body: (await open(id)).body, type: TYPES[known.name.split('.').at(-1).toLowerCase()] || known.type, name: known.name }));
};

/** Attaches a document to a transaction in QuickBooks, or takes it off again. form: { document, entity, id, off } */
export async function documentAttach(ctx) {
  const form = await readJson(ctx.request);
  const entity = entityNamed(form.entity);
  if (!entity || !/^\d{1,20}$/.test(form.id)) throw new HttpError(400);
  return withBooks(ctx, async ({ read, write }) => {
    await storeEntries(ctx, await attach({ read, write }, idIn(form.document), { entity, id: String(form.id) }, form.off !== true));
    return { ok: true };
  });
}

/**
 * Says that nothing is left to do with a document that belongs to no transaction: it is the statement of an account
 * for a month (account, month), or there is nothing to record. open: it is needed again after all.
 */
export async function documentSettle(ctx) {
  const form = await readJson(ctx.request);
  const isStatement = Boolean(form.account);
  if (isStatement && (!/^\d{1,20}$/.test(form.account) || !/^20\d\d-(0[1-9]|1[0-2])-01$/.test(form.month))) refuse('Please choose the account and the month.');
  const changed = await ctx.db.one(
    `UPDATE portal.documents SET settled_at = CASE WHEN $3::boolean THEN NULL ELSE now() END, settled_by = CASE WHEN $3::boolean THEN NULL ELSE $4::uuid END,
       account_id = $5::text, month = $6::date, kind = CASE WHEN $5::text IS NULL THEN kind ELSE 'statement' END
     WHERE client_id = $1 AND qbo_id = $2 RETURNING qbo_id`,
    [ctx.params.id, idIn(form.document), form.open === true, ctx.user.id, isStatement ? form.account : null, isStatement ? form.month : null]);
  if (!changed) throw new HttpError(404);
  return { ok: true };
}

/** The balance on the bank's statement at the end of a month. An empty field removes it. */
export async function statementSave(ctx) {
  const form = await readJson(ctx.request);
  const text = line(form.balance).replace(/[,\s]/g, '');
  if (!/^\d{1,20}$/.test(form.account) || !/^20\d\d-(0[1-9]|1[0-2])-01$/.test(form.month)) throw new HttpError(400);
  if (text && !/^-?\d{1,12}(\.\d{1,2})?$/.test(text)) refuse('Please enter the balance as a plain number, for example 12480.35.');
  await ctx.db.query(...(text ? [
    `INSERT INTO portal.statements (client_id, account_id, month, balance, saved_by) VALUES ($1, $2, $3::date, $4, $5)
     ON CONFLICT (client_id, account_id, month) DO UPDATE SET balance = EXCLUDED.balance, saved_at = now(), saved_by = EXCLUDED.saved_by`, [ctx.params.id, form.account, form.month, text, ctx.user.id],
  ] : ['DELETE FROM portal.statements WHERE client_id = $1 AND account_id = $2 AND month = $3::date', [ctx.params.id, form.account, form.month]]));
  return { ok: true };
}

// ---------- For the client, in the portal: the company comes from the session, never from the request ----------
const own = (ctx) => ({ ...ctx, params: { id: ctx.user.client_id } });

/** What the company has sent us, and whether files can be sent at all: they need a place in QuickBooks. */
export async function ownDocuments({ db, user }) {
  const [[connection], sent] = await db.batch([
    [`SELECT status, accounts IS NOT NULL AS ready FROM portal.qbo_connections WHERE client_id = $1`, [user.client_id]],
    [`SELECT d.qbo_id AS id, d.name, d.kind, d.note, d.sent_at, u.name AS sent_by, (d.settled_at IS NOT NULL OR d.entries <> '[]') AS done
      FROM portal.documents d LEFT JOIN portal.users u ON u.id = d.sent_by WHERE d.client_id = $1 AND d.from_client ORDER BY d.sent_at DESC LIMIT 200`, [user.client_id]],
  ]);
  return { open: connection?.status === 'connected' && connection.ready, documents: sent };
}

export async function ownDocumentAdd(ctx) {
  // At most 100 files an hour per company keep a runaway script from filling the books
  const { count } = await ctx.db.one(`SELECT count(*)::int AS count FROM portal.documents WHERE client_id = $1 AND from_client AND sent_at > now() - interval '1 hour'`, [ctx.user.client_id]);
  if (count >= 100) throw new HttpError(429, 'That was a lot of files in a short time. Please try again in an hour.');
  try {
    await store(own(ctx), true);
    return { ok: true };
  } catch (error) {
    // What is wrong with QuickBooks is our business, not that of the client
    if (error instanceof HttpError && (error.status === 503 || /QuickBooks/.test(error.message))) throw new HttpError(503, 'The file could not be stored at the moment. Please try again later.');
    throw error;
  }
}
