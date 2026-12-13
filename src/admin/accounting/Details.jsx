// One transaction beside the page: what it does to which account, its documents, and a question to the client. It opens
// with txn=Purchase/145 in the address.
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { onSubmit, post, upload, useAction, useApi } from '../../shared/api.js';
import { brief, dateText, dayText, exact, figure, joined } from '../../shared/format.js';
import { Icon, Notice } from '../../shared/ui.jsx';
import { ToQuickBooks } from '../work.jsx';
import { CategoryForm, KINDS, accountName, fileAt, isCategory, titleOf, useClient, useMove } from './parts.jsx';

// Where QuickBooks itself shows a transaction of each kind
const PLACES = {
  Purchase: 'expense', Bill: 'bill', BillPayment: 'billpayment', VendorCredit: 'vendorcredit', Invoice: 'invoice', Payment: 'recvpayment', SalesReceipt: 'salesreceipt', CreditMemo: 'creditmemo', RefundReceipt: 'refundreceipt',
  Deposit: 'deposit', Transfer: 'transfer', JournalEntry: 'journal',
};

/** children: what was just done. While this is open, nothing outside of it can be clicked. */
export default function Details({ txn, children }) {
  const { path, connection } = useClient();
  const [, setSearch] = useSearchParams();
  const dialog = useRef(null);
  const [entity, id] = txn.split('/');
  const { data, error } = useApi(`${path}/entry?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`);
  useEffect(() => { dialog.current.showModal(); }, []);
  const close = () => setSearch((now) => { now.delete('txn'); return now; }, { replace: true });
  return (
    <dialog className="drawer" ref={dialog} aria-label="Transaction" onClose={close} onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <div className="drawer-inner">
        <button className="drawer-close" type="button" aria-label="Close" onClick={() => dialog.current.close()}><Icon name="close" /></button>
        {!data ? (error ? <Notice>{error.message}</Notice> : <p className="sub">Reading from QuickBooks…</p>) : (
          <>
            <header>
              <h2>{titleOf(data)}</h2>
              <p className="sub">{joined(KINDS[data.entity], data.number && `No. ${data.number}`, dateText(data.date))}</p>
              <p className="drawer-amount">{exact(data.total, data.currency)}</p>
              {data.open > 0 && <p className="late">{exact(data.open, data.currency)} open{data.due && `, due ${dayText(data.due)}`}</p>}
              {data.memo && data.name && <p>{data.memo}</p>}
            </header>
            <Sides entry={data} />
            <Files entry={data} />
            <Question entry={data} />
            <ToQuickBooks connection={connection} path={data.check ? 'check' : PLACES[data.entity]} query={{ txnId: data.id }} className="btn btn-line">Open in QuickBooks</ToQuickBooks>
          </>
        )}
        {children}
      </div>
    </dialog>
  );
}

/** The accounts with debit and credit. Every line with a category can be given another one. */
function Sides({ entry }) {
  const move = useMove();
  const [editing, setEditing] = useState(null);
  const save = useAction(async (side, to) => { await move(entry, side.account_id, to, [side.line]); setEditing(null); });
  return (
    <table className="lines">
      <thead><tr><th scope="col">Account</th><th scope="col">Debit</th><th scope="col">Credit</th></tr></thead>
      <tbody>
        {entry.sides.map((side, index) => {
          const changeable = side.line && !entry.closed && isCategory(entry.accounts.find((account) => account.id === side.account_id));
          return (
            <tr key={index}>
              <th scope="row">
                {editing === index ? <CategoryForm accounts={entry.accounts} label="Category" incoming={side.credit > 0} without={side.account_id} save={(to) => save.run(side, to)} onCancel={() => setEditing(null)} />
                  : <>{accountName({ name: side.account })}{changeable && <button className="btn-text" type="button" onClick={() => setEditing(index)}>Change</button>}</>}
                {side.text && <span className="row-meta">{side.text}</span>}
                {editing === index && save.error && <span className="late">{save.error}</span>}
              </th>
              <td>{side.debit ? figure(side.debit) : ''}</td><td>{side.credit ? figure(side.credit) : ''}</td>
            </tr>
          );
        })}
      </tbody>
      {entry.closed && <tfoot><tr><th scope="row" colSpan={3} className="row-meta">This month is closed. Open it again to change something.</th></tr></tfoot>}
    </table>
  );
}

/** The files of the transaction, and adding one: from those the client sent, or from this computer. */
function Files({ entry }) {
  const { path, tell } = useClient();
  const [adding, setAdding] = useState(false);
  const waiting = useApi(`${path}/documents`, { enabled: adding }).data?.documents.filter((file) => !file.settled_at && !file.entries.length) || [];
  const put = (document, off) => post(`${path}/documents/attach`, { document, entity: entry.entity, id: entry.id, off });
  const add = useAction(async (document, name) => { await put(document); setAdding(false); tell(`${name} is attached to ${titleOf(entry)}.`, () => put(document, true)); });
  const send = useAction(async (file) => { const { id } = await upload(`${path}/documents`, file, { kind: 'bill' }); await put(id); setAdding(false); });
  const drop = useAction(async (file) => { await put(file.id, true); tell(`${file.name} was taken off ${titleOf(entry)}.`, () => put(file.id)); });
  const problem = add.error || send.error || drop.error;
  const busy = add.busy || send.busy || drop.busy;
  return (
    <section>
      <h3>Documents</h3>
      {entry.files.length > 0 && (
        <ul className="rows">
          {entry.files.map((file) => (
            <li className="row row-small" key={file.id}>
              <Icon name="file" /><span className="row-main"><a href={fileAt(path, file.id)} target="_blank" rel="noreferrer">{file.name}</a></span>
              <button className="btn-text btn-text-quiet" type="button" disabled={busy} onClick={() => drop.run(file)}>Take off</button>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <div className="attach">
          {waiting.length > 0 && (
            <select className="input" aria-label="A document that was sent" disabled={busy} value="" onChange={(event) => add.run(event.target.value, waiting.find((file) => file.id === event.target.value).name)}>
              <option value="">Choose one that was sent</option>{waiting.map((file) => <option key={file.id} value={file.id}>{file.name}</option>)}
            </select>
          )}
          <label className={`btn btn-line${busy ? ' is-busy' : ''}`}>{send.busy ? 'Sending…' : 'From this computer'}<input className="sr-only" type="file" disabled={busy} onChange={(event) => event.target.files[0] && send.run(event.target.files[0])} /></label>
        </div>
      ) : <button className="btn-text" type="button" onClick={() => setAdding(true)}>Attach a document</button>}
      {problem && <Notice inline>{problem}</Notice>}
    </section>
  );
}

/** Asks the client about the transaction. The question is a message in the chat. */
function Question({ entry }) {
  const { path, questions } = useClient();
  const [writing, setWriting] = useState(false);
  const send = useAction(({ text }) => post(`${path}/question`, { text, entity: entry.entity, id: entry.id, date: entry.date }), { onDone: () => setWriting(false) });
  const asked = questions.find((question) => question.txn === `${entry.entity}/${entry.id}`);
  const incoming = ['Payment', 'SalesReceipt', 'Deposit', 'Invoice'].includes(entry.entity);
  return (
    <section>
      <h3>The client</h3>
      {asked && <p className={asked.answered ? 'late' : 'row-meta'}>{asked.answered ? 'Has answered in the chat' : `Was asked ${brief(asked.asked_at)}, no answer yet`}</p>}
      {writing ? (
        <form className="form" onSubmit={onSubmit(send.run)}>
          <textarea className="input" name="text" rows={4} required maxLength={4000} aria-label="Message to the client" autoFocus
            defaultValue={`${incoming ? 'What is this money from' : 'What was this payment for'}? ${titleOf(entry)}, ${exact(entry.total, entry.currency)} on ${dateText(entry.date)}`} />
          {send.error && <Notice>{send.error}</Notice>}
          <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={send.busy}>Send</button><button className="btn btn-line" type="button" onClick={() => setWriting(false)}>Cancel</button></div>
        </form>
      ) : <button className="btn-text" type="button" onClick={() => setWriting(true)}>Ask about this transaction</button>}
    </section>
  );
}
