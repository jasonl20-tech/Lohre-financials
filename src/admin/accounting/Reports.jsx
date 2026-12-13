// Reports and analysis as tiles. Each opens a page of its own: the reports of QuickBooks, ready to print, and what can
// be read from twelve months side by side.
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApi } from '../../shared/api.js';
import Chart from '../../shared/Chart.jsx';
import { BASES, dateText, exact, figure, joined, money, monthLabel } from '../../shared/format.js';
import { Card, Empty } from '../../shared/ui.jsx';
import { lastDay } from '../work.jsx';
import { figuresOf } from './Overview.jsx';
import { GROUPS, Reading, Screen, accountName, byNumber, useAccounts, useClient } from './parts.jsx';

/** What a report of QuickBooks is about, and its most important number: of(sum, previous) with the sums of the groups of accounts. */
export const REPORTS = {
  ProfitAndLoss: ['Profit and loss', 'Net profit', (sum) => sum('Income') - sum('Costs')],
  BalanceSheet: ['Balance sheet', 'Everything the company has', (sum, type) => sum('Assets') + type('Bank') + type('Accounts Receivable')],
  CashFlow: ['Cash flow', 'Change on the bank accounts', (_, type, before) => type('Bank') - before('Bank')],
  AgedReceivables: ['Customers owe', 'Open invoices by age', (_, type) => type('Accounts Receivable')],
  AgedPayables: ['Owed to suppliers', 'Open bills by age', (_, type) => type('Accounts Payable')],
  TrialBalance: ['Trial balance', 'Debit and credit of every account'],
};
const ANALYSIS = {
  months: ['Twelve months', 'Revenue, costs and profit side by side'],
  accounts: ['Account by account', 'Each income and cost account, and what stands out'],
  CustomerSales: ['Sales by customer', 'Who brings in how much'],
  VendorExpenses: ['Spending by supplier', 'Where the money goes'],
};
export const ONE_DAY = ['BalanceSheet', 'AgedReceivables', 'AgedPayables']; // reports for a day, not for a period

export default function Reports({ item }) {
  if (item === 'months') return <Months />;
  if (item === 'accounts') return <ByAccount />;
  if (ANALYSIS[item]) return <Ranking key={item} name={item} />;
  return REPORTS[item] ? <Report key={item} name={item} /> : <Tiles />;
}

function Tiles() {
  const { month, today, currency, at } = useClient();
  const { data } = useAccounts(month);
  const place = data?.months.indexOf(month);
  const total = (back, fits) => data.accounts.filter(fits).reduce((sum, account) => sum + (data.values[account.id]?.[place - back] || 0), 0);
  const group = (name) => total(0, (account) => GROUPS[name].includes(account.type));
  const type = (back) => (wanted) => total(back, (account) => account.type === wanted);
  const tile = ([key, [name, text, of]]) => (
    <Link className="tile" key={key} to={at(`reports/${key}`)}>
      <strong className="tile-title">{name}</strong>
      {of && <strong className="tile-number">{data ? money(of(group, type(0), type(1)), currency) : '…'}</strong>}
      <span className="tile-note">{text}</span>
    </Link>
  );
  return (
    <Screen title={`Reports, ${monthLabel(month)}`} picker sub={lastDay(month) >= today ? 'As of today, straight from QuickBooks.' : `Up to ${dateText(lastDay(month))}, straight from QuickBooks.`}>
      <h2 className="part">Reports</h2>
      <div className="tiles tiles-3">{Object.entries(REPORTS).map(tile)}</div>
      <h2 className="part">Analysis</h2>
      <div className="tiles tiles-4">{Object.entries(ANALYSIS).map(tile)}</div>
    </Screen>
  );
}

const useBack = () => { const { at } = useClient(); return { to: at('reports'), label: 'All reports' }; };

/** Whether a report is about one month or the whole financial year up to it, kept in the address. */
function useRange() {
  const [search, setSearch] = useSearchParams();
  const year = search.get('range') === 'year';
  return [year, (
    <select className="input input-short" aria-label="Period" value={year ? 'year' : 'month'} onChange={(event) => setSearch((now) => { if (event.target.value === 'year') now.set('range', 'year'); else now.delete('range'); return now; }, { replace: true })}>
      <option value="month">One month</option><option value="year">Financial year so far</option>
    </select>
  )];
}

// ---------- Reports of QuickBooks ----------
const shown = (value) => (/^-?[\d,]*\.?\d+$/.test(value) ? figure(value.replace(/,/g, '')) : value);
const WITH_ACCOUNTS = ['ProfitAndLoss', 'BalanceSheet', 'TrialBalance']; // their lines are accounts and open the sheet

/** The lines of a report. accountAt(id): address of the sheet of an account, if its lines are accounts. */
export function ReportTable({ report, accountAt }) {
  if (!report.rows.length) return <Empty>QuickBooks has no figures for this period.</Empty>;
  return (
    <div className="report-scroll">
      <table>
        {report.columns.filter(Boolean).length > 1 && <thead><tr>{report.columns.map((column, index) => <th key={index} scope="col">{column}</th>)}</tr></thead>}
        <tbody>
          {report.rows.map((row, index) => (
            <tr key={index} className={`report-${row.kind}${row.kind === 'total' && !row.level ? ' report-sum' : ''}`}>
              {row.cells.map((cell, place) => (place ? <td key={place}>{shown(cell)}</td> : (
                <th key={place} scope="row" colSpan={row.cells.length === 1 ? report.columns.length : undefined} style={{ '--level': row.level }}>
                  {row.id && row.kind !== 'total' && accountAt ? <Link className="plain" to={accountAt(row.id)}>{cell}</Link> : cell}
                </th>
              )))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Report({ name }) {
  const { path, month, client, at } = useClient();
  const [year, range] = useRange();
  const query = useApi(`${path}/report?name=${name}&month=${month}&range=${year ? 'year' : 'month'}`);
  const report = query.data;
  const title = REPORTS[name][0];
  return (
    <Screen title={title} back={useBack()} picker entry={false} actions={<>{!ONE_DAY.includes(name) && range}{report && <button className="btn btn-line" type="button" onClick={() => window.print()}>Print or save as PDF</button>}</>}>
      {!report ? <Reading query={query} /> : (
        <Card className="report">
          <header className="report-title">
            <h2>{title}</h2>
            <p className="sub">{joined(client.legal_name || client.name, report.from ? `${dateText(report.from)} to ${dateText(report.to)}` : `As of ${dateText(report.to)}`, report.currency, BASES[report.basis?.toLowerCase()] && `${BASES[report.basis.toLowerCase()]} basis`)}</p>
          </header>
          <ReportTable report={report} accountAt={WITH_ACCOUNTS.includes(name) && ((account) => at(`accounts/${account}`))} />
        </Card>
      )}
    </Screen>
  );
}

// ---------- Analysis ----------
function Months() {
  const { month, figures, currency } = useClient();
  const months = figures.map(figuresOf);
  return (
    <Screen title="Twelve months" back={useBack()} entry={false}>
      <Card><Chart periods={months} country={currency} count={12} month={month} /></Card>
      <table className="sheet">
        <thead><tr><th scope="col">Month</th><th scope="col" className="num">Revenue</th><th scope="col" className="num">Costs</th><th scope="col" className="num">Net profit</th><th scope="col" className="num">Margin</th></tr></thead>
        <tbody>
          {months.map((entry) => (
            <tr key={entry.month}><th scope="row">{monthLabel(entry.month)}</th><td data-label="Revenue" className="num">{figure(entry.revenue)}</td><td data-label="Costs" className="num">{figure(entry.expenses)}</td><td data-label="Net profit" className="num">{figure(entry.profit)}</td>
              <td data-label="Margin" className="num">{entry.revenue > 0 ? `${Math.round((entry.profit / entry.revenue) * 100)}%` : ''}</td></tr>
          ))}
        </tbody>
      </table>
    </Screen>
  );
}

/** Whether a month lies far from the others of its row: more than half away from their average, and not just small change. */
function standsOut(values, index, total) {
  const others = values.filter((value, at) => at !== index && value);
  if (others.length < 3) return false;
  const usual = others.reduce((sum, value) => sum + value, 0) / others.length;
  return Math.abs(values[index] - usual) > Math.abs(usual) / 2 && Math.abs(values[index] - usual) > Math.abs(total) / 100;
}

/** Every income and cost account over twelve months. A month that lies far from the others is marked. */
function ByAccount() {
  const { month, today, at, currency } = useClient();
  const query = useAccounts(month);
  const title = 'Account by account';
  const back = useBack();
  if (!query.data) return <Screen title={title} back={back} picker entry={false}><Reading query={query} /></Screen>;
  const { accounts, months, values } = query.data;
  const sums = (name) => months.map((_, index) => accounts.filter((account) => GROUPS[name].includes(account.type)).reduce((sum, account) => sum + (values[account.id]?.[index] || 0), 0));
  const all = (list) => list.reduce((sum, value) => sum + value, 0);
  const isRunning = (index) => lastDay(months[index]) >= today; // a month that is not over says little yet
  const whole = (value) => money(value, currency).replace(/[^\d,.-]/g, '');
  return (
    <Screen title={title} back={back} picker entry={false} sub={`Whole amounts in ${query.data.currency}. Marked is what lies far from the other months of an account.`}>
      <div className="matrix">
        <table>
          <thead><tr><th scope="col" />{months.map((entry) => <th scope="col" key={entry} className={entry === month ? 'is-month' : ''}>{monthLabel(entry, 'short')}</th>)}<th scope="col">Total</th></tr></thead>
          {['Income', 'Costs'].map((name) => {
            const total = sums(name);
            return (
              <tbody key={name}>
                <tr className="matrix-head"><th scope="rowgroup" colSpan={months.length + 2}>{name}</th></tr>
                {accounts.filter((account) => GROUPS[name].includes(account.type) && values[account.id]?.some(Boolean)).sort(byNumber).map((account) => (
                  <tr key={account.id}>
                    <th scope="row"><Link className="plain" to={at(`accounts/${account.id}`)}>{accountName(account)}</Link></th>
                    {values[account.id].map((value, index) => {
                      const isOdd = !isRunning(index) && standsOut(values[account.id].filter((_, place) => !isRunning(place)), index, all(total) / months.length);
                      return <td key={months[index]} className={isOdd ? 'is-odd' : ''}><Link className="plain" to={at(`accounts/${account.id}`, { month: months[index].slice(0, 7) })}>{value || isOdd ? whole(value) : ''}</Link></td>;
                    })}
                    <td>{whole(all(values[account.id]))}</td>
                  </tr>
                ))}
                <tr className="matrix-sum"><th scope="row">{name}</th>{total.map((value, index) => <td key={months[index]}>{whole(value)}</td>)}<td>{whole(all(total))}</td></tr>
              </tbody>
            );
          })}
          <tfoot><tr className="matrix-sum"><th scope="row">Net profit</th>{sums('Income').map((value, index) => <td key={months[index]}>{whole(value - sums('Costs')[index])}</td>)}<td>{whole(all(sums('Income')) - all(sums('Costs')))}</td></tr></tfoot>
        </table>
      </div>
    </Screen>
  );
}

/** Customers or suppliers by amount. */
function Ranking({ name }) {
  const { path, month, currency } = useClient();
  const [year, range] = useRange();
  const [all, setAll] = useState(false);
  const query = useApi(`${path}/report?name=${name}&month=${month}&range=${year ? 'year' : 'month'}`);
  const rows = query.data?.rows.filter((row) => row.kind === 'line').map((row) => ({ name: row.cells[0], amount: Number(String(row.cells.at(-1)).replace(/,/g, '')) || 0 })).filter((row) => row.amount).sort((a, b) => b.amount - a.amount);
  const total = rows?.reduce((sum, row) => sum + row.amount, 0);
  return (
    <Screen title={ANALYSIS[name][0]} back={useBack()} picker entry={false} actions={range} sub={rows && joined(query.data.from && `${dateText(query.data.from)} to ${dateText(query.data.to)}`, exact(total, currency))}>
      {!rows ? <Reading query={query} /> : rows.length ? (
        <>
          <ol className="ranking">
            {(all ? rows : rows.slice(0, 15)).map((row, index) => (
              <li key={index}>
                <span>{row.name || 'Without a name'}</span>
                <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width={Math.max(row.amount / rows[0].amount, 0) * 100} height="10" /></svg>
                <strong className="amount">{exact(row.amount, currency)}</strong><span className="row-meta">{total > 0 && `${Math.round((row.amount / total) * 100)}%`}</span>
              </li>
            ))}
          </ol>
          {rows.length > 15 && <p className="card-actions"><button className="btn btn-line" type="button" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button></p>}
        </>
      ) : <Empty>QuickBooks has no figures for this period.</Empty>}
    </Screen>
  );
}
