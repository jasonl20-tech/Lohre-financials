// Our own invoices to a client. What the client invoices to its customers belongs to its books (accounting/Documents.jsx).
import { useApi } from '../shared/api.js';
import { dateText, dayText, exact, plural } from '../shared/format.js';
import { Part } from './parts.jsx';

const isOpen = (invoice) => Number(invoice.balance) > 0;
/** "Paid", "Due 18 Dec" or "12 days late". */
function Standing({ invoice, today }) {
  if (!isOpen(invoice)) return <span className="row-meta">Paid</span>;
  if (invoice.due && invoice.due < today) return <span className="late">{plural(Math.round((Date.parse(today) - Date.parse(invoice.due)) / 86_400_000), 'day')} late</span>;
  return <span>{invoice.due ? `Due ${dayText(invoice.due)}` : 'Open'}</span>;
}

/** The part "Our invoices" of the client info. Without any invoice there is nothing to show. */
export default function Invoices({ client }) {
  const invoices = useApi(`/clients/${client.id}/invoices`).data?.invoices || [];
  if (!invoices.length) return null;
  const open = invoices.filter(isOpen).reduce((sum, invoice) => sum + Number(invoice.balance), 0);
  return (
    <Part id="invoices" title="Our invoices">
      <table className="table">
        <thead><tr><th scope="col">Number</th><th scope="col">Date</th><th scope="col">State</th><th scope="col" className="num">Amount</th><th scope="col" className="num">Open</th></tr></thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <th scope="row">{invoice.number || 'Without a number'}</th>
              <td data-label="Date">{invoice.issued && dateText(invoice.issued)}</td>
              <td data-label="State"><Standing invoice={invoice} today={client.today} /></td>
              <td data-label="Amount" className="num">{exact(invoice.total, invoice.currency)}</td>
              <td data-label="Open" className="num">{isOpen(invoice) ? exact(invoice.balance, invoice.currency) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="card-note">{open ? `${exact(open, invoices[0].currency)} open.` : 'Everything is paid.'}</p>
    </Part>
  );
}
