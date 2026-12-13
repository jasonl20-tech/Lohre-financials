// Our own invoices to clients. The firm writes them outside of this system, so only the invented ones of the test
// clients are here until there is a place to enter or write them.
import { HttpError } from './http.js';

/** Our invoices to one client, the latest first. */
export async function ofClient({ db, params }) {
  const [[client], invoices] = await db.batch([
    ['SELECT id FROM portal.clients WHERE id = $1', [params.id]],
    [`SELECT i.id, i.number, i.issued, i.due, i.total, i.balance, i.currency
      FROM portal.firm_invoices i JOIN portal.clients c ON c.billing_id = i.customer_id WHERE c.id = $1 ORDER BY i.issued DESC, i.number DESC LIMIT 100`, [params.id]],
  ]);
  if (!client) throw new HttpError(404);
  return { invoices };
}
