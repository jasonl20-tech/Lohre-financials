// Invoices and bills: the documents the client sent and what is to be done with each of them, and what is not paid yet.
// The files themselves are kept in QuickBooks, attached to their transaction.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { onSubmit, post, useAction, useApi } from '../../shared/api.js';
import { brief, dateText, dayText, exact, joined, monthLabel, plural } from '../../shared/format.js';
import Upload, { DOCUMENTS } from '../../shared/Upload.jsx';
import { Card, Empty, Field, Icon, Notice } from '../../shared/ui.jsx';
import { ToQuickBooks, lastMonths } from '../work.jsx';
import { ENTRY_KINDS, EntryForm } from './Entry.jsx';
import { AccountOptions, KINDS, Reading, Screen, Txn, accountName, fileAt, titleOf, txnOf, useClient } from './parts.jsx';

const isOpen = (file) => !file.settled_at && !file.entries.length;

export default function Documents({ item }) {
  return /^\d+$/.test(item) ? <Document key={item} number={item} /> : <Lists show={['invoices', 'bills', 'all'].includes(item) ? item : ''} />;
}

// ---------- The lists ----------
function Lists({ show }) {
  const { path, at } = useClient();
  const files = useApi(`${path}/documents`);
  const unpaid = useApi(`${path}/unpaid`);
  const [adding, setAdding] = useState(false);
  const waiting = files.data?.documents.filter(isOpen);
  const { invoices, bills } = unpaid.data || {};
  const total = (list) => {
    if (!list) return '…';
    // Amounts in several currencies cannot be added up
    const currencies = new Set(list.items.map((entry) => entry.currency || unpaid.data.currency));
    return currencies.size > 1 ? `${list.count} open` : exact(list.items.reduce((sum, entry) => sum + entry.amount, 0), [...currencies][0] || unpaid.data.currency);
  };
  const late = (list) => list && joined(plural(list.count, 'open', 'open'), list.overdue > 0 && `${list.overdue} late`);
  const tiles = [
    ['', 'To assign', waiting?.length ?? '…', 'Documents without a transaction'],
    ['invoices', 'Customers owe', total(invoices), late(invoices)],
    ['bills', 'Owed to suppliers', total(bills), late(bills)],
    ['all', 'All documents', files.data?.documents.length ?? '…', 'Assigned and settled ones too'],
  ];
  return (
    <Screen title="Invoices and bills" actions={<button className="btn btn-line" type="button" onClick={() => setAdding(!adding)}>{adding ? 'Close' : 'Add documents'}</button>}>
      {adding && <Card className="card-narrow"><Upload path={`${path}/documents`} onSent={() => files.refetch()} /></Card>}
      <nav className="tiles tiles-4" aria-label="Lists">
        {tiles.map(([key, name, number, note]) => (
          <Link className="tile" key={key} to={at(`documents${key && `/${key}`}`)} aria-current={key === show ? 'page' : undefined}><span className="tile-name">{name}</span><strong className="tile-number">{number}</strong><span className="tile-note">{note}</span></Link>
        ))}
      </nav>
      {show === 'invoices' || show === 'bills' ? (unpaid.data ? <Unpaid kind={show} list={unpaid.data[show]} {...unpaid.data} /> : <Reading query={unpaid} />)
        : !files.data ? <Reading query={files} /> : show === 'all' ? <All files={files.data.documents} /> : <Waiting files={waiting} />}
    </Screen>
  );
}

const sender = (file) => joined(file.from_client ? file.sent_by || 'The client' : file.sent_by || 'Added in QuickBooks', brief(file.sent_at));

function Waiting({ files }) {
  const { at } = useClient();
  if (!files.length) return <Empty>Every document is assigned. What the client sends in the portal appears here.</Empty>;
  return (
    <ul className="tiles tiles-files">
      {files.map((file) => (
        <li key={file.id}>
          <Link className="tile" to={at(`documents/${file.id}`)}>
            <Icon name="file" /><span className="tile-note">{DOCUMENTS[file.kind] || 'Not sorted yet'}</span><strong className="tile-title">{file.name}</strong>
            {file.note && <span>{file.note}</span>}<span className="tile-note">{sender(file)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function All({ files }) {
  const { path, at } = useClient();
  const [text, setText] = useState('');
  const wanted = text.trim().toLowerCase();
  const list = files.filter((file) => !wanted || `${file.name} ${file.note || ''}`.toLowerCase().includes(wanted));
  if (!files.length) return <Empty>No document has been sent yet.</Empty>;
  return (
    <>
      <div className="find"><input className="input" type="search" placeholder="Find a document" aria-label="Find a document" value={text} onChange={(event) => setText(event.target.value)} /></div>
      <ul className="plain-list">
        {list.map((file) => (
          <li key={file.id}>
            <Link className="plain-main" to={at(`documents/${file.id}`)}><strong>{file.name}</strong><span>{joined(DOCUMENTS[file.kind], sender(file))}</span></Link>
            <span className="plain-side">
              {file.entries.map((entry) => <Txn key={txnOf(entry)} item={entry} className="btn-text">{KINDS[entry.entity]}</Txn>)}
              {isOpen(file) ? <span className="late">To assign</span> : !file.entries.length && <span className="row-meta">{file.month ? `Statement for ${monthLabel(file.month)}` : 'Nothing to record'}</span>}
              <a className="clip" href={fileAt(path, file.id)} target="_blank" rel="noreferrer" title="Open the file"><Icon name="out" /><span className="sr-only">Open the file</span></a>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Unpaid({ kind, list, today, currency }) {
  const { client, connection, at } = useClient();
  const isBill = kind === 'bills';
  if (!list.count) return <Empty>{isBill ? 'Every bill is paid.' : 'Every invoice is paid.'}</Empty>;
  return (
    <>
      <ul className="plain-list">
        {list.items.map((entry) => (
          <li key={entry.id}>
            <Txn item={{ entity: isBill ? 'Bill' : 'Invoice', id: entry.id }} className="plain-main"><strong>{entry.name || 'Without a name'}</strong><span>{joined(entry.number && `No. ${entry.number}`, entry.date && dayText(entry.date))}</span></Txn>
            <span className="plain-side">
              {entry.due && (entry.due < today ? <span className="late">{plural(Math.round((Date.parse(today) - Date.parse(entry.due)) / 86_400_000), 'day')} late</span> : <span className="row-meta">Due {dayText(entry.due)}</span>)}
              <strong className="amount">{exact(entry.amount, entry.currency || currency)}</strong>
              {!client.archived && <Link className="btn-text" to={at(`new/${isBill ? 'paid' : 'received'}`, { target: entry.id })}>Record payment</Link>}
              <ToQuickBooks connection={connection} path={isBill ? 'bill' : 'invoice'} query={{ txnId: entry.id }} className="btn-text btn-text-quiet">QuickBooks</ToQuickBooks>
            </span>
          </li>
        ))}
      </ul>
      {list.more && <p className="sub">The {list.count} that are due first. The report “{isBill ? 'Owed to suppliers' : 'Customers owe'}” shows all of them.</p>}
    </>
  );
}

// ---------- One document ----------
const WAYS = {
  attach: ['Attach', 'It belongs to a transaction that is in the books already'],
  record: ['Record', 'It is not in the books yet'],
  statement: ['Bank statement', 'It belongs to an account and a month'],
  none: ['Nothing to record', 'A contract or a note, only to keep'],
};

function Document({ number }) {
  const { path, at, tell } = useClient();
  const navigate = useNavigate();
  const query = useApi(`${path}/documents`);
  const file = query.data?.documents.find((entry) => entry.id === number);
  const [way, setWay] = useState(null);
  const back = { to: at('documents'), label: 'All documents' };
  const settle = useAction((fields) => post(`${path}/documents/settle`, { document: number, ...fields }));
  if (!file) return <Screen title="Document" back={back} entry={false}>{query.data ? <Empty>This document is not in QuickBooks any more.</Empty> : <Reading query={query} />}</Screen>;

  const queue = query.data.documents.filter((entry) => isOpen(entry) && entry.id !== number);
  /** Says what was done and goes on with the next document that waits. */
  function next(text, undo) {
    tell(text, undo);
    navigate(queue.length ? at(`documents/${queue[0].id}`) : at('documents'));
  }
  const reopen = () => post(`${path}/documents/settle`, { document: number, open: true });
  const chosen = way || (file.kind === 'statement' ? 'statement' : 'attach');
  return (
    <Screen title={file.name} back={back} entry={false} sub={joined(DOCUMENTS[file.kind], sender(file))}
      actions={queue.length > 0 && <Link className="btn btn-line" to={at(`documents/${queue[0].id}`)}>Next document</Link>}>
      <div className="grid grid-document">
        <Preview file={file} />
        <div className="stack">
          {file.note && <p className="said"><strong>{file.sent_by || 'Note'}:</strong> {file.note}</p>}
          {!isOpen(file) ? <Done file={file} reopen={() => settle.run({ open: true })} /> : (
            <>
              <div className="tiles tiles-2" role="group" aria-label="What to do with it">
                {Object.entries(WAYS).map(([key, [name, text]]) => (
                  <button className="tile" type="button" key={key} aria-pressed={key === chosen} onClick={() => setWay(key)}><strong className="tile-title">{name}</strong><span className="tile-note">{text}</span></button>
                ))}
              </div>
              {settle.error && <Notice>{settle.error}</Notice>}
              {chosen === 'attach' && <Attach file={file} next={next} />}
              {chosen === 'record' && <Record file={file} next={next} />}
              {chosen === 'statement' && <StatementForm file={file} save={settle} next={(text) => next(text, reopen)} />}
              {chosen === 'none' && <p><button className="btn btn-ink" type="button" disabled={settle.busy} onClick={async () => { if (await settle.run({})) next(`${file.name} is settled.`, reopen); }}>Settle this document</button></p>}
            </>
          )}
        </div>
      </div>
    </Screen>
  );
}

const PREVIEWS = { 'application/pdf': 'pdf', 'image/png': 'image', 'image/jpeg': 'image', 'image/jpg': 'image', 'image/gif': 'image' };
export function Preview({ file }) {
  const { path } = useClient();
  const address = fileAt(path, file.id);
  const kind = PREVIEWS[file.type];
  if (kind === 'pdf') return <iframe className="preview" src={`${address}#navpanes=0&view=FitH`} title={file.name} />;
  if (kind === 'image') return <a className="preview" href={address} target="_blank" rel="noreferrer"><img src={address} alt={file.name} /></a>;
  return <div className="preview preview-none"><p>This kind of file has no preview.</p><a className="btn btn-line" href={address}>Download</a></div>;
}

/** What became of a document. */
function Done({ file, reopen }) {
  const { path, tell } = useClient();
  const off = useAction(async (entry) => {
    const send = (more) => post(`${path}/documents/attach`, { document: file.id, ...entry, ...more });
    await send({ off: true });
    tell(`${file.name} was taken off.`, () => send());
  });
  return (
    <Card title={file.entries.length ? 'Belongs to' : 'Settled'}>
      {file.entries.length ? <ul className="rows">{file.entries.map((entry) => <Belongs key={txnOf(entry)} entry={entry} off={() => off.run(entry)} busy={off.busy} />)}</ul> : (
        <><p>{file.month ? `It is the bank statement for ${monthLabel(file.month)}.` : 'There was nothing to record.'}</p><button className="btn btn-line" type="button" onClick={reopen}>Assign it after all</button></>
      )}
      {off.error && <Notice inline>{off.error}</Notice>}
    </Card>
  );
}
function Belongs({ entry, off, busy }) {
  const { path } = useClient();
  const { data } = useApi(`${path}/entry?entity=${entry.entity}&id=${entry.id}`);
  return (
    <li className="row">
      <span className="row-main"><Txn item={entry}><strong>{data ? titleOf(data) : KINDS[entry.entity]}</strong><span>{data && joined(KINDS[entry.entity], exact(data.total, data.currency), dateText(data.date))}</span></Txn></span>
      <button className="btn-text btn-text-quiet" type="button" disabled={busy} onClick={off}>Take off</button>
    </li>
  );
}

/** How well a transaction fits a document, judged by the name, the number and the amount in the name of the file. */
function fitOf(file, item) {
  const words = `${file.name} ${file.note || ''}`.toLowerCase();
  const amount = Math.abs(item.amount);
  let fit = 0;
  for (const word of titleOf(item).toLowerCase().split(/[^\p{L}\d]+/u)) if (word.length > 2 && words.includes(word)) fit += 2;
  if (item.number && words.includes(item.number.toLowerCase())) fit += 3;
  if (amount && (words.includes(amount.toFixed(2)) || words.includes(amount.toFixed(2).replace('.', ',')))) fit += 3;
  return fit;
}

/** Finds the transaction a document belongs to, among those of a month. */
function Attach({ file, next }) {
  const { path, month: current, today } = useClient();
  const [month, setMonth] = useState(current);
  const [text, setText] = useState('');
  const query = useApi(`${path}/transactions?month=${month}`);
  const add = useAction(async (item) => {
    const send = (off) => post(`${path}/documents/attach`, { document: file.id, entity: item.entity, id: item.id, off });
    await send();
    next(`${file.name} is attached to ${titleOf(item)}.`, () => send(true));
  });
  const wanted = text.trim().toLowerCase();
  const list = (query.data?.items || []).filter((item) => item.entity && (!wanted || [item.name, item.memo, item.number, item.category, Math.abs(item.amount).toFixed(2)].some((value) => value?.toLowerCase().includes(wanted))))
    .map((item) => ({ ...item, fit: wanted ? 0 : fitOf(file, item) })).sort((a, b) => b.fit - a.fit);
  return (
    <section>
      <div className="find">
        <input className="input" type="search" placeholder="Name, number or amount" aria-label="Find the transaction" value={text} onChange={(event) => setText(event.target.value)} />
        <select className="input input-short" aria-label="Month" value={month} onChange={(event) => setMonth(event.target.value)}>{lastMonths(today, 24).reverse().map((entry) => <option key={entry} value={entry}>{monthLabel(entry)}</option>)}</select>
      </div>
      {add.error && <Notice>{add.error}</Notice>}
      {!query.data ? <Reading query={query} /> : list.length ? (
        <ul className="pick">
          {list.map((item) => (
            <li key={txnOf(item)}>
              <button type="button" disabled={add.busy} onClick={() => add.run(item)}>
                <span><strong>{titleOf(item)}</strong><span>{joined(dayText(item.date), KINDS[item.entity], item.category && accountName({ name: item.category }), query.data.files[txnOf(item)] && 'has a document')}</span></span>
                <span className="amount">{exact(Math.abs(item.amount), query.data.currency)}</span>
                {item.fit > 0 && <em>Fits</em>}
              </button>
            </li>
          ))}
        </ul>
      ) : <Empty>Nothing found in {monthLabel(month)}. Try another month, or record it as new.</Empty>}
    </section>
  );
}

function Record({ file, next }) {
  const [kind, setKind] = useState(file.kind === 'invoice' ? 'invoice' : 'bill');
  return (
    <Card>
      <fieldset className="choices">
        <legend className="field-label">What is it?</legend>
        {['bill', 'expense', 'invoice', 'deposit'].map((key) => <label className="choice" key={key}><input type="radio" name="entry" checked={key === kind} onChange={() => setKind(key)} /><span>{ENTRY_KINDS[key][0]}</span></label>)}
      </fieldset>
      <EntryForm key={kind} kind={kind} document={file} onRecorded={next} />
    </Card>
  );
}

function StatementForm({ file, save, next }) {
  const { path, month, today, at } = useClient();
  const { accounts } = useApi(`${path}/documents`).data;
  const send = onSubmit(async ({ account, month: wanted, balance }) => {
    if (!await save.run({ account, month: wanted })) return;
    if (balance.trim()) await post(`${path}/statement`, { account, month: wanted, balance }).catch(() => {});
    next(`${file.name} belongs to ${monthLabel(wanted)} now.`);
  });
  const own = accounts.filter((account) => ['Bank', 'Credit Card'].includes(account.type) && !account.inactive);
  return (
    <Card>
      <form className="form" onSubmit={send}>
        <label className="field"><span className="field-label">Account</span><select className="input" name="account" required defaultValue={own.length === 1 ? own[0].id : ''}><option value="">Choose the account</option><AccountOptions accounts={own} /></select></label>
        <label className="field"><span className="field-label">Month</span><select className="input" name="month" defaultValue={month}>{lastMonths(today, 24).reverse().map((entry) => <option key={entry} value={entry}>{monthLabel(entry)}</option>)}</select></label>
        <Field label="Closing balance on the statement" name="balance" inputMode="decimal" autoComplete="off" hint="It is compared with the books on the sheet of the account." />
        <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={save.busy}>Save</button><Link className="btn-text btn-text-quiet" to={at('accounts')}>Open the accounts</Link></div>
      </form>
    </Card>
  );
}
