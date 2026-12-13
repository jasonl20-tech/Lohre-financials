// What the accounting pages share: the client whose books are open, the kinds of accounts, choosing a category, and
// the links to a transaction and to its files.
import { createContext, use, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { post, useAction, useApi } from '../../shared/api.js';
import { dateText, monthLabel, plural } from '../../shared/format.js';
import { Icon, Notice } from '../../shared/ui.jsx';
import { layout, pdfOf, saveFile } from '../pdf.js';
import { STATES, lastMonths, shiftMonth } from '../work.jsx';

/**
 * The books that are open: { id, path, client, connection, books, questions, periods, figures, month, today, currency, at, tell }.
 *   path: address of the accounting API of this client; at(page, query): address of a page here, in the same month
 *   tell(text, undo): says at the bottom of the screen what was done, and how to take it back
 */
export const Books = createContext(null);
export const useClient = () => use(Books);

export const Reading = ({ query }) => (query.error ? <Notice>{query.error.message}</Notice> : <p className="sub">Reading from QuickBooks…</p>);

// ---------- Pages ----------
/**
 * A page of the accounting. The sidebar already says what it is, so only pages below one have a heading, with the way back.
 * Everything else in the line above the content: sub on the left, actions on the right.
 */
export function Screen({ title, heading, back, sub, actions, children }) {
  const { client } = useClient();
  useEffect(() => { document.title = `${client.name}, ${title} · Lohre & Co.`; }, [client.name, title]);
  return (
    <>
      {back && <Link className="back" to={back.to}><Icon name="back" />{back.label}</Link>}
      {(heading || sub || actions) && (
        <header className="screen-top">
          <div>{heading && <h2>{heading}</h2>}{sub && <p className="sub">{sub}</p>}</div>
          {actions && <div className="screen-actions">{actions}</div>}
        </header>
      )}
      {children}
    </>
  );
}

/** The parts of a page in one line, the current one dark. items: [[address, name, whether it is the current one, count]] */
export const Picks = ({ label, items }) => (
  <nav className="picks" aria-label={label}>
    {items.map(([to, name, current, count]) => <Link key={to} to={to} aria-current={current ? 'page' : undefined}>{name}{count > 0 && ` ${count}`}</Link>)}
  </nav>
);

export const Search = ({ label = 'Search', value, onChange }) => <input className="input" type="search" placeholder={label} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />;

/** Saves a table as a PDF with our logo. report: { columns, rows: [{ kind, level, cells }] }, the form of QuickBooks reports. */
export function PdfButton({ title, period, until, report }) {
  const { client, today } = useClient();
  const save = useAction(async () => {
    const pages = layout({ report, title, company: client.legal_name || client.name, country: client.country, made: dateText(today), period });
    saveFile(await pdfOf(pages, `${title}, ${client.name}`), `${client.name} - ${title} - ${until}.pdf`);
  }, { refresh: [] });
  return <button className="btn btn-line" type="button" disabled={!report || save.busy} onClick={() => save.run()}><Icon name="download" />{save.error ? 'Try again' : 'PDF'}</button>;
}

/** Changes the month in the address, and with it the whole page. */
export function useMonth() {
  const [, setSearch] = useSearchParams();
  return (month) => setSearch((now) => { now.set('month', month.slice(0, 7)); return now; });
}

/** waiting: the month of every line that is to be posted. */
export function MonthPicker({ waiting = [] }) {
  const { client, month, today } = useClient();
  const choose = useMonth();
  const months = [...new Set([...lastMonths(today, 36), month])].sort().reverse();
  const stateOf = (value) => client.months.find((entry) => entry.month === value)?.state;
  const at = months.indexOf(month);
  const left = (value) => waiting.filter((entry) => entry === value).length;
  const arrow = (by, icon, label) => <button type="button" aria-label={label} disabled={!months[at + by]} onClick={() => choose(months[at + by])}><Icon name={icon} /></button>;
  return (
    <div className="picker">
      {arrow(1, 'left', 'Month before')}
      <select aria-label="Month" value={month} onChange={(event) => choose(event.target.value)}>
        {months.map((value) => <option key={value} value={value}>{monthLabel(value)}{left(value) ? `, ${left(value)} to post` : stateOf(value) === 'closed' || !waiting.length ? stateOf(value) && `, ${STATES[stateOf(value)]}` : ''}</option>)}
      </select>
      {arrow(-1, 'right', 'Month after')}
    </div>
  );
}

// ---------- Accounts ----------
/** The kinds of accounts and the types of QuickBooks behind them, in the order an accountant reads them. */
export const GROUPS = {
  'Bank and cards': ['Bank', 'Credit Card'],
  'Customers and suppliers': ['Accounts Receivable', 'Accounts Payable'],
  Income: ['Income', 'Other Income'],
  Costs: ['Cost of Goods Sold', 'Expense', 'Other Expense'],
  Assets: ['Other Current Asset', 'Fixed Asset', 'Other Asset'],
  'Debts and equity': ['Other Current Liability', 'Long Term Liability', 'Equity'],
};
export const TYPES = {
  Bank: 'Bank account', 'Credit Card': 'Card', 'Accounts Receivable': 'What customers owe', 'Accounts Payable': 'What is owed to suppliers', Income: 'Income', 'Other Income': 'Other income', 'Cost of Goods Sold': 'Cost of goods sold',
  Expense: 'Costs', 'Other Expense': 'Other costs', 'Other Current Asset': 'Current asset', 'Fixed Asset': 'Fixed asset', 'Other Asset': 'Other asset', 'Other Current Liability': 'Short-term debt', 'Long Term Liability': 'Long-term debt', Equity: 'Equity',
};
/** What an account is, for somebody who does not know its name: "Costs · Profit and loss". */
export const kindOf = ({ type }) => TYPES[type] && `${TYPES[type]} · ${['Income', 'Other Income', 'Cost of Goods Sold', 'Expense', 'Other Expense'].includes(type) ? 'Profit and loss' : 'Balance sheet'}`;
export const groupOf = (account) => Object.keys(GROUPS).find((name) => GROUPS[name].includes(account.type));
/** Whether a transaction can be given this account as its category. QuickBooks keeps the other accounts by itself. */
export const isCategory = (account) => Boolean(account) && !account.tax && !['Bank and cards', 'Customers and suppliers'].includes(groupOf(account));
/** "Money in transit" is kept by us as an account of the bank, see functions/_app/ledger.js. Nothing lies on it for long. */
export const isTransit = (account) => account?.type === 'Bank' && account.name.toLowerCase() === 'money in transit';
export const isMoney = (account) => groupOf(account) === 'Bank and cards' && !isTransit(account);
/** Only on a bank or card account money came in or went out. Everything else, such as an invoice, is shown without a sign. */
export const amountOn = (accounts, item) => (accounts.some((account) => account.id === item.account_id && isMoney(account)) ? item.amount : Math.abs(item.amount));
export const accountName = (account) => account.name.replaceAll(':', ': ');
export const byNumber = (a, b) => (a.number || '').localeCompare(b.number || '', undefined, { numeric: true }) || a.name.localeCompare(b.name);

/** The accounts as options of a select. groups: which kinds, in this order. */
export const AccountOptions = ({ accounts, groups = Object.keys(GROUPS), without }) => groups.map((name) => {
  const list = accounts.filter((account) => GROUPS[name].includes(account.type) && !account.inactive && account.id !== without).sort(byNumber);
  return list.length > 0 && (
    <optgroup key={name} label={name}>{list.map((account) => <option key={account.id} value={account.id}>{account.number && `${account.number} `}{accountName(account)}</option>)}</optgroup>
  );
});
/** The kinds of categories, those first that fit money coming in or going out. */
export const categoriesFor = (incoming) => (incoming ? ['Income', 'Costs', 'Assets', 'Debts and equity'] : ['Costs', 'Income', 'Assets', 'Debts and equity']);

/** All accounts with twelve months of figures: those up to the current month, or whole years before it. */
export function useAccounts(month) {
  const { path, today } = useClient();
  const [now, then] = [today, month].map((day) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)));
  return useApi(`${path}/accounts?until=${shiftMonth(today, -12 * Math.floor((now - then) / 12))}`);
}

/** An account by its number and name, with the way to its sheet. */
export function Sheeted({ account }) {
  const { at } = useClient();
  return <Link className="txn" to={at(`accounts/${account.id}`)} title="Open the account sheet">{account.number && `${account.number} `}{accountName(account)}</Link>;
}

// ---------- Transactions ----------
export const KINDS = {
  Purchase: 'Expense', Bill: 'Bill', BillPayment: 'Payment to a supplier', VendorCredit: 'Credit from a supplier', Invoice: 'Invoice', Payment: 'Payment from a customer', SalesReceipt: 'Sales receipt',
  CreditMemo: 'Credit note', RefundReceipt: 'Refund to a customer', Deposit: 'Money in', Transfer: 'Transfer', JournalEntry: 'Journal entry',
};
/** What a transaction is called: the name, or the text of the bank. */
export const titleOf = (item) => item.name || item.memo || KINDS[item.entity] || item.type;
export const txnOf = (item) => `${item.entity || item.type}/${item.id}`;

/** Opens the details of a transaction beside the page. */
export function Txn({ item, className = 'txn', children }) {
  const [, setSearch] = useSearchParams();
  if (!item.entity) return <span>{children}</span>;
  return <button className={className} type="button" onClick={() => setSearch((now) => { now.set('txn', txnOf(item)); return now; })}>{children}</button>;
}

/** Changes the category of a transaction in QuickBooks: move(item, from, to, lines), from and to being accounts. */
export function useMove() {
  const { path, tell } = useClient();
  return async (item, from, to, lines) => {
    const txn = { entity: item.entity, id: item.id };
    const done = await post(`${path}/category`, { ...txn, from, to, lines });
    tell(`${titleOf(item)} is now in ${done.name}.`, () => post(`${path}/category`, { ...txn, from: done.to, to: done.from, lines: done.lines }));
    return done;
  };
}

/** Choose a category and save it. save(account) returns a promise. */
export function CategoryForm({ accounts, label, incoming, without, suggestion, save, onCancel }) {
  const [value, setValue] = useState(suggestion?.account || '');
  const run = useAction(save, { refresh: [] });
  const isSuggested = Boolean(suggestion) && value === suggestion.account;
  return (
    <form className="category" onSubmit={(event) => { event.preventDefault(); run.run(value); }}>
      <select className="input" aria-label={label} required value={value} onChange={(event) => setValue(event.target.value)}>
        <option value="">Choose a category</option>
        <AccountOptions accounts={accounts} groups={categoriesFor(incoming)} without={without} />
      </select>
      <button className={`btn ${isSuggested ? 'btn-rose' : 'btn-ink'}`} type="submit" disabled={run.busy || !value}>{run.busy ? 'Saving…' : 'Save'}</button>
      {onCancel && <button className="btn-text btn-text-quiet" type="button" onClick={onCancel}>Cancel</button>}
      {isSuggested && <span className="row-meta">Like {plural(suggestion.count, 'similar one')} before</span>}
      {run.error && <span className="late" role="alert">{run.error}</span>}
    </form>
  );
}

// ---------- Files ----------
export const fileAt = (path, id) => `/api${path}/documents/file?id=${id}`;

/** The files of a transaction as paper clips. */
export function Clips({ files = [] }) {
  const { path } = useClient();
  return files.map((file) => (
    <a className="clip" key={file.id} href={fileAt(path, file.id)} target="_blank" rel="noreferrer" title={file.name}><Icon name="clip" /><span className="sr-only">{file.name}</span></a>
  ));
}
