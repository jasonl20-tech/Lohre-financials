// What stands in the books of a client, section by section: its transactions, what it sells and buys, and its reports.
// It is read from QuickBooks when the section is opened, and kept for ten minutes. A row opens the transaction beside the page.
import { useState } from 'react';
import { useApi } from '../shared/api.js';
import { dateText, dayText, exact, joined, mailto, monthLabel, plural } from '../shared/format.js';
import { Empty, Icon } from '../shared/ui.jsx';
import { ONE_DAY, REPORTS, ReportTable } from './accounting/Reports.jsx';
import { KINDS, Reading, Txn, accountName, titleOf, txnOf } from './accounting/parts.jsx';
import { lastMonths } from './work.jsx';

const KEEP = 600;
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const contains = (item, wanted) => !wanted || [titleOf(item), item.memo, item.number, item.category, item.account, String(Math.abs(item.total ?? item.amount))].some((value) => String(value || '').toLowerCase().includes(wanted));

/** Choices in one line, the current one underlined. options: [[key, label], ...] */
const Choices = ({ label, options, value, choose }) => (
  <div className="picks" role="group" aria-label={label}>
    {options.map(([key, text]) => <button key={key} type="button" aria-pressed={key === value} onClick={() => choose(key)}>{text}</button>)}
  </div>
);
const Search = ({ text, setText }) => <input className="input" type="search" placeholder="Search" aria-label="Search" value={text} onChange={(event) => setText(event.target.value)} />;

/** Amounts as plain text in one line. items: [[label, value, note]] */
export const Figures = ({ items }) => (
  <dl className="keyline">{items.map(([label, value, note], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd>{note && <dd className="keyline-note">{note}</dd>}</div>)}</dl>
);

function MonthPicker({ today, month, choose }) {
  const months = lastMonths(today, 24).reverse();
  const at = months.indexOf(month);
  const arrow = (by, icon, label) => <button type="button" aria-label={label} disabled={!months[at + by]} onClick={() => choose(months[at + by])}><Icon name={icon} /></button>;
  return (
    <div className="picker">
      {arrow(1, 'left', 'Month before')}
      <select aria-label="Month" value={month} onChange={(event) => choose(event.target.value)}>{months.map((value) => <option key={value} value={value}>{monthLabel(value)}</option>)}</select>
      {arrow(-1, 'right', 'Month after')}
    </div>
  );
}

// ---------- Transactions ----------
export function Transactions({ client, books }) {
  const [chosen, setMonth] = useState(null);
  const [text, setText] = useState('');
  // The latest month in which something happened
  const month = chosen || books.data?.months.find((entry) => Number(entry.revenue) || Number(entry.expenses))?.month || `${client.today.slice(0, 7)}-01`;
  const query = useApi(`/clients/${client.id}/accounting/transactions?month=${month}`, { keep: KEEP, enabled: Boolean(books.data) });
  const items = (query.data?.items || []).filter((item) => contains(item, text.trim().toLowerCase()));
  return (
    <>
      <div className="client-bar"><MonthPicker today={client.today} month={month} choose={setMonth} /><Search text={text} setText={setText} />{query.data && <span className="row-meta">{plural(items.length, 'transaction')}</span>}</div>
      {!query.data ? <Reading query={query} /> : items.length ? (
        <table className="sheet">
          <thead><tr><th scope="col">Date</th><th scope="col">Name</th><th scope="col">Kind</th><th scope="col">Account</th><th scope="col">Category</th><th scope="col" className="num">Amount</th></tr></thead>
          <tbody>
            {items.map((item) => (
              <tr key={txnOf(item)}>
                <td>{dayText(item.date)}</td>
                <td><Txn item={item}><strong>{titleOf(item)}</strong>{item.memo && item.name && <span>{item.memo}</span>}</Txn></td>
                <td data-label="Kind">{joined(KINDS[item.entity] || item.type, item.number)}</td>
                <td data-label="Account">{item.account}</td>
                <td data-label="Category">{item.category ? accountName({ name: item.category }) : item.categories ? 'Several' : ''}</td>
                <td data-label="Amount" className="num">{exact(item.amount, query.data.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <Empty>{text ? 'Nothing matches this search.' : `Nothing was recorded in ${monthLabel(month)}.`}</Empty>}
    </>
  );
}

// ---------- Sales and purchases ----------
const SIDES = {
  sales: { who: 'Customer', people: 'Customers', total: 'Sold', open: 'Customers owe', receipt: 'Sales receipt', none: 'No sales in the last twelve months.' },
  purchases: { who: 'Supplier', people: 'Suppliers', total: 'Spent', open: 'Owed to suppliers', receipt: 'Paid at once', none: 'No purchases in the last twelve months.' },
};
export const Sales = ({ client }) => <Trade key="sales" client={client} side="sales" />;
export const Purchases = ({ client }) => <Trade key="purchases" client={client} side="purchases" />;

function Trade({ client, side }) {
  const words = SIDES[side];
  const query = useApi(`/clients/${client.id}/accounting/trade?side=${side}`, { keep: KEEP });
  const [show, setShow] = useState('all');
  const [person, setPerson] = useState(null);
  const [text, setText] = useState('');
  if (!query.data) return <Reading query={query} />;
  const { items, people, currency, today, from, more } = query.data;
  const isLate = (item) => item.open > 0 && item.due && item.due < today;
  const sum = (list, field) => list.reduce((all, item) => all + item[field] * item.rate, 0);
  const open = items.filter((item) => item.open > 0);
  const late = items.filter(isLate);
  const recent = items.filter((item) => item.date >= from);
  const fits = { all: () => true, open: (item) => item.open > 0, late: isLate, paid: (item) => !item.open };
  const list = items.filter((item) => fits[show](item) && (!person || item.person === person) && contains(item, text.trim().toLowerCase()));
  const ranking = people.map((entry) => { const own = items.filter((item) => item.person === entry.id); return { ...entry, total: sum(own.filter((item) => item.date >= from), 'total'), open: sum(own, 'open') }; })
    .sort((a, b) => b.total - a.total || b.open - a.open || a.name.localeCompare(b.name));
  return (
    <>
      <Figures items={[
        [words.open, exact(sum(open, 'open'), currency), plural(open.length, side === 'sales' ? 'open invoice' : 'open bill')],
        ['Overdue', exact(sum(late, 'open'), currency), plural(late.length, side === 'sales' ? 'invoice' : 'bill')],
        [`${words.total} in twelve months`, exact(sum(recent, 'total'), currency), `${plural(recent.length, 'transaction')}, with tax${more ? ', only the latest 1,000' : ''}`],
        [words.people, people.length, `${ranking.filter((entry) => entry.total).length} active in twelve months`],
      ]} />
      <div className="grid grid-client">
        <section>
          <div className="client-bar">
            <Choices label="Show" value={show} choose={setShow} options={[['all', 'All'], ['open', 'Open'], ['late', 'Overdue'], ['paid', 'Paid']]} />
            <Search text={text} setText={setText} />
            {person && <button className="btn-text" type="button" onClick={() => setPerson(null)}>Show everyone again</button>}
          </div>
          {list.length ? (
            <table className="sheet">
              <thead><tr><th scope="col">Date</th><th scope="col">{words.who}</th><th scope="col">Number</th><th scope="col">State</th><th scope="col" className="num">Amount</th><th scope="col" className="num">Open</th></tr></thead>
              <tbody>
                {list.map((item) => (
                  <tr key={txnOf(item)}>
                    <td>{dayText(item.date)}</td>
                    <td><Txn item={item}><strong>{titleOf(item)}</strong>{item.memo && item.name && <span>{item.memo}</span>}</Txn></td>
                    <td data-label="Number">{item.number}</td>
                    <td data-label="State">{isLate(item) ? <span className="late">{plural(daysBetween(item.due, today), 'day')} late</span> : item.open ? `Due ${item.due ? dayText(item.due) : 'now'}` : <span className="row-meta">{item.due ? 'Paid' : words.receipt}</span>}</td>
                    <td data-label="Amount" className="num">{exact(item.total, item.currency || currency)}</td>
                    <td data-label="Open" className="num">{item.open ? exact(item.open, item.currency || currency) : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Empty>{items.length ? 'Nothing matches this selection.' : words.none}</Empty>}
        </section>
        <section>
          <h2 className="client-part">{words.people}</h2>
          <ul className="persons">
            {ranking.map((entry) => (
              <li key={entry.id} aria-current={entry.id === person || undefined}>
                <button className="txn" type="button" onClick={() => setPerson(entry.id === person ? null : entry.id)}><strong>{entry.name}</strong>{entry.open > 0 && <span>{exact(entry.open, currency)} open</span>}</button>
                <span className="amount">{entry.total ? exact(entry.total, currency) : ''}</span>
                {(entry.email || entry.phone) && <span className="row-meta">{entry.email && <a className="plain" href={mailto(entry.email)}>{entry.email}</a>}{entry.email && entry.phone && ' · '}{entry.phone}</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

// ---------- Reports ----------
export function Reports({ client }) {
  const [name, setName] = useState('ProfitAndLoss');
  const [month, setMonth] = useState(`${client.today.slice(0, 7)}-01`);
  const [range, setRange] = useState('year');
  const query = useApi(`/clients/${client.id}/accounting/report?name=${name}&month=${month}&range=${range}`, { keep: KEEP });
  const report = query.data;
  return (
    <>
      <div className="client-bar">
        <Choices label="Report" value={name} choose={setName} options={Object.entries(REPORTS).map(([key, [title]]) => [key, title])} />
        {!ONE_DAY.includes(name) && <select className="input input-short" aria-label="Period" value={range} onChange={(event) => setRange(event.target.value)}><option value="year">Financial year so far</option><option value="month">One month</option></select>}
        <MonthPicker today={client.today} month={month} choose={setMonth} />
        <button className="btn btn-line" type="button" onClick={() => window.print()}>Print</button>
      </div>
      {!report ? <Reading query={query} /> : (
        <section className="report">
          <header className="report-title">
            <h2>{REPORTS[name][0]}</h2>
            <p className="sub">{joined(client.legal_name || client.name, report.from ? `${dateText(report.from)} to ${dateText(report.to)}` : `As of ${dateText(report.to)}`, report.currency)}</p>
          </header>
          <ReportTable report={report} />
        </section>
      )}
    </>
  );
}
