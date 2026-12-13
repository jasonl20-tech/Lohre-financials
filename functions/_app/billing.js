// Our own invoices to clients. They are written in the firm's own QuickBooks company, which is connected like the
// company of a client and marked as ours. A copy of its invoices shows in the record of a client what it was charged
// and what is still open.
import { auditEntry } from './auth.js';
import { HttpError, UUID, readJson } from './http.js';

/** The invoices of the firm's own company, the latest first. */
export async function readFirmInvoices(read) {
  const { QueryResponse: answer = {} } = await read('query', { query: 'select * from Invoice orderby TxnDate desc maxresults 1000' });
  return (answer.Invoice || []).filter((invoice) => invoice.CustomerRef?.value).map((invoice) => ({
    id: String(invoice.Id), customer_id: String(invoice.CustomerRef.value), customer_name: invoice.CustomerRef.name || null, customer_email: invoice.BillEmail?.Address || null,
    number: invoice.DocNumber || null, issued: invoice.TxnDate || null, due: invoice.DueDate || null,
    total: Number(invoice.TotalAmt) || 0, balance: Number(invoice.Balance) || 0, currency: invoice.CurrencyRef?.value || null,
  }));
}

// Invoices of test clients carry the mark "sample-" and stay when the real ones are read
const FIELDS = 'id text, customer_id text, customer_name text, customer_email text, number text, issued date, due date, total numeric, balance numeric, currency text';
const NAMES = FIELDS.replace(/ (text|date|numeric)/g, '');

/** The statements that renew the copy, and find the customer who is one of our clients by name or email. */
export const storeInvoices = (invoices) => [
  [`DELETE FROM portal.firm_invoices WHERE customer_id NOT LIKE 'sample-%'`],
  [`INSERT INTO portal.firm_invoices (${NAMES}) SELECT ${NAMES} FROM jsonb_to_recordset($1::jsonb) AS i(${FIELDS})`, [JSON.stringify(invoices)]],
  [`UPDATE portal.clients c SET billing_id = i.customer_id FROM portal.firm_invoices i
    WHERE c.billing_id IS NULL AND NOT c.is_firm AND i.customer_id NOT LIKE 'sample-%' AND (
      lower(i.customer_name) IN (lower(c.name), lower(c.legal_name)) OR lower(i.customer_email) = lower(c.email)
      OR EXISTS (SELECT 1 FROM portal.users u WHERE u.client_id = c.id AND lower(u.email::text) = lower(i.customer_email)))`],
];

/** Our invoices to one client. While it has no customer yet, the customers it could be. */
export async function ofClient({ db, params }) {
  const [[client], invoices, [firm], customers] = await db.batch([
    ['SELECT billing_id FROM portal.clients WHERE id = $1', [params.id]],
    [`SELECT i.id, i.number, i.issued, i.due, i.total, i.balance, i.currency, i.customer_name
      FROM portal.firm_invoices i JOIN portal.clients c ON c.billing_id = i.customer_id WHERE c.id = $1 ORDER BY i.issued DESC, i.number DESC LIMIT 100`, [params.id]],
    ['SELECT c.id, c.name FROM portal.clients c JOIN portal.qbo_connections q ON q.client_id = c.id WHERE c.is_firm'],
    [`SELECT DISTINCT i.customer_id AS id, i.customer_name AS name FROM portal.firm_invoices i
      WHERE NOT EXISTS (SELECT 1 FROM portal.clients c WHERE c.billing_id = i.customer_id AND c.id <> $1) ORDER BY name LIMIT 1000`, [params.id]],
  ]);
  if (!client) throw new HttpError(404);
  return { customer: client.billing_id, firm: firm || null, invoices, customers };
}

/** Says by hand which customer of the firm a client is. */
export async function customerSave({ request, db, params, user }) {
  const { customer } = await readJson(request);
  const id = customer ? String(customer) : null;
  if (id && !await db.one('SELECT 1 FROM portal.firm_invoices WHERE customer_id = $1 LIMIT 1', [id])) throw new HttpError(422, 'Please choose a customer from the list.');
  await db.batch([
    ['UPDATE portal.clients SET billing_id = $2 WHERE id = $1', [params.id, id]],
    auditEntry(user.id, 'customer_chosen', params.id, null),
  ]);
  return { ok: true };
}

/** Marks one connected company as the firm's own, or none. Its invoices are read with the next reading. */
export async function firmSave({ request, db, user }) {
  const { client } = await readJson(request);
  if (client && (!UUID.test(String(client)) || !await db.one('SELECT client_id FROM portal.qbo_connections WHERE client_id = $1', [client]))) throw new HttpError(404);
  await db.batch([
    ['UPDATE portal.clients SET is_firm = false WHERE is_firm'],
    ...(client ? [
      ['UPDATE portal.clients SET is_firm = true, billing_id = NULL WHERE id = $1', [client]],
      ['UPDATE portal.qbo_connections SET changed_at = now() WHERE client_id = $1', [client]],
    ] : [[`DELETE FROM portal.firm_invoices WHERE customer_id NOT LIKE 'sample-%'`]]),
    auditEntry(user.id, 'firm_company_chosen', client || null, null),
  ]);
  return { ok: true };
}
