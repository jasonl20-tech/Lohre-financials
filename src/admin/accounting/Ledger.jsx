// The account sheets of the primanota, as with "FIBU-Konto" in DATEV: one account at a time, with the arrows to the one
// before and after it, every entry on it with debit and credit, and the balance after it. For a month or the whole
// financial year, which is read once, so going from account to account and from month to month takes no time.
import { useEffect, useRef } from 'react';
import { dayText, figure, monthLabel, plural } from '../../shared/format.js';
import { Icon } from '../../shared/ui.jsx';
import { lastDay, shiftMonth } from '../work.jsx';
import { cents, keyOf, numbered, shownText } from './lines.js';
import { GROUPS, accountName, byNumber, kindOf, txnOf } from './parts.jsx';

// First the accounts that are posted to, then those that the other side stands on
const ORDER = ['Income', 'Costs', 'Assets', 'Debts and equity', 'Bank and cards', 'Customers and suppliers'];
export const ALL = 'all'; // every posting record of the month in one list instead of one account

/** The financial year of a month: its first month. year_end: the number of its last month. */
export function yearOf(month, yearEnd) {
  const start = ((yearEnd || 12) % 12) + 1;
  return `${Number(month.slice(0, 4)) - (Number(month.slice(5, 7)) < start ? 1 : 0)}-${String(start).padStart(2, '0')}-01`;
}
export const yearLabel = (first) => (first.endsWith('-01-01') ? `Year ${first.slice(0, 4)}` : `${monthLabel(first, 'short')} ${first.slice(0, 4)} to ${monthLabel(shiftMonth(first, 11), 'short')} ${shiftMonth(first, 11).slice(0, 4)}`);

/** A balance with its side: "232.85 D". */
export const sided = (value) => `${figure(Math.abs(value))}${value ? (value > 0 ? ' D' : ' C') : ''}`;

/**
 * Every account with something on it: [{ account, group, opening, entries, debit, credit, balance }], debits positive.
 * ledger: that of the financial year; month: only this month of it, with what stood on the account before.
 */
export function sheetsOf({ items, opening }, accounts, month) {
  const byAccount = Map.groupBy(items, (item) => item.account_id);
  return ORDER.flatMap((group) => accounts.filter((account) => GROUPS[group].includes(account.type)).sort(byNumber).map((account) => {
    const all = byAccount.get(account.id) || [];
    const sum = (list, side) => cents(list.reduce((total, item) => total + item[side], 0));
    const before = month ? all.filter((item) => item.date < month) : [];
    const start = cents((opening[account.id] || 0) + sum(before, 'debit') - sum(before, 'credit'));
    let balance = start;
    const entries = all.filter((item) => !month || (item.date >= month && item.date <= lastDay(month))).map((item) => { balance = cents(balance + item.debit - item.credit); return { ...item, balance }; });
    return { account, group, opening: start, entries, debit: sum(entries, 'debit'), credit: sum(entries, 'credit'), balance };
  })).filter((sheet) => sheet.entries.length || sheet.opening);
}

/** An entry of a sheet as a line for the posting line: that of the bank if it is one, so it can be changed there. */
export function lineOf(entry, items, accounts) {
  const line = items.find((item) => txnOf(item) === txnOf(entry));
  if (line) return line;
  const others = entry.contra.map((id) => accounts.find((account) => account.id === id)).filter(Boolean);
  return { ...entry, amount: cents(entry.debit - entry.credit), open: false, postable: false, tax: null, category_id: others.length === 1 ? others[0].id : null, category: others.length === 1 ? others[0].name : null, ...(others.length > 1 && { categories: others.map((account) => account.name) }) };
}

/** Chooses the account, with the arrows through all that have something on them. */
export function AccountPicker({ sheets, value, choose }) {
  const at = sheets.findIndex((sheet) => sheet.account.id === value);
  const arrow = (by, icon, label) => { const to = at < 0 ? sheets[0] : sheets[at + by]; return <button type="button" aria-label={label} title={to && numbered(to.account)} disabled={!to} onClick={() => choose(to.account.id)}><Icon name={icon} /></button>; };
  return (
    <div className="picker account-picker">
      {arrow(-1, 'left', 'Account before')}
      <select aria-label="Account" value={value} onChange={(event) => choose(event.target.value)}>
        <option value={ALL}>All postings of the month</option>
        {ORDER.map((group) => [group, sheets.filter((sheet) => sheet.group === group)]).filter(([, list]) => list.length).map(([group, list]) => (
          <optgroup key={group} label={group}>{list.map(({ account, balance }) => <option key={account.id} value={account.id}>{numbered(account)}, {sided(balance)}</option>)}</optgroup>
        ))}
      </select>
      {arrow(1, 'right', 'Account after')}
    </div>
  );
}

function Entry({ entry, text, accounts, isChosen, choose, clip, files = [] }) {
  const line = useRef(null);
  useEffect(() => { if (isChosen) line.current.scrollIntoView({ block: 'nearest' }); }, [isChosen]);
  const contra = entry.contra.map((id) => accounts.find((account) => account.id === id)).filter(Boolean).map(numbered).join(', ');
  return (
    <tr ref={line} className={isChosen ? 'is-chosen' : undefined} onClick={choose}>
      <td className="sheet-clips">{entry.entity && <button type="button" className={files.length ? 'has-files' : undefined} title={files.length ? files.map((file) => file.name).join(', ') : 'Attach a document'} onClick={(event) => { event.stopPropagation(); choose(); clip(); }}><Icon name="clip" /><span className="sr-only">{files.length ? plural(files.length, 'document') : 'Attach a document'}</span></button>}</td>
      <td>{dayText(entry.date)}</td>
      <td title={contra}>{contra}</td>
      <td>{entry.number}</td>
      <td title={text}><button type="button" aria-pressed={isChosen} onClick={choose}>{text}</button></td>
      <td className="num">{entry.debit ? figure(entry.debit) : ''}</td>
      <td className="num">{entry.credit ? figure(entry.credit) : ''}</td>
      <td className="num">{sided(entry.balance)}</td>
    </tr>
  );
}

/** One account. rows: the entries that are shown, [{ key, item, entry }]; isPart: only those that were searched for. */
export default function AccountSheet({ sheet, rows, isPart, first, last, accounts, active, choose, clip, files }) {
  const sum = (side) => cents(rows.reduce((total, { entry }) => total + entry[side], 0));
  const balance = isPart ? cents(sum('debit') - sum('credit')) : sheet.balance;
  return (
    <>
      <p className="account-head"><strong>{accountName(sheet.account)}</strong><span>{kindOf(sheet.account)}</span><strong>{isPart ? 'Found' : 'Balance'} {sided(balance)}</strong></p>
      <table className="sheet sheet-post sheet-account-post">
        <thead><tr>
          <th scope="col" className="note-clip"><span className="sr-only">Documents</span></th><th scope="col" className="note-date">Date</th><th scope="col" className="note-contra">Contra account</th><th scope="col" className="note-number">Invoice no.</th><th scope="col">Text</th>
          <th scope="col" className="num note-sum">Debit</th><th scope="col" className="num note-sum">Credit</th><th scope="col" className="num note-sum">Balance</th>
        </tr></thead>
        <tbody>
          {!isPart && <tr className="note-total"><td /><td>{dayText(first)}</td><td colSpan={5}>Opening balance</td><td className="num">{sided(sheet.opening)}</td></tr>}
          {rows.map(({ key, item, entry }) => <Entry key={key} entry={entry} text={shownText(entry)} accounts={accounts} isChosen={keyOf(item) === active} choose={() => choose(item)} clip={() => clip(item)} files={files[txnOf(entry)]} />)}
        </tbody>
        <tfoot><tr className="note-total"><td /><td>{isPart ? '' : dayText(last)}</td><td colSpan={3}>{isPart ? plural(rows.length, 'entry', 'entries') : 'Closing balance'}</td><td className="num">{figure(sum('debit'))}</td><td className="num">{figure(sum('credit'))}</td><td className="num">{sided(balance)}</td></tr></tfoot>
      </table>
    </>
  );
}
