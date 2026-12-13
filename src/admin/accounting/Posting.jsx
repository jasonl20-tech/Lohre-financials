// Posting the bank: one line after the other gets its contra account and, with VAT, its code. Posted is posted: it
// stands in QuickBooks at once and moves down to the posted ones, where it can still be corrected until the month is closed.
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { post, useAction, useApi } from '../../shared/api.js';
import { CURRENCIES, dayText, exact, joined, money, monthLabel, plural } from '../../shared/format.js';
import { ConfirmButton, Empty, Icon, Notice } from '../../shared/ui.jsx';
import { lastDay } from '../work.jsx';
import AccountField, { optionsOf } from './AccountField.jsx';
import Import from './Import.jsx';
import { Clips, KINDS, Reading, Screen, Search, Sheeted, Txn, accountName, byNumber, isCategory, isMoney, titleOf, txnOf, useClient } from './parts.jsx';

const PAGE = 100; // rows shown at once
const keyOf = (item) => item.line || txnOf(item);
const cents = (value) => Math.round(value * 100) / 100;
const amountIn = (text) => cents(Number(String(text).replace(/[,\s]/g, '')) || 0);

/** Where something waits to be posted: [{ account, month, count }]. */
export const waitingOf = ({ connection, waiting }) => [
  ...(connection?.work?.unsorted?.items || []).map((item) => ({ account: item.category_id, month: `${item.date?.slice(0, 7)}-01`, count: 1 })),
  ...waiting.map((item) => ({ account: item.account_id, month: item.month, count: item.count })),
];

export default function Posting() {
  const { path, month, connection, client, waiting } = useClient();
  const [search, setSearch] = useSearchParams();
  const open = waitingOf({ connection, waiting });
  const own = connection.balances?.accounts || [];
  const countIn = (account, wanted) => open.filter((entry) => entry.account === account && (!wanted || entry.month === wanted)).reduce((sum, entry) => sum + entry.count, 0);
  const [first] = useState(() => (own.find((account) => countIn(account.id, month)) || own.find((account) => countIn(account.id)) || own[0])?.id);
  const asked = search.get('account');
  const account = own.some((entry) => entry.id === asked) ? asked : first;
  const [importing, setImporting] = useState(false);
  const address = `${path}/bank?account=${account}&month=${month}`;
  const query = useApi(address, { enabled: Boolean(account) });
  const choose = (change) => setSearch((now) => { for (const [key, value] of Object.entries(change)) now.set(key, value); return now; });
  if (!account) return <Screen title="Posting"><Empty>There is no bank or card account in QuickBooks yet.</Empty></Screen>;

  const data = query.data?.account.id === account ? query.data : null;
  const closed = client.months.find((entry) => entry.month === month)?.state === 'closed';
  const elsewhere = [...new Set(open.filter((entry) => entry.account === account && entry.month !== month).map((entry) => entry.month))].sort();
  return (
    <Screen title={`Posting ${monthLabel(month)}`}>
      <div className="client-bar">
        {own.length > 4 ? (
          <select className="input input-short" aria-label="Account" value={account} onChange={(event) => choose({ account: event.target.value })}>{own.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}{countIn(entry.id) > 0 && ` (${countIn(entry.id)})`}</option>)}</select>
        ) : (
          <div className="picks" role="group" aria-label="Account">{own.map((entry) => <button key={entry.id} type="button" aria-pressed={entry.id === account} onClick={() => choose({ account: entry.id })}>{entry.name}{countIn(entry.id) > 0 && ` ${countIn(entry.id)}`}</button>)}</div>
        )}
        {data && <span className="row-meta">Balance on {dayText(lastDay(month))}: {exact(data.closing, data.currency)}</span>}
        {data && !client.archived && <button className="btn btn-line client-bar-end" type="button" onClick={() => setImporting(!importing)}><Icon name="plus" />Import bank statement</button>}
      </div>
      {importing && data && <Import key={account} account={data.account} currency={data.currency} close={() => setImporting(false)} onDone={({ first: start }) => { setImporting(false); choose({ month: start.slice(0, 7), account }); }} />}
      {!data ? <Reading query={query} /> : (
        <>
          <Open key={`open ${address}`} address={address} data={data} closed={closed} elsewhere={elsewhere.map((entry) => [entry, countIn(account, entry)])} choose={choose} />
          <Posted key={`posted ${address}`} data={data} closed={closed} />
          <Closing left={open.filter((entry) => entry.month === month).reduce((sum, entry) => sum + entry.count, 0)} />
        </>
      )}
    </Screen>
  );
}

// ---------- To post ----------
/** What can be chosen for a line, what is proposed, and on which side of the VAT it lies. */
function choicesFor(item, { account, accounts, taxes, usual, invoices, bills, currency }) {
  const total = Math.abs(item.amount);
  const usable = accounts.filter((entry) => !entry.inactive && (isCategory(entry) || (item.line && isMoney(entry) && entry.id !== account.id))).sort(byNumber);
  const [kind, name, list] = item.amount < 0 ? ['bill', 'Bill', bills] : ['invoice', 'Invoice', invoices];
  // A line of a statement can pay an invoice or a bill; a transaction that is in QuickBooks already stays what it is
  const unpaid = item.line && !(item.amount > 0 && account.type === 'Credit Card') ? list.filter((entry) => entry.amount >= total).sort((a, b) => (b.amount === total) - (a.amount === total)) : [];
  const words = (item.memo || '').toLowerCase();
  const same = unpaid.filter((entry) => entry.amount === total);
  const fits = same.find((entry) => (entry.number && words.includes(entry.number.toLowerCase())) || (entry.name && words.includes(entry.name.toLowerCase()))) || (same.length === 1 && !item.suggestion && same[0]);
  const side = (item.entity ? item.entity === 'Deposit' : item.amount > 0 && account.type !== 'Credit Card') ? 'sales' : 'purchases';
  return {
    options: optionsOf(usable, unpaid.map((entry) => ({ value: `${kind}:${entry.id}`, label: joined(`${name} ${entry.number || ''}`.trim(), entry.name), side: `${exact(entry.amount, entry.currency || currency)} open`, group: name }))),
    codes: taxes.filter((code) => code[side] !== null), proposed: fits ? `${kind}:${fits.id}` : item.suggestion?.account || '', usual,
  };
}
const isTarget = (value) => /^(invoice|bill):/.test(value);

/** Sends one line. parts: [{ account, tax, amount }]. Returns what to say and how to take it back. */
async function send(path, item, parts, { accounts, options, currency }) {
  const [only] = parts;
  const target = parts.length === 1 && isTarget(only.account) ? { kind: only.account.split(':')[0], id: only.account.split(':')[1] } : undefined;
  const done = await post(`${path}/bank`, { request: crypto.randomUUID(), ...(item.line ? { line: item.line, person: item.person } : { entity: item.entity, id: item.id }), ...(target ? { target } : { lines: parts }) });
  const name = parts.length > 1 ? `${parts.length} accounts` : target ? options.find((option) => option.value === only.account)?.label : accountName(accounts.find((account) => account.id === only.account));
  return {
    text: `Posted: ${titleOf(item)} to ${name}.${done.total !== done.expected ? ` QuickBooks made ${exact(done.total, currency)} of ${exact(done.expected, currency)}, because it rounds the VAT itself. Please correct the cent there.` : ''}`,
    undo: () => (item.line ? post(`${path}/entry/undo`, { entity: done.entity, id: done.id }) : post(`${path}/bank`, { entity: done.entity, id: done.id, lines: done.before })),
  };
}

function Open({ address, data, closed, elsewhere, choose }) {
  const { path, tell, month, questions } = useClient();
  const queries = useQueryClient();
  const [count, setCount] = useState(PAGE);
  const { open, vat, usual } = data;
  // It leaves the list at once; everything else is read again behind it
  const gone = (item) => {
    queries.setQueryData([address], (now) => now && { ...now, open: now.open.filter((entry) => keyOf(entry) !== keyOf(item)) });
    queries.invalidateQueries();
  };
  const ready = open.filter((item) => item.postable && item.suggestion && (!vat || usual[item.suggestion.account]));
  const all = useAction(async () => {
    for (const item of ready) {
      await send(path, item, [{ account: item.suggestion.account, tax: usual[item.suggestion.account], amount: Math.abs(item.amount) }], { ...data, options: [] });
      queries.setQueryData([address], (now) => now && { ...now, open: now.open.filter((entry) => keyOf(entry) !== keyOf(item)) });
    }
    tell(`${plural(ready.length, 'line')} posted.`);
  });
  return (
    <section className="posting">
      <h2 className="client-part">To post
        {ready.length > 1 && !closed ? <ConfirmButton className="btn-text" question={`Post ${ready.length} lines to the proposed accounts?`} confirm="Post all" onConfirm={() => all.run()}>{all.busy ? 'Posting…' : `Post all ${ready.length} proposals`}</ConfirmButton> : <span>{plural(open.length, 'line')}</span>}
      </h2>
      {all.error && <Notice>{all.error}</Notice>}
      {closed && open.length > 0 && <Notice>{monthLabel(month, 'name')} is closed. Open it again below to post something.</Notice>}
      {open.length ? (
        <table className="sheet sheet-post">
          <thead><tr><th scope="col">Date</th><th scope="col">Text</th><th scope="col"><span className="sr-only">Documents</span></th><th scope="col" className="num">Amount</th><th scope="col">Contra account{vat && ' and VAT'}</th><th scope="col"><span className="sr-only">Post</span></th></tr></thead>
          <tbody>
            {open.slice(0, count).map((item) => <Line key={keyOf(item)} item={item} data={data} disabled={closed || all.busy} onPosted={() => gone(item)} question={questions.find((entry) => !item.line && entry.txn === txnOf(item))} />)}
          </tbody>
        </table>
      ) : <Empty>Everything on this account is posted in {monthLabel(month, 'name')}.</Empty>}
      {open.length > count && <p className="card-actions"><button className="btn btn-line" type="button" onClick={() => setCount(count + PAGE)}>Show more</button></p>}
      {elsewhere.length > 0 && <p className="row-meta posting-more">Also to post: {elsewhere.slice(0, 6).map(([other, number]) => <button className="btn-text" type="button" key={other} onClick={() => choose({ month: other.slice(0, 7) })}>{monthLabel(other)} ({number})</button>)}</p>}
    </section>
  );
}

/** One line with its fields. start: the account it is on now, when it is corrected. */
function Line({ item, data, disabled, onPosted, question, start, onCancel }) {
  const { path, tell } = useClient();
  const row = useRef(null);
  const [typed, setTyped] = useState(null); // until something is chosen, the proposal stands there
  const { options, codes, proposed, usual } = choicesFor(item, data);
  const total = Math.abs(item.amount);
  const taxFor = (account) => (data.vat && codes.some((code) => code.id === usual[account]) ? usual[account] : '');
  const parts = typed || [start ? { key: 0, account: start, tax: '', amount: '' } : { key: 0, account: proposed, tax: taxFor(proposed), amount: '' }];
  const rest = cents(total - parts.slice(1).reduce((sum, part) => sum + amountIn(part.amount), 0)); // the first part takes what is left
  const set = (key, change) => setTyped(parts.map((part) => (part.key === key ? { ...part, ...change } : part)));
  const needsTax = (part) => data.vat && !isTarget(part.account) && isCategory(data.accounts.find((account) => account.id === part.account));
  const isReady = parts.every((part, index) => part.account && (!needsTax(part) || part.tax) && (index ? amountIn(part.amount) > 0 : rest > 0));
  const save = useAction(async () => {
    const next = row.current?.nextElementSibling?.querySelector('[role="combobox"]');
    const done = await send(path, item, parts.map((part, index) => ({ account: part.account, tax: needsTax(part) ? part.tax : undefined, amount: index ? amountIn(part.amount) : rest })), { ...data, options });
    tell(done.text, done.undo);
    next?.focus();
    onPosted();
  }, { refresh: [] });
  const drop = useAction(() => post(`${path}/bank/lines/remove`, { line: item.line }), { onDone: onPosted });
  /** Enter posts. With something missing it goes there. */
  function enter() {
    if (isReady && !save.busy && !disabled) { save.run(); return; }
    [...row.current.querySelectorAll('select, .post-amount')].find((field) => !field.value)?.focus();
  }
  const keys = (event) => { if (event.key === 'Enter') { event.preventDefault(); enter(); } };
  const isProposal = !typed && !start && Boolean(item.suggestion) && proposed === item.suggestion.account;
  const text = <><strong>{titleOf(item)}</strong>{item.memo && item.name && <span>{item.memo}</span>}</>;
  return (
    <tr ref={row}>
      <td data-label="Date">{dayText(item.date)}</td>
      <td>{item.line ? <span className="txn">{text}</span> : <Txn item={item}>{text}</Txn>}{question && <span className={question.answered ? 'late' : 'row-meta'}>{question.answered ? 'The client has answered' : 'The client was asked'}</span>}</td>
      <td className="sheet-clips">{!item.line && <Clips files={data.files[txnOf(item)]} />}</td>
      <td data-label="Amount" className="num">{exact(item.amount, data.currency)}</td>
      <td className="post-cell">
        {item.postable === false ? <span className="row-meta">On several accounts. Open it to post the rest.</span> : parts.map((part, index) => (
          <div className={`post-part${data.vat ? ' has-tax' : ''}${parts.length > 1 ? ' is-split' : ''}`} key={part.key}>
            <AccountField label={`Contra account for ${titleOf(item)}`} options={parts.length > 1 ? options.filter((option) => !isTarget(option.value) && !isMoney(data.accounts.find((account) => account.id === option.value))) : options} value={part.account} disabled={disabled || save.busy}
              onChange={(account) => set(part.key, { account, tax: taxFor(account) })} onEnter={enter} />
            {data.vat && (needsTax(part) || !part.account ? <select className="input" aria-label="VAT" disabled={disabled || save.busy} value={part.tax} onChange={(event) => set(part.key, { tax: event.target.value })} onKeyDown={keys}><option value="">VAT</option>{codes.map((code) => <option key={code.id} value={code.id}>{code.name}</option>)}</select> : <span />)}
            {parts.length > 1 && (index ? <input className="input num post-amount" aria-label="Amount" inputMode="decimal" autoComplete="off" placeholder="Amount" value={part.amount} onChange={(event) => set(part.key, { amount: event.target.value })} onKeyDown={keys} /> : <span className={`num post-rest${rest > 0 ? '' : ' late'}`}>{exact(rest, data.currency)}</span>)}
            {parts.length > 1 && (index ? <button className="entry-remove" type="button" aria-label="Remove this part" onClick={() => setTyped(parts.filter((entry) => entry.key !== part.key))}><Icon name="close" /></button> : <span />)}
          </div>
        ))}
        {isProposal && <span className="row-meta">Proposed, like {plural(item.suggestion.count, 'line')} before</span>}
        {(save.error || drop.error) && <span className="late" role="alert">{save.error || drop.error}</span>}
      </td>
      <td className="post-actions">
        {item.postable !== false && <button className="btn btn-ink" type="button" disabled={!isReady || disabled || save.busy} onClick={() => save.run()}>{save.busy ? 'Posting…' : 'Post'}</button>}
        {item.postable !== false && !isTarget(parts[0].account) && <button className="btn-text btn-text-quiet" type="button" disabled={disabled} onClick={() => setTyped([...parts, { key: parts.at(-1).key + 1, account: '', tax: '', amount: '' }])}>Split</button>}
        {item.line && <button className="btn-text btn-text-quiet" type="button" disabled={disabled || drop.busy} title="Take this line off the list without posting it" onClick={() => drop.run()}>Remove</button>}
        {onCancel && <button className="btn-text btn-text-quiet" type="button" onClick={onCancel}>Cancel</button>}
      </td>
    </tr>
  );
}

// ---------- Posted ----------
function Posted({ data, closed }) {
  const { month } = useClient();
  const queries = useQueryClient();
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [count, setCount] = useState(PAGE);
  const { posted, accounts, files, currency } = data;
  if (!posted.length) return null;
  const wanted = text.trim().toLowerCase();
  const list = posted.filter((item) => !wanted || [item.name, item.memo, item.number, item.category, ...(item.categories || []), KINDS[item.entity], Math.abs(item.amount).toFixed(2)].some((value) => value?.toLowerCase().includes(wanted)));
  return (
    <section className="posting">
      <h2 className="client-part">Posted in {monthLabel(month, 'name')}<span>{plural(posted.length, 'line')}</span></h2>
      {posted.length > 10 && <div className="client-bar"><Search value={text} onChange={setText} /></div>}
      <table className="sheet sheet-post">
        <thead><tr><th scope="col">Date</th><th scope="col">Text</th><th scope="col"><span className="sr-only">Documents</span></th><th scope="col" className="num">Amount</th><th scope="col">Contra account</th><th scope="col"><span className="sr-only">Correct</span></th></tr></thead>
        <tbody>
          {list.slice(0, count).map((item, index) => {
            const key = txnOf(item);
            const other = accounts.find((account) => account.id === item.category_id);
            const canCorrect = !closed && ['Purchase', 'Deposit'].includes(item.entity) && isCategory(other);
            if (editing === key) return <Line key={key} item={{ ...item, suggestion: null }} data={data} start={other.id} onCancel={() => setEditing(null)} onPosted={() => { setEditing(null); queries.invalidateQueries(); }} />;
            return (
              <tr key={`${key}/${index}`}>
                <td data-label="Date">{dayText(item.date)}</td>
                <td><Txn item={item}><strong>{titleOf(item)}</strong>{item.memo && item.name && <span>{item.memo}</span>}</Txn></td>
                <td className="sheet-clips"><Clips files={files[key]} /></td>
                <td data-label="Amount" className="num">{exact(item.amount, currency)}</td>
                <td data-label="Contra account">{other ? <Sheeted account={other} /> : item.categories?.length ? item.categories.map((name) => accountName({ name })).join(', ') : item.category && accountName({ name: item.category })}</td>
                <td className="post-actions">{canCorrect && <button className="btn-text btn-text-quiet" type="button" onClick={() => setEditing(key)}>Correct</button>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!list.length && <Empty>Nothing found.</Empty>}
      {list.length > count && <p className="card-actions"><button className="btn btn-line" type="button" onClick={() => setCount(count + PAGE)}>Show more</button></p>}
    </section>
  );
}

// ---------- Closing the month ----------
const sum = (...values) => values.reduce((total, value) => total + Number(value), 0);

/** Locks a month that is posted. The client then sees its revenue and expenses in the portal. */
function Closing({ left }) {
  const { path, client, figures, periods, month, currency } = useClient();
  const entry = client.months.find((item) => item.month === month);
  const name = monthLabel(month, 'name');
  const found = figures.find((item) => item.month === month);
  const now = found && { revenue: sum(found.income, found.other_income), expenses: sum(found.cogs, found.expenses, found.other_expenses) };
  // The portal shows amounts in the currency of the country, so others are left out
  const shown = now && (client.currency || CURRENCIES[client.country]) === CURRENCIES[client.country] && now.revenue >= 0 && now.expenses >= 0;
  const close = useAction(() => post(`${path}/close`, { month, summary: periods.find((item) => item.month === month)?.summary || '', ...(shown && { revenue: now.revenue.toFixed(2), expenses: now.expenses.toFixed(2) }) }));
  const open = useAction(() => post(`${path}/open`, { month }));
  if (!entry || entry.state === 'running') return null;
  const byUs = periods.some((item) => item.month === month && item.status === 'closed');
  return (
    <div className="posting-close">
      {entry.state !== 'closed' ? (
        <>
          <p>{left ? `${plural(left, 'line')} in ${name} still to post.` : `${name} is posted. Closing locks it here.`}</p>
          <ConfirmButton className="btn btn-ink" question={`${left ? `${plural(left, 'line')} ${left === 1 ? 'is' : 'are'} not posted yet. ` : ''}Close ${name}? Nothing in it can be changed here after that.${shown ? ` The client sees revenue of ${money(now.revenue, currency)} and expenses of ${money(now.expenses, currency)} in the portal.` : ''}`} confirm={`Close ${name}`} onConfirm={() => close.run()}>Close {name}</ConfirmButton>
        </>
      ) : (
        <>
          <p>{client.changed_months.includes(month) ? <span className="late">{name} is closed, but its figures were changed in QuickBooks afterwards.</span> : `${name} is closed${byUs ? '' : ' in QuickBooks'}.`}</p>
          {client.changed_months.includes(month) && shown && <button className="btn btn-ink" type="button" disabled={close.busy} onClick={() => close.run()}>Take over the new figures</button>}
          {byUs && <ConfirmButton className="btn btn-line" question={`Open ${name} again? The client sees in the portal that it is being worked on.`} confirm="Open again" onConfirm={() => open.run()}>Open {name} again</ConfirmButton>}
        </>
      )}
      {(close.error || open.error) && <Notice>{close.error || open.error}</Notice>}
    </div>
  );
}
