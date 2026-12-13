// Our own invoices to a client, from the firm's own QuickBooks company. What the client invoices to its customers
// belongs to its books (accounting/Documents.jsx).
import { Link } from 'react-router';
import { post, useAction, useApi } from '../shared/api.js';
import { dateText, dayText, exact, joined, plural } from '../shared/format.js';
import { Card, Empty, Notice } from '../shared/ui.jsx';

const isOpen = (invoice) => Number(invoice.balance) > 0;
/** "Paid", "Due 18 Dec" or "12 days late". */
function Standing({ invoice, today }) {
  if (!isOpen(invoice)) return <span className="row-meta">Paid</span>;
  if (invoice.due && invoice.due < today) return <span className="late">{plural(Math.round((Date.parse(today) - Date.parse(invoice.due)) / 86_400_000), 'day')} late</span>;
  return <span>{invoice.due ? `Due ${dayText(invoice.due)}` : 'Open'}</span>;
}
const openOf = (invoices) => invoices.filter(isOpen).reduce((sum, invoice) => sum + Number(invoice.balance), 0);

/** Why there are no invoices yet, or whom the client is among our customers. */
function Missing({ client, data }) {
  const choose = useAction((customer) => post(`/clients/${client.id}/customer`, { customer }));
  if (!data.firm && !data.customers.length) {
    return <Empty>Our invoices come from our own QuickBooks company. Connect it and mark it as ours on the page <Link to="/quickbooks">QuickBooks</Link>.</Empty>;
  }
  return (
    <>
      <Empty>No customer with this name or email in our own QuickBooks. Who is it there?</Empty>
      <select className="input" aria-label="Customer in our QuickBooks" value="" disabled={choose.busy} onChange={(event) => choose.run(event.target.value)}>
        <option value="">Choose a customer</option>
        {data.customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
      </select>
      {choose.error && <Notice inline>{choose.error}</Notice>}
    </>
  );
}

/** The latest invoices, for the overview. */
export function InvoicesCard({ client }) {
  const { data } = useApi(`/clients/${client.id}/invoices`);
  if (!data) return null;
  const open = openOf(data.invoices);
  return (
    <Card title="Our invoices" aside={data.customer && <Link to={`/clients/${client.id}/invoices`}>{open ? `${exact(open, data.invoices[0].currency)} open` : 'All invoices'}</Link>}>
      {!data.customer ? <Missing client={client} data={data} /> : data.invoices.length ? (
        <ul className="rows">
          {data.invoices.slice(0, 3).map((invoice) => (
            <li className="row row-small" key={invoice.id}>
              <span className="row-main"><span>{exact(invoice.total, invoice.currency)}</span><span className="row-meta">{joined(invoice.number && `No. ${invoice.number}`, dayText(invoice.issued))}</span></span>
              <span className="row-side"><Standing invoice={invoice} today={client.today} /></span>
            </li>
          ))}
        </ul>
      ) : <Empty>No invoice yet.</Empty>}
    </Card>
  );
}

export default function Invoices({ client }) {
  const { data, error } = useApi(`/clients/${client.id}/invoices`);
  const change = useAction(() => post(`/clients/${client.id}/customer`, { customer: null }));
  if (!data) return error ? <Notice>{error.message}</Notice> : <p className="sub">Loading…</p>;
  const open = openOf(data.invoices);
  return (
    <Card title="Our invoices to this client" aside={data.invoices.length > 0 && (open ? `${exact(open, data.invoices[0].currency)} open` : 'Everything is paid')}>
      {!data.customer ? <Missing client={client} data={data} /> : data.invoices.length ? (
        <>
          <table className="table">
            <thead><tr><th scope="col">Number</th><th scope="col">Date</th><th scope="col">State</th><th scope="col" className="num">Amount</th><th scope="col" className="num">Open</th></tr></thead>
            <tbody>
              {data.invoices.map((invoice) => (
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
          <p className="card-note">In our QuickBooks this client is “{data.invoices[0].customer_name}”. <button className="btn-text" type="button" disabled={change.busy} onClick={() => change.run()}>That is wrong</button></p>
        </>
      ) : <Empty>No invoice to this client yet.</Empty>}
    </Card>
  );
}
