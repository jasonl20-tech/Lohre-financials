// The sheet of one account: its months, what stood on it before, every entry with debit, credit and the balance after
// it. The other account of an entry is changed right here.
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApi } from '../../shared/api.js';
import { dayText, exact, figure, joined, money, monthLabel, plural } from '../../shared/format.js';
import { Empty, Icon } from '../../shared/ui.jsx';
import { lastDay, shiftMonth } from '../work.jsx';
import { AccountOptions, CategoryForm, Clips, KINDS, MonthPicker, PdfButton, Reading, Screen, Search, TYPES, Txn, accountName, isCategory, isMoney, titleOf, txnOf, useAccounts, useClient, useMonth, useMove } from './parts.jsx';

export default function Sheet({ item: accountId }) {
  const { path, month, client, currency, at } = useClient();
  const navigate = useNavigate();
  const overview = useAccounts(month);
  const address = `${path}/sheet?account=${accountId}&month=${month}`;
  const query = useApi(address);
  const account = query.data?.account || overview.data?.accounts.find((entry) => entry.id === accountId);
  const closed = client.months.find((entry) => entry.month === month)?.state === 'closed';
  const sheet = query.data;
  return (
    <Screen title={account ? accountName(account) : 'Account'} heading={account ? accountName(account) : 'Account'} back={{ to: at(''), label: 'Back to the transactions' }}
      sub={account && joined(account.number, TYPES[account.type] || account.type, `${monthLabel(month)}${closed ? ', closed' : ''}`)}
      actions={overview.data && (
        <>
          <MonthPicker />
          <select className="input input-short" aria-label="Another account" value={accountId} onChange={(event) => navigate(at(`accounts/${event.target.value}`))}><AccountOptions accounts={overview.data.accounts} /></select>
          <PdfButton title={account ? accountName(account) : 'Account'} period={joined(monthLabel(month), currency)} until={lastDay(month)} report={sheet && reportOf(sheet, month)} />
        </>
      )}>
      {account && overview.data && <Months account={account} overview={overview.data} />}
      {!sheet ? <Reading query={query} /> : (
        <>
          <Entries key={address} address={address} sheet={sheet} locked={closed} />
        </>
      )}
    </Screen>
  );
}

/** The sheet as a table for the PDF. */
const reportOf = ({ items, opening, closing }, month) => ({
  columns: ['', 'Debit', 'Credit', 'Balance'],
  rows: [
    { kind: 'head', level: 0, cells: [`${dayText(month)}  Opening balance`, '', '', figure(opening)] },
    ...items.map((item) => ({ kind: 'line', level: 0, cells: [`${item.date ? dayText(item.date) : ''}  ${joined(titleOf(item), item.number, item.category && accountName({ name: item.category }))}`, item.debit ? figure(item.debit) : '', item.credit ? figure(item.credit) : '', figure(item.balance)] })),
    { kind: 'total', level: 0, cells: [`${dayText(lastDay(month))}  Closing balance`, ...['debit', 'credit'].map((side) => figure(items.reduce((sum, item) => sum + item[side], 0))), figure(closing)] },
  ],
});

// ---------- Months ----------
/** Twelve months of the account side by side; each opens its sheet. The arrows lead to the twelve before and after. */
function Months({ account, overview: { months, values } }) {
  const { month, today, currency } = useClient();
  const choose = useMonth();
  const next = shiftMonth(months.at(-1), 1);
  return (
    <nav className="months" aria-label="Months">
      <button type="button" aria-label="Earlier months" onClick={() => choose(shiftMonth(months[0], -1))}><Icon name="left" /></button>
      {months.map((entry, index) => {
        const value = values[account.id]?.[index] || 0;
        return (
          <button className="month" type="button" key={entry} aria-current={entry === month || undefined} title={`${monthLabel(entry)}: ${exact(value, currency)}`} onClick={() => choose(entry)}>
            <span>{monthLabel(entry, 'short')}{(index === 0 || entry.endsWith('-01-01')) && ` ${entry.slice(0, 4)}`}</span>
            <strong>{value ? money(value, currency, Math.abs(value) >= 10_000) : '–'}</strong>
          </button>
        );
      })}
      <button type="button" aria-label="Later months" disabled={next > today} onClick={() => choose(next)}><Icon name="right" /></button>
    </nav>
  );
}

// ---------- Entries ----------
const PAGE = 100; // rows shown at once

function Entries({ address, sheet, locked }) {
  const { month, at } = useClient();
  const queries = useQueryClient();
  const move = useMove();
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [count, setCount] = useState(PAGE);
  const { account, accounts, items, files, opening, closing } = sheet;
  const own = isCategory(account); // then this account is the category, and an entry can be moved to another one
  const atBank = isMoney(account);
  const wanted = text.trim().toLowerCase();
  const list = wanted ? items.filter((item) => [item.name, item.memo, item.number, item.category, ...(item.categories || []), KINDS[item.entity], figure(item.debit || item.credit), String(item.debit || item.credit)].some((value) => value?.toLowerCase().includes(wanted))) : items;
  const sum = (side) => list.reduce((total, item) => total + item[side], 0);

  async function change(item, to) {
    await move(item, own ? account.id : item.category_id, to);
    setEditing(null);
    // The new name stands there at once; QuickBooks is read again behind it
    if (!own) queries.setQueryData([address], (now) => now && { ...now, items: now.items.map((entry) => (txnOf(entry) === txnOf(item) && entry.category_id === item.category_id ? { ...entry, category_id: to, category: accounts.find((known) => known.id === to)?.name } : entry)) });
    queries.invalidateQueries();
  }
  if (!items.length) return <Empty>Nothing was recorded on this account in {monthLabel(month)}.</Empty>;
  return (
    <>
      <div className="client-bar"><Search value={text} onChange={setText} /><span className="row-meta">{plural(list.length, 'entry', 'entries')}</span></div>
      <table className="sheet">
        <thead>
          <tr><th scope="col">Date</th><th scope="col">Entry</th><th scope="col">Other account</th><th scope="col"><span className="sr-only">Documents</span></th><th scope="col" className="num">Debit</th><th scope="col" className="num">Credit</th><th scope="col" className="num">Balance</th>{atBank && <th scope="col" title="Reconciled in QuickBooks"><Icon name="check" /><span className="sr-only">Reconciled</span></th>}</tr>
        </thead>
        <tbody>
          {!wanted && <tr className="sheet-sum"><td>{dayText(month)}</td><td colSpan={5}>Opening balance</td><td className="num">{figure(opening)}</td>{atBank && <td />}</tr>}
          {list.slice(0, count).map((item, index) => {
            const key = `${txnOf(item)}/${index}`;
            const other = accounts.find((entry) => entry.id === item.category_id);
            const changeable = !locked && item.changeable && (own || isCategory(other));
            return (
              <tr key={key}>
                <td data-label="Date">{item.date && dayText(item.date)}</td>
                <th scope="row"><Txn item={item}><strong>{titleOf(item)}</strong><span>{joined(KINDS[item.entity] || item.type, item.number && `No. ${item.number}`, item.name && item.memo)}</span></Txn></th>
                <td data-label="Other account" className="sheet-account">
                  {editing === key ? <CategoryForm accounts={accounts} label={`Category of ${titleOf(item)}`} incoming={item.amount > 0} without={own ? account.id : item.category_id} save={(to) => change(item, to)} onCancel={() => setEditing(null)} /> : (
                    <>{item.category ? accountName({ name: item.category }) : item.categories?.length ? item.categories.map((name) => accountName({ name })).join(', ') : 'Several accounts'}{changeable && <button className="btn-text" type="button" onClick={() => setEditing(key)}>{own ? 'Move' : 'Change'}</button>}</>
                  )}
                </td>
                <td className="sheet-clips"><Clips files={files[txnOf(item)]} /></td>
                <td data-label="Debit" className="num">{item.debit ? figure(item.debit) : ''}</td>
                <td data-label="Credit" className="num">{item.credit ? figure(item.credit) : ''}</td>
                <td data-label="Balance" className="num">{figure(item.balance)}</td>
                {atBank && <td className="sheet-check">{item.reconciled && <><Icon name="check" /><span className="sr-only">Reconciled</span></>}</td>}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="sheet-sum"><td>{wanted ? '' : dayText(lastDay(month))}</td><td colSpan={3}>{wanted ? `${list.length} found` : 'Closing balance'}</td><td className="num">{figure(sum('debit'))}</td><td className="num">{figure(sum('credit'))}</td><td className="num">{wanted ? '' : figure(closing)}</td>{atBank && <td />}</tr>
        </tfoot>
      </table>
      {list.length > count && <p className="card-actions"><button className="btn btn-line" type="button" onClick={() => setCount(count + PAGE)}>Show more</button></p>}
    </>
  );
}
