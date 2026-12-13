// Posting, as in DATEV: the lines of all bank, cash and card accounts in one list, and the posting line fixed at the
// bottom of the screen. The line that is chosen above stands in it. Posted is posted: it is in QuickBooks at once, turns
// green, and can still be changed until the month is closed.
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { onSubmit, post, useAction, useApi } from '../../shared/api.js';
import { CURRENCIES, brief, dateText, dayText, exact, figure, joined, money, monthLabel, plural } from '../../shared/format.js';
import { ConfirmButton, Empty, Icon, Notice } from '../../shared/ui.jsx';
import { ToQuickBooks, inQuickBooks, lastDay } from '../work.jsx';
import AccountField, { optionsOf } from './AccountField.jsx';
import Feed, { unpostedIn } from './Feed.jsx';
import Files from './Files.jsx';
import { cents, choicesFor, isPerson, keyOf, numbered, personIn, placeOf, shownText, taxNameIn, TRANSIT } from './lines.js';
import TaxField from './TaxField.jsx';
import { KINDS, MonthPicker, Reading, Screen, Search, TYPES, accountName, isCategory, isTransit, titleOf, txnOf, useClient, useMonth } from './parts.jsx';
import AccountSheet, { ALL, AccountPicker, lineOf, sheetsOf, yearLabel, yearOf } from './Ledger.jsx';
import Primanota, { rowsOf } from './Primanota.jsx';

const PAGE = 500; // rows shown at once
const amountIn = (text) => cents(Number(String(text).replace(/[,\s]/g, '')) || 0);

/** The month of every line that waits to be posted. */
export const waitingOf = ({ connection }) => (connection?.work?.unsorted?.items || []).map((item) => `${item.date?.slice(0, 7)}-01`);

export default function Posting() {
  const { path, month, connection, client } = useClient();
  const address = `${path}/bank?month=${month}`;
  const isThere = connection.balances?.accounts?.length > 0;
  const query = useApi(address, { enabled: isThere });
  const [view, setView] = useState({ by: localStorage.getItem('posting') === 'primanota' ? 'primanota' : 'bank', only: '', span: 'month', txn: null }); // only: the account that is shown; span: 'month' or 'year'; txn: what is to be chosen first
  const closed = client.archived || client.months.find((entry) => entry.month === month)?.state === 'closed';
  if (!isThere) return <Screen title="Transactions"><Empty>There is no bank or card account in QuickBooks yet.</Empty></Screen>;
  // The list itself is newer than our copy of what waits
  const waiting = waitingOf({ connection }).filter((entry) => !query.data || entry !== month).concat((query.data?.items || []).filter((item) => item.open).map(() => month));
  return (
    <Screen title={`Transactions ${monthLabel(month)}`}>
      <h1 className="sr-only">Transactions of {client.name}, {monthLabel(month)}</h1>
      <div className="post-page">
        {query.data ? <Lines key={address} address={address} data={query.data} closed={closed} view={view} setView={setView}><MonthPicker waiting={waiting} /></Lines>
          : <><div className="client-bar"><MonthPicker waiting={waiting} /></div><Reading query={query} /></>}
      </div>
    </Screen>
  );
}

// ---------- The list ----------
/** Sends one line. parts: [{ account, tax, amount, invoice }], invoice being the numbers of one or several; number: that of the document, text: our own, both only where they were changed. Returns what to say, how to take it back, and what the line is now. */
async function send(path, item, parts, { accounts, currency }, { number, text } = {}) {
  // A payment is taken off its invoice first. The line is open again until it is posted anew.
  if (item.paid) await post(`${path}/bank`, { entity: item.entity, id: item.id, payment: item.paid.payment });
  const now = { open: false, postable: true, paid: null, twin: null, suggestion: null, tax: parts[0].tax, ...(number !== undefined && { number }), ...(text !== undefined && { memo: text || item.bank || null }) };
  const { invoice, ...first } = parts[0];
  if (isPerson(first.account)) {
    const from = !item.open && !item.paid ? item.category_id : undefined; // the account it is posted to so far
    const noted = text !== undefined && await post(`${path}/bank`, { entity: item.entity, id: item.id, text });
    const { back } = await post(`${path}/bank`, { request: crypto.randomUUID(), entity: item.entity, id: item.id, invoices: invoice.split(','), from });
    const name = personIn(first.account);
    return { text: `Posted: ${titleOf(item)} to ${name}.`, undo: async () => { await post(`${path}/bank`, { entity: item.entity, id: item.id, ...back }); if (from) await post(`${path}/bank`, { entity: item.entity, id: item.id, lines: [{ account: from, tax: item.tax, amount: Math.abs(item.amount) }] }); if (noted) await post(`${path}/bank`, { entity: item.entity, id: item.id, ...noted.before }); }, now: { ...now, postable: false, category_id: null, category: name, paid: { name, payment: back.payment } } };
  }
  const done = await post(`${path}/bank`, { entity: item.entity, id: item.id, lines: parts.map(({ account, tax, amount }) => ({ account, tax, amount })), number, text });
  const names = parts.map((part) => (part.account === TRANSIT ? 'Money in transit' : accounts.find((account) => account.id === part.account).name));
  return {
    text: `Posted: ${titleOf(item)} to ${names.length > 1 ? `${names.length} accounts` : accountName({ name: names[0] })}.${done.total !== done.expected ? ` QuickBooks made ${exact(done.total, currency)} of ${exact(done.expected, currency)}, because it rounds the VAT itself. Please correct the cent there.` : ''}`,
    undo: () => post(`${path}/bank`, { entity: done.entity, id: done.id, ...done.before }),
    now: names.length > 1 ? { ...now, postable: false, category_id: null, category: null, categories: names } : { ...now, category_id: parts[0].account, category: names[0], categories: undefined },
  };
}

/** Changes only the text of a line. */
async function rename(path, item, text) {
  const done = await post(`${path}/bank`, { entity: item.entity, id: item.id, text });
  return { text: 'Text changed.', undo: () => post(`${path}/bank`, { entity: item.entity, id: item.id, ...done.before }), now: { memo: text || item.bank || null } };
}

function Lines({ address, data, closed, view, setView, children }) {
  const { path, tell, month, questions, client, books } = useClient();
  const connection = books.data?.connection;
  const queries = useQueryClient();
  const [, setSearch] = useSearchParams();
  const choose = useMonth();
  const [text, setText] = useState('');
  const [count, setCount] = useState(PAGE);
  const [setup, setSetup] = useState(false);
  const { items, accounts, vat } = data;
  const inSheets = view.by === 'primanota' && view.only !== ALL;
  const year = yearOf(month, client.year_end);
  const isYear = inSheets && view.span === 'year';
  const ledger = useApi(`${path}/ledger?month=${year}`, { enabled: view.by === 'primanota' });
  const notes = useApi(`${path}/primanota?month=${month}`, { enabled: view.by === 'primanota' && !inSheets });
  const files = { ...ledger.data?.files, ...notes.data?.files, ...data.files };
  const canEdit = (item) => !closed && item.postable && (item.open || item.paid?.invoices || [isCategory, isTransit].some((fits) => fits(accounts.find((account) => account.id === item.category_id))));
  const isNext = (item) => item.open && canEdit(item) && !item.twin;
  const [active, setActive] = useState(() => { const first = items.find((item) => txnOf(item) === view.txn) || items.find(isNext) || items[0]; return first && keyOf(first); });
  const [clipped, setClipped] = useState(null); // the line whose documents are open

  const details = (item) => setSearch((now) => { now.set('txn', txnOf(item)); return now; });
  const turn = (item, change) => queries.setQueryData([address], (now) => now && { ...now, items: now.items.map((entry) => (keyOf(entry) === keyOf(item) ? { ...entry, ...change } : entry)) });
  const wanted = text.trim().toLowerCase();
  const fits = (...values) => !wanted || values.some((value) => value?.toLowerCase().includes(wanted));
  const isNote = view.by === 'primanota';
  const sheets = ledger.data ? sheetsOf(ledger.data, accounts, isYear ? null : month) : [];
  const sheet = inSheets ? sheets.find((entry) => entry.account.id === view.only) || (!view.only && sheets[0]) || null : null;
  const entries = (sheet?.entries || []).map((entry, index) => ({ key: `${txnOf(entry)}/${index}`, entry, item: lineOf(entry, items, accounts) }))
    .filter(({ entry, item }) => fits(entry.name, entry.memo, entry.number, item.category, ...(item.categories || []), ...entry.contra.map((id) => accounts.find((account) => account.id === id)?.name), KINDS[entry.entity], (entry.debit || entry.credit).toFixed(2)));
  const rows = isNote && !inSheets && notes.data ? rowsOf(items, notes.data.records, accounts).filter((row) => fits(row.text, row.contra, row.item.name, row.item.number, row.item.account, KINDS[row.item.entity], Math.abs(row.amount).toFixed(2))) : [];
  const own = [...Map.groupBy(items, (item) => item.account_id)].map(([id, lines]) => { const account = accounts.find((entry) => entry.id === id); return { id, name: account ? numbered(account) : lines[0].account, count: lines.length }; });
  const list = isNote ? [...new Map((inSheets ? entries : rows).map((row) => [keyOf(row.item), row.item])).values()]
    : items.filter((item) => (!view.only || item.account_id === view.only) && fits(item.name, item.memo, item.number, item.account, item.category, ...(item.categories || []), KINDS[item.entity], Math.abs(item.amount).toFixed(2)));

  const chosen = (inSheets ? list : [...items, ...list]).find((item) => keyOf(item) === active) || (inSheets ? list[0] : undefined);
  /** Shows another account, with its first entry in the posting line. */
  function open(id) {
    setView({ ...view, only: id });
    const first = sheets.find((entry) => entry.account.id === id)?.entries[0];
    if (first) setActive(keyOf(lineOf(first, items, accounts)));
  }
  const turnTo = (by) => { const to = sheets[sheets.indexOf(sheet) + by]; if (to) open(to.account.id); };
  const move = (by) => { const to = list[list.indexOf(chosen) + by]; if (to) setActive(keyOf(to)); };

  /** It turns green at once, and the next one moves into the posting line; everything else is read again behind it. */
  function posted(item, now) {
    const at = list.findIndex((entry) => keyOf(entry) === keyOf(item));
    const next = item.open && (list.slice(at + 1).find(isNext) || list.slice(0, at).find(isNext));
    turn(item, now);
    if (next) setActive(keyOf(next));
    queries.invalidateQueries();
  }
  // With VAT every line needs a look at its invoice, so nothing is posted in one go
  const ready = vat ? [] : items.filter((item) => isNext(item) && item.suggestion);
  const postAll = useAction(async () => {
    for (const item of ready) turn(item, (await send(path, item, [{ account: item.suggestion.account, amount: Math.abs(item.amount) }], data)).now);
    tell(`${plural(ready.length, 'line')} posted.`);
  });
  const canSetUp = !unpostedIn(accounts) && !client.archived;
  return (
    <section className="posting">
      <div className="client-bar">
        {children}
        <select className="input input-short" aria-label="View" value={view.by} onChange={(event) => { localStorage.setItem('posting', event.target.value); setView({ ...view, by: event.target.value, only: '', txn: null }); }}><option value="bank">Bank accounts</option><option value="primanota">Primanota</option></select>
        {isNote ? ledger.data && <AccountPicker sheets={sheets} value={inSheets ? sheet?.account.id || view.only : ALL} choose={open} /> : (
          <select className="input input-short" aria-label="Account" value={view.only} onChange={(event) => setView({ ...view, only: event.target.value })}>
            <option value="">All accounts</option>
            {own.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}, {entry.count}</option>)}
          </select>
        )}
        {inSheets && <select className="input input-short period" aria-label="Period" value={view.span} onChange={(event) => setView({ ...view, span: event.target.value })}><option value="month">{monthLabel(month, 'name')}</option><option value="year">{yearLabel(year)}</option></select>}
        <Search value={text} onChange={setText} />
        {canSetUp && !setup && <button className="btn btn-line" type="button" onClick={() => setSetup(true)}>Set up bank lines</button>}
        <span className="client-bar-end post-bar">
          <button className="btn btn-line" type="button" disabled={books.reading || connection?.status !== 'connected'} title={connection?.synced_at ? `Read from QuickBooks ${brief(connection.synced_at)}` : undefined} onClick={books.readAll}>{books.reading ? 'Syncing…' : 'Sync'}</button>
          {!isNote && ready.length > 1 && <ConfirmButton className="btn btn-line" question={`Post ${ready.length} lines to the proposed accounts?`} confirm="Post all" onConfirm={() => postAll.run()}>{postAll.busy ? 'Posting…' : `Post ${ready.length} proposals`}</ConfirmButton>}
          {!isNote && <Closing left={items.filter((item) => item.open).length} />}
        </span>
      </div>
      {postAll.error && <Notice>{postAll.error}</Notice>}
      <div className="post-list">
        {setup && <Feed accounts={accounts} vat={vat} close={() => setSetup(false)} />}
        {isNote && !(inSheets ? ledger : notes).data ? <Reading query={inSheets ? ledger : notes} />
          : sheet && (!wanted || entries.length) ? <AccountSheet key={sheet.account.id} sheet={sheet} rows={entries.slice(0, count)} isPart={Boolean(wanted)} first={isYear ? ledger.data.from : month} last={isYear ? ledger.data.to : lastDay(month)} accounts={accounts} active={chosen && keyOf(chosen)} choose={(item) => setActive(keyOf(item))} clip={setClipped} files={files} />
          : !list.length ? <Empty>{wanted ? 'Nothing found.' : `Nothing ${isNote ? 'was posted' : 'on the bank and card accounts'} in ${monthLabel(month, 'name')}.`}</Empty>
          : isNote ? <Primanota rows={rows.slice(0, count)} data={data} active={active} choose={(item) => setActive(keyOf(item))} clip={setClipped} files={files} /> : (
            <table className={`sheet sheet-post${vat ? ' has-tax' : ''}`}>
              <thead><tr>
                <th scope="col" className="col-date">Date</th><th scope="col" className="num col-amount">Amount</th><th scope="col" className="col-account">Account</th>{vat && <th scope="col" className="col-vat">VAT</th>}<th scope="col" className="col-place">Posted to</th>
                <th scope="col" className="col-clip"><span className="sr-only">Documents</span></th><th scope="col" className="col-number">Invoice no.</th><th scope="col">Text</th>
              </tr></thead>
              <tbody>
                {list.slice(0, count).map((item, index) => <Row key={keyOf(item)} item={item} data={data} isNext={index > 0 && list[index - 1].account_id !== item.account_id} isChosen={keyOf(item) === active} question={questions.find((entry) => entry.txn === txnOf(item))} choose={() => setActive(keyOf(item))} files={files[txnOf(item)]} clip={item.entity && (() => setClipped(item))} />)}
              </tbody>
            </table>
          )}
        {(inSheets ? entries : isNote ? rows : list).length > count && <p className="card-actions"><button className="btn btn-line" type="button" onClick={() => setCount(count + PAGE)}>Show more</button></p>}
      </div>
      {clipped && <Files key={keyOf(clipped)} item={clipped} price={exact(clipped.amount, data.currency)} files={files[txnOf(clipped)]} close={() => setClipped(null)} />}
      {chosen && <PostingLine key={[keyOf(chosen), chosen.open, chosen.category_id, chosen.tax, chosen.number, chosen.memo, chosen.paid?.payment].join(' ')} item={chosen} data={data} address={address} canEdit={canEdit(chosen)} closed={closed} disabled={postAll.busy} isNote={isNote} move={move} turnTo={inSheets ? turnTo : undefined} goTo={(item) => { setView({ ...view, txn: txnOf(item) }); choose(`${item.date.slice(0, 7)}-01`); }} files={files[txnOf(chosen)]}
        clip={() => setClipped(chosen)} details={() => details(chosen)} posted={(now) => posted(chosen, now)} />}
    </section>
  );
}

/** A line of the list. isNext: the lines of the next account begin with it, after some space. */
function Row({ item, data, isChosen, isNext, question, choose, files = [], clip }) {
  const { accounts, currency, vat } = data;
  const row = useRef(null);
  useEffect(() => { if (isChosen) row.current.scrollIntoView({ block: 'nearest' }); }, [isChosen]);
  const own = accounts.find((account) => account.id === item.account_id);
  const proposal = item.open && !item.twin && item.postable ? choicesFor(item, data) : null;
  return (
    <>
    {isNext && <tr className="post-gap" aria-hidden="true"><td colSpan={vat ? 8 : 7} /></tr>}
    <tr ref={row} className={[isChosen ? 'is-chosen' : !item.open && 'is-posted', isNext && 'is-first'].filter(Boolean).join(' ') || undefined} onClick={choose}>
      <td>{dayText(item.date)}</td>
      <td className="num">{exact(item.amount, currency)}</td>
      <td>{own && numbered(own)}</td>
      {vat && <td>{!item.open && taxNameIn(data, item.tax)}</td>}
      <td>
        {!item.open ? placeOf(item, accounts) : item.twin ? <span className="late">Double of {placeOf(item.twin, accounts)}, {dayText(item.twin.date)}</span> : !item.postable ? <span className="late">Partly posted</span>
          : proposal.parts[0].account && <span className="row-meta">{proposal.options.find((option) => option.value === proposal.parts[0].account)?.label}?</span>}
      </td>
      <td className="sheet-clips">{clip && <button type="button" className={files.length ? 'has-files' : undefined} title={files.length ? files.map((file) => file.name).join(', ') : 'Attach a document'} onClick={(event) => { event.stopPropagation(); choose(); clip(); }}><Icon name="clip" /><span className="sr-only">{files.length ? plural(files.length, 'document') : 'Attach a document'}</span></button>}</td>
      <td title={item.paid?.number || undefined}>{item.paid?.number || item.number}</td>
      <td title={shownText(item)}><button type="button" aria-pressed={isChosen} onClick={choose}>{shownText(item)}</button>{!item.open && <span className="sr-only"> (posted)</span>}{question && <span className={question.answered ? 'late' : 'row-meta'}> {question.answered ? 'The client has answered' : 'The client was asked'}</span>}</td>
    </tr>
    </>
  );
}

// ---------- The posting line ----------
// What can be given another text: the same as NOTED in functions/_app/bank.js
const NOTED = ['Purchase', 'Deposit', 'Payment', 'BillPayment', 'Transfer', 'SalesReceipt', 'RefundReceipt', 'JournalEntry'];
/** The chosen line with its fields, fixed at the bottom. Enter posts, the arrow keys go to the line above or below. */
function PostingLine({ item, data, address, canEdit, closed, disabled, isNote, move, turnTo, goTo, files = [], clip, details, posted }) {
  const { path, tell, connection, month } = useClient();
  const queries = useQueryClient();
  const { accounts, currency, vat } = data;
  const isElsewhere = item.date?.slice(0, 7) !== month.slice(0, 7); // in the sheet of a whole year
  const line = useRef(null);
  const [typed, setTyped] = useState(null); // until something is chosen, the proposal or the account it is on stands there
  const [number, setNumber] = useState(null);
  const [words, setWords] = useState(null);
  const [making, setMaking] = useState(null); // a new account for one of the parts: { key, name }
  const { options, codes, side, unpaidOf, invoiceFor, parts: before } = choicesFor(item, data);
  const parts = typed || before;
  const rest = cents(Math.abs(item.amount) - parts.slice(1).reduce((sum, part) => sum + amountIn(part.amount), 0)); // the first part takes what is left
  const set = (key, change) => setTyped(parts.map((part) => (part.key === key ? { ...part, ...change } : part)));
  const needsTax = (part) => vat && !isPerson(part.account) && isCategory(accounts.find((account) => account.id === part.account));
  const isComplete = parts.every((part, index) => part.account && (!needsTax(part) || part.tax) && (!isPerson(part.account) || part.invoice) && (index ? amountIn(part.amount) > 0 : rest > 0));
  const isSplit = parts.length > 1;
  const newNumber = number !== null && number.trim() !== (item.number || '') ? number.trim() : undefined;
  const newText = words !== null && words.trim() !== shownText(item) ? words.trim() : undefined;
  const canRename = !closed && !isElsewhere && NOTED.includes(item.entity);
  const isPlaced = !canEdit || (!item.open && newNumber === undefined && parts.every((part) => ['account', 'tax', 'invoice'].every((key) => part[key] === before[0][key]))); // nothing but the text is new
  const isSame = isPlaced && newText === undefined;
  const save = useAction(async () => {
    const done = isPlaced ? await rename(path, item, newText)
      : await send(path, item, parts.map((part, index) => ({ account: part.account, tax: needsTax(part) ? part.tax : undefined, amount: index ? amountIn(part.amount) : rest, invoice: part.invoice })), data, { number: newNumber, text: newText });
    tell(done.text, done.undo);
    posted(done.now);
  }, { refresh: [] });
  const off = disabled || save.busy;
  useEffect(() => { (line.current.querySelector('[role="combobox"]') || line.current).focus({ preventScroll: true }); }, []);
  /** Enter posts. With something missing it goes there. */
  function enter() {
    if (isSame) { move(1); return; }
    if ((isPlaced || isComplete) && !off) { save.run(); return; }
    [...line.current.querySelectorAll('[role="combobox"], .post-invoice, .post-amount')].find((field) => !field.value)?.focus();
  }
  const keys = (event) => { if (event.key === 'Enter') { event.preventDefault(); enter(); } };
  const own = accounts.find((account) => account.id === item.account_id);
  return (
    <div className={`post-line${vat ? ' has-tax' : ''}${isNote ? ' as-primanota' : ''}`} ref={line} role="group" aria-label="Posting line" tabIndex={-1}
      onKeyDown={(event) => { if (event.target === line.current && ['ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); move(event.key === 'ArrowDown' ? 1 : -1); } else if (event.target === line.current && turnTo && ['ArrowLeft', 'ArrowRight'].includes(event.key)) { event.preventDefault(); turnTo(event.key === 'ArrowRight' ? 1 : -1); } }}>
      {(item.twin || save.error || !canEdit) && (
        <p className={save.error || item.twin ? 'late' : 'row-meta'} role={save.error ? 'alert' : undefined}>
          {save.error || (item.twin ? <>This payment was also entered by hand: {joined(placeOf(item.twin, accounts), item.twin.name, item.twin.number && `No. ${item.twin.number}`, dayText(item.twin.date))}. Do not post it again, match it in QuickBooks. <ToQuickBooks connection={connection} path="banking">Open QuickBooks</ToQuickBooks></>
            : isElsewhere ? <>Posted in {monthLabel(item.date, 'name')}. <button className="btn-text" type="button" onClick={() => goTo(item)}>Go to {monthLabel(item.date, 'name')} to change it</button></>
            : closed ? 'The month is closed. Open it again to change something.' : item.open ? 'It lies on several accounts. Post the rest under Details.' : `${KINDS[item.entity] || item.type}, entered in QuickBooks. Here only its text can be changed, the rest there.`)}
        </p>
      )}
      {making && <NewAccount name={making.name} incoming={item.entity === 'Deposit'} close={() => setMaking(null)} made={(account) => { queries.setQueryData([address], (now) => now && { ...now, accounts: [...now.accounts.filter((entry) => entry.id !== account.id), account] }); set(making.key, { account: account.id }); setMaking(null); }} />}
      <div className="post-fields post-names" aria-hidden="true"><span className="on-date">Date</span><span className="on-amount">Amount</span><span className="on-account">Account</span>{vat && <span className="on-vat">VAT</span>}<span className="on-place">{isNote ? 'Contra account' : 'Post to'}</span><span className="on-file">Document</span><span className="on-number">Invoice no.</span><span className="on-text">Text</span></div>
      {parts.map((part, index) => (
        <div className="post-fields" key={part.key}>
          {!index && <span className="on-date">{dayText(item.date)}</span>}
          {index ? <input className="input num post-amount on-amount" aria-label="Amount" inputMode="decimal" autoComplete="off" value={part.amount} onChange={(event) => set(part.key, { amount: event.target.value })} onKeyDown={keys} /> : <strong className={`on-amount${rest > 0 ? '' : ' late'}`}>{isNote ? `${figure(isSplit ? rest : Math.abs(item.amount))} ${item.amount > 0 ? 'D' : 'C'}` : exact(isSplit ? rest * Math.sign(item.amount) : item.amount, currency)}</strong>}
          {!index && <span className="on-account" title={own && numbered(own)}>{own && numbered(own)}</span>}
          {vat && (
            <div className="on-vat">
              {canEdit && (needsTax(part) || !part.account) ? <TaxField codes={codes} side={side} value={part.tax} amount={index ? amountIn(part.amount) : rest} disabled={off} onChange={(tax) => set(part.key, { tax })} onEnter={enter} onMove={move} onTurn={turnTo} />
                : !canEdit && item.tax && <span>{taxNameIn(data, item.tax)}</span>}
            </div>
          )}
          <div className="on-place">{canEdit ? <AccountField label={`Account for ${titleOf(item)}`} options={isSplit ? options.filter((option) => !isPerson(option.value) && (!vat || option.value !== TRANSIT)) : options} value={part.account} incoming={item.entity === 'Deposit'} disabled={off} onChange={(account) => set(part.key, { account, invoice: invoiceFor(account) })} onNew={(name) => setMaking({ key: part.key, name })} onEnter={enter} onMove={move} onTurn={turnTo} /> : <span title={placeOf(item, accounts)}>{placeOf(item, accounts)}</span>}</div>
          {!index && (
            <>
              <button className={`on-file post-file${files.length ? ' has-files' : ''}`} type="button" disabled={!item.entity} title={files.length ? files.map((file) => file.name).join(', ') : 'Attach a document'} onClick={clip}><Icon name="clip" />{files.length || 'Add'}</button>
              {canEdit && isPerson(part.account) ? <select className="input post-invoice on-number" aria-label="Open invoice" title={unpaidOf(part.account).find((entry) => entry.value === part.invoice)?.label} disabled={off} value={part.invoice} onChange={(event) => set(part.key, { invoice: event.target.value })} onKeyDown={keys}><option value="" />{unpaidOf(part.account).map((entry) => <option key={entry.value} value={entry.value}>{entry.label}</option>)}</select>
                : canEdit && item.entity === 'Purchase' ? <input className="input on-number" aria-label="Invoice number" maxLength={21} disabled={off} value={number ?? (item.number || '')} onChange={(event) => setNumber(event.target.value)} onKeyDown={keys} /> : <span className="on-number">{item.paid?.number || item.number}</span>}
              {canRename ? <input className="input on-text" aria-label="Text" maxLength={1000} autoComplete="off" disabled={off} title={item.bank ? `Text of the bank: ${item.bank}` : undefined} value={words ?? shownText(item)} onChange={(event) => setWords(event.target.value)} onKeyDown={keys} /> : <span className="on-text" title={shownText(item)}>{shownText(item)}</span>}
            </>
          )}
          {index ? <button className="entry-remove on-act" type="button" aria-label="Remove this part" onClick={() => setTyped(parts.filter((entry) => entry.key !== part.key))}><Icon name="close" /></button> : (
            <div className="post-actions on-act">
              {canEdit && item.open && !isPerson(parts[0].account) && !(vat && parts[0].account === TRANSIT) && <button className="btn-text btn-text-quiet" type="button" disabled={off} onClick={() => setTyped([...parts, { key: parts.at(-1).key + 1, account: '', tax: '', amount: '' }])}>Split</button>}
              {item.entity && <button className="btn-text btn-text-quiet" type="button" onClick={details}>Details</button>}
              {(canEdit || canRename) && <button className="btn btn-ink" type="button" disabled={isSame || !(isPlaced || isComplete) || off} onClick={() => save.run()}>{save.busy ? 'Saving…' : item.open && canEdit ? 'Post' : 'Save'}</button>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// What can be added while posting. Bank and card accounts come with the connection of a bank in QuickBooks.
const NEW_TYPES = ['Expense', 'Cost of Goods Sold', 'Other Expense', 'Income', 'Other Income', 'Other Current Asset', 'Other Current Liability', 'Long Term Liability', 'Equity'];
// QuickBooks wants to know of a fixed asset what it is
const NEW_ASSETS = {
  Vehicles: 'Vehicles', MachineryAndEquipment: 'Machinery and equipment', FurnitureAndFixtures: 'Furniture', FixedAssetComputers: 'Computers', Buildings: 'Buildings', LeaseholdImprovements: 'Improvements to rented rooms',
  Land: 'Land', IntangibleAssets: 'Rights and licences',
};

/** Adds an account to the chart of accounts in QuickBooks, to be posted to at once. */
function NewAccount({ name, incoming, made, close }) {
  const { path } = useClient();
  const [request] = useState(() => crypto.randomUUID());
  const add = useAction((fields) => post(`${path}/account`, { request, ...fields }), { onDone: made, refresh: [] }); // made() puts it into the list at once
  return (
    <form className="post-new" onSubmit={onSubmit(add.run)}>
      <input className="input" name="name" aria-label="Name of the account" placeholder="Name" required maxLength={100} defaultValue={name} autoFocus={!name} />
      <input className="input" name="number" aria-label="Number, if you use numbers" placeholder="Number" maxLength={7} />
      <select className="input" name="type" aria-label="Kind of account" defaultValue={incoming ? 'Income' : 'Expense'}>{NEW_TYPES.map((type) => <option key={type} value={type}>{TYPES[type]}</option>)}<optgroup label="Fixed assets">{Object.entries(NEW_ASSETS).map(([type, label]) => <option key={type} value={`Fixed Asset/${type}`}>{label}</option>)}<option value="Fixed Asset">Other fixed asset</option></optgroup></select>
      <button className="btn btn-ink" type="submit" disabled={add.busy}>{add.busy ? 'Adding…' : 'Add'}</button>
      <button className="btn-text btn-text-quiet" type="button" onClick={close}>Cancel</button>
      {add.error && <span className="late" role="alert">{add.error}</span>}
    </form>
  );
}

// ---------- Closing the month ----------
const sum = (...values) => values.reduce((total, value) => total + Number(value), 0);

/** Locks a month that is posted. The client then sees its revenue and expenses in the portal. */
function Closing({ left }) {
  const { path, client, connection, figures, periods, month, currency } = useClient();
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
  // Closing here does not lock QuickBooks, and it takes its closing date from nobody but an administrator there
  const isLocked = (client.closed_through || '') >= lastDay(month);
  const toLock = !isLocked && inQuickBooks(connection, 'homepage');
  const alsoOpen = client.months.some((item) => item.month < month && item.state !== 'closed');
  return (
    <>
      {client.changed_months.includes(month) && entry.state === 'closed' && <span className="late">The figures of {name} were changed in QuickBooks after it was closed.</span>}
      {close.error || open.error ? <span className="late" role="alert">{close.error || open.error}</span> : null}
      {entry.state !== 'closed' ? (
        <ConfirmButton className="btn btn-line" question={`${left ? `${plural(left, 'line')} ${left === 1 ? 'is' : 'are'} not posted yet. ` : ''}Close ${name}? Nothing in it can be changed here after that.${shown ? ` The client sees revenue of ${money(now.revenue, currency)} and expenses of ${money(now.expenses, currency)} in the portal.` : ''}`} confirm={`Close ${name}`} onConfirm={() => close.run()}>Close {name}</ConfirmButton>
      ) : (
        <>
          {client.changed_months.includes(month) && shown && <button className="btn btn-line" type="button" disabled={close.busy} onClick={() => close.run()}>Take over the new figures</button>}
          {byUs && toLock && <ConfirmButton className="btn btn-line" question={`${name} is closed here, but QuickBooks still lets it be changed.${client.country === 'uk' ? ' If a VAT return for it is still to be submitted, do that first, because locked books can block it.' : ''} Lock it there: the gear, Account and settings, Advanced, Accounting, Close the books. Enter ${dateText(lastDay(month))} and choose the option with the password. Then press Sync here.${alsoOpen ? ' Every month before it is locked too, and some of them are still open here.' : ''}`} confirm="Open QuickBooks" onConfirm={() => window.open(toLock, '_blank', 'noopener')}>Lock {name} in QuickBooks</ConfirmButton>}
          {byUs ? <ConfirmButton className="btn btn-line" question={`Open ${name} again? The client sees in the portal that it is being worked on.`} confirm="Open again" onConfirm={() => open.run()}>Open {name} again</ConfirmButton> : <span className="row-meta">{name} is closed in QuickBooks.</span>}
        </>
      )}
    </>
  );
}
