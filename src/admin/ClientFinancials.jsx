// The money of one client as QuickBooks knows it: a summary, every transaction, what it sells and what it buys.
import { Link } from 'react-router';
import Chart from '../shared/Chart.jsx';
import { dayText, exact, joined, money, plural } from '../shared/format.js';
import { Empty } from '../shared/ui.jsx';
import { Figures, Purchases, Sales, Transactions } from './ClientBooks.jsx';
import { Txn } from './accounting/parts.jsx';

// The parts and their addresses
export const PARTS = { financials: ['Summary', Summary], transactions: ['Transactions', Transactions], sales: ['Sales', Sales], purchases: ['Purchases', Purchases] };

export default function Financials({ client, books, section }) {
  const View = PARTS[section][1];
  return (
    <>
      <nav className="picks client-sub" aria-label="Financials">
        {Object.entries(PARTS).map(([key, [label]]) => <Link key={key} to={`/clients/${client.id}/${key}`} aria-current={key === section ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <View client={client} books={books} />
    </>
  );
}

// ---------- The money, as QuickBooks knows it ----------
function Summary({ client, books }) {
  const { connection, months } = books.data || {};
  if (!connection?.balances) return <p className="sub">Reading from QuickBooks…</p>;
  const { balances, work, company } = connection;
  const at = (section) => `/clients/${client.id}/${section}`;
  const currency = company?.currency || client.country;
  const total = (field) => months.slice(0, 12).reduce((sum, month) => sum + Number(month[field] || 0), 0);
  const open = (list, name) => list && joined(plural(list.count, name), list.overdue > 0 && `${list.overdue} overdue`);
  return (
    <>
      <Figures items={[
        ['In the bank', exact(balances.bank, currency), plural(balances.accounts.filter((account) => account.kind === 'bank').length, 'account')],
        ['On cards', exact(balances.cards, currency), 'Owed to the card companies'],
        [<Link to={at('sales')}>Customers owe</Link>, exact(balances.receivables, currency), open(work?.invoices, 'open invoice')],
        [<Link to={at('purchases')}>Owed to suppliers</Link>, exact(balances.payables, currency), open(work?.bills, 'open bill')],
        ['Profit in twelve months', exact(total('net_income'), currency), `${money(total('revenue'), currency)} in, ${money(total('expenses'), currency)} out`],
      ]} />
      <div className="grid grid-client">
        <section><h2 className="client-part">Twelve months</h2><Chart periods={months} country={currency} count={12} /></section>
        <section><h2 className="client-part">Where the money goes</h2><Largest list={balances.costs} currency={currency} /></section>
      </div>
      <div className="grid grid-3">
        <section>
          <h2 className="client-part">Bank and cards</h2>
          <ul className="persons">
            {balances.accounts.map((account) => (
              <li key={account.id}><span><strong>{account.name}</strong></span><span className="amount">{exact(account.kind === 'cards' ? -account.amount : account.amount, account.currency || currency)}</span><span className="row-meta">{account.kind === 'cards' ? 'Card' : 'Bank account'}</span></li>
            ))}
          </ul>
          {!balances.accounts.length && <Empty>No bank account in QuickBooks yet.</Empty>}
        </section>
        <Waiting title="Invoices waiting for money" list={work?.invoices} entity="Invoice" to={at('sales')} today={client.today} currency={currency} />
        <Waiting title="Bills to pay" list={work?.bills} entity="Bill" to={at('purchases')} today={client.today} currency={currency} />
      </div>
    </>
  );
}

/** The largest accounts with a bar each. They are there from the next full reading on. */
function Largest({ list, currency }) {
  if (!list?.length) return <Empty>{list ? 'No costs in the last twelve months.' : 'This appears with the next reading from QuickBooks.'}</Empty>;
  return (
    <ul className="shares">
      {list.slice(0, 6).map((account) => (
        <li key={account.id}>
          <span>{account.name.replaceAll(':', ': ')}</span><span className="amount">{exact(account.amount, currency)}</span>
          <svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width={(account.amount / list[0].amount) * 100} height="6" /></svg>
        </li>
      ))}
    </ul>
  );
}

function Waiting({ title, list, entity, to, today, currency }) {
  return (
    <section>
      <h2 className="client-part">{title}{list?.count > 6 && <Link to={to}>All {list.count}</Link>}</h2>
      {list?.items.length ? (
        <ul className="persons">
          {list.items.slice(0, 6).map((item) => (
            <li key={item.id}>
              <Txn item={{ ...item, entity }}><strong>{item.name || 'Without a name'}</strong></Txn>
              <span className="amount">{exact(item.amount, item.currency || currency)}</span>
              <span className={item.due && item.due < today ? 'late' : 'row-meta'}>{item.due ? `${item.due < today ? 'Overdue since' : 'Due'} ${dayText(item.due)}` : 'Open'}</span>
            </li>
          ))}
        </ul>
      ) : <Empty>Nothing is open.</Empty>}
    </section>
  );
}
