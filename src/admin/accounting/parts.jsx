// What the accounting pages share: the client whose books are open, the kinds of accounts, choosing a category, and
// the links to a transaction and to its files.
import { createContext, use, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { post, useAction, useApi } from '../../shared/api.js';
import { monthLabel, plural } from '../../shared/format.js';
import { Icon, Notice, Page } from '../../shared/ui.jsx';
import { STATES, lastMonths, shiftMonth } from '../work.jsx';

/**
 * The books that are open: { id, path, client, connection, questions, periods, figures, month, today, currency, at, tell }.
 *   path: address of the accounting API of this client; at(page, query): address of a page here, in the same month
 *   tell(text, undo): says at the bottom of the screen what was done, and how to take it back
 */
export const Books = createContext(null);
export const useClient = () => use(Books);

export const Reading = ({ query }) => (query.error ? <Notice>{query.error.message}</Notice> : <p className="sub">Reading from QuickBooks…</p>);

// ---------- Pages ----------
/** A page of the accounting. picker: the month can be changed, 'kept' only among those we keep. entry: with the button for a new entry. */
export function Screen({ title, picker, actions, entry = true, ...page }) {
  const { client, at } = useClient();
  return (
    <Page title={`${title}, ${client.name}`} heading={title} {...page}
      actions={<>{actions}{picker && <MonthPicker kept={picker === 'kept'} />}{entry && !client.archived && <Link className="btn btn-rose" to={at('new')}><Icon name="plus" />New entry</Link>}</>} />
  );
}

/** Changes the month in the address, and with it the whole page. */
export function useMonth() {
  const [, setSearch] = useSearchParams();
  return (month) => setSearch((now) => { now.set('month', month.slice(0, 7)); return now; });
}

function MonthPicker({ kept }) {
  const { client, month, today } = useClient();
  const choose = useMonth();
  const months = kept ? client.months.map((entry) => entry.month) : [...new Set([...lastMonths(today, 36), month])].sort().reverse();
  const stateOf = (value) => client.months.find((entry) => entry.month === value)?.state;
  const at = months.indexOf(month);
  const arrow = (by, icon, label) => <button type="button" aria-label={label} disabled={!months[at + by]} onClick={() => choose(months[at + by])}><Icon name={icon} /></button>;
  return (
    <div className="picker">
      {arrow(1, 'left', 'Month before')}
      <select aria-label="Month" value={month} onChange={(event) => choose(event.target.value)}>
        {months.map((value) => <option key={value} value={value}>{monthLabel(value)}{stateOf(value) && `, ${STATES[stateOf(value)]}`}</option>)}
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
export const groupOf = (account) => Object.keys(GROUPS).find((name) => GROUPS[name].includes(account.type));
/** Whether a transaction can be given this account as its category. QuickBooks keeps the other accounts by itself. */
export const isCategory = (account) => Boolean(account) && !['Bank and cards', 'Customers and suppliers'].includes(groupOf(account));
export const isMoney = (account) => groupOf(account) === 'Bank and cards';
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
