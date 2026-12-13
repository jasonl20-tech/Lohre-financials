// The sheet of one account: its months, what stood on it before, every entry with debit, credit and the balance after
// it. The category of an entry is changed right here. Bank and card accounts are compared with the bank's statement.
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { onSubmit, post, useAction, useApi } from '../../shared/api.js';
import { dateText, dayText, exact, figure, joined, money, monthLabel } from '../../shared/format.js';
import { Empty, Icon, Notice } from '../../shared/ui.jsx';
import { ToQuickBooks, lastDay, shiftMonth } from '../work.jsx';
import { AccountOptions, CategoryForm, Clips, KINDS, Reading, Screen, TYPES, Txn, accountName, fileAt, isCategory, isMoney, titleOf, txnOf, useAccounts, useClient, useMonth, useMove } from './parts.jsx';

export default function Sheet({ accountId }) {
  const { path, month, client, connection, currency, at } = useClient();
  const navigate = useNavigate();
  const overview = useAccounts(month);
  const address = `${path}/sheet?account=${accountId}&month=${month}`;
  const query = useApi(address);
  const account = query.data?.account || overview.data?.accounts.find((entry) => entry.id === accountId);
  const closed = client.months.find((entry) => entry.month === month)?.state === 'closed';
  const sheet = query.data;
  const sum = (side) => sheet.items.reduce((total, item) => total + item[side], 0);
  return (
    <Screen title={account ? accountName(account) : 'Account'} back={{ to: at('accounts'), label: 'All accounts' }}
      sub={account && joined(account.number, TYPES[account.type] || account.type, `${monthLabel(month)}${closed ? ', closed' : ''}`)}
      actions={overview.data && (
        <select className="input input-short" aria-label="Another account" value={accountId} onChange={(event) => navigate(at(`accounts/${event.target.value}`))}><AccountOptions accounts={overview.data.accounts} /></select>
      )}>
      {account && overview.data && <Months account={account} overview={overview.data} />}
      {!sheet ? <Reading query={query} /> : (
        <>
          <dl className="tiles tiles-4 totals">
            <div className="tile"><dt className="tile-name">Opening, {dayText(sheet.month)}</dt><dd className="tile-number">{exact(sheet.opening, currency)}</dd></div>
            <div className="tile"><dt className="tile-name">Debit</dt><dd className="tile-number">{exact(sum('debit'), currency)}</dd></div>
            <div className="tile"><dt className="tile-name">Credit</dt><dd className="tile-number">{exact(sum('credit'), currency)}</dd></div>
            <div className="tile"><dt className="tile-name">Closing, {dayText(lastDay(month))}</dt><dd className="tile-number">{exact(sheet.closing, currency)}</dd></div>
          </dl>
          {isMoney(account) && <Statement key={`${accountId}/${month}`} sheet={sheet} connection={connection} />}
          <Entries key={address} address={address} sheet={sheet} locked={closed} />
        </>
      )}
    </Screen>
  );
}

// ---------- Months ----------
/** Twelve months of the account side by side; each opens its sheet. The arrows lead to the twelve before and after. */
function Months({ account, overview: { months, values, statements } }) {
  const { month, today, currency } = useClient();
  const choose = useMonth();
  const next = shiftMonth(months.at(-1), 1);
  const agrees = (wanted, value) => { const found = statements.find((entry) => entry.account_id === account.id && entry.month === wanted); return found && Number(found.balance) === value; };
  return (
    <nav className="months" aria-label="Months">
      <button type="button" aria-label="Earlier months" onClick={() => choose(shiftMonth(months[0], -1))}><Icon name="left" /></button>
      {months.map((entry, index) => {
        const value = values[account.id]?.[index] || 0;
        return (
          <button className="month" type="button" key={entry} aria-current={entry === month || undefined} title={`${monthLabel(entry)}: ${exact(value, currency)}`} onClick={() => choose(entry)}>
            <span>{monthLabel(entry, 'short')}{(index === 0 || entry.endsWith('-01-01')) && ` ${entry.slice(0, 4)}`}{agrees(entry, value) && <Icon name="check" />}</span>
            <strong>{value ? money(value, currency, Math.abs(value) >= 10_000) : '–'}</strong>
          </button>
        );
      })}
      <button type="button" aria-label="Later months" disabled={next > today} onClick={() => choose(next)}><Icon name="right" /></button>
    </nav>
  );
}

// ---------- The bank's statement ----------
function Statement({ sheet, connection }) {
  const { path, month, currency } = useClient();
  const { account, statement, statements, closing, items } = sheet;
  const save = useAction((fields) => post(`${path}/statement`, { ...fields, account: account.id, month }));
  const apart = statement && Math.round((Number(statement.balance) - closing) * 100) / 100;
  const left = items.filter((item) => !item.reconciled).length;
  return (
    <form className="compare" onSubmit={onSubmit(save.run)}>
      <label htmlFor="balance">Balance on the bank’s statement, {dayText(lastDay(month))}</label>
      <input className="input" id="balance" name="balance" inputMode="decimal" autoComplete="off" placeholder={figure(0)} defaultValue={statement ? figure(statement.balance) : ''} />
      <button className="btn btn-line" type="submit" disabled={save.busy}>Compare</button>
      <p>
        {save.error ? <span className="late">{save.error}</span> : statement && (apart ? <strong className="late">{exact(Math.abs(apart), currency)} {apart > 0 ? 'more' : 'less'} at the bank</strong> : <strong className="state state-done"><Icon name="check" />Agrees</strong>)}
        {statements.map((file) => <a key={file.id} href={fileAt(path, file.id)} target="_blank" rel="noreferrer">{file.name}</a>)}
      </p>
      <p className="compare-side">{items.length > 0 && (left ? `${items.length - left} of ${items.length} reconciled` : 'All reconciled')}<ToQuickBooks connection={connection} path="reconcile">Reconcile in QuickBooks</ToQuickBooks></p>
    </form>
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
      <div className="find">
        <input className="input" type="search" placeholder="Find by name, text, number or amount" aria-label="Find an entry" value={text} onChange={(event) => setText(event.target.value)} />
        <button className="btn-text btn-text-quiet" type="button" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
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
