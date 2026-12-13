// The documents of one transaction, in a window over the page: those it has and those that wait, with a preview beside
// them. QuickBooks keeps the files attached to the transaction.
import { useEffect, useRef, useState } from 'react';
import { post, upload, useAction, useApi } from '../../shared/api.js';
import { brief, dayText, joined } from '../../shared/format.js';
import { DOCUMENTS } from '../../shared/Upload.jsx';
import { Icon, Notice } from '../../shared/ui.jsx';
import { fileAt, titleOf, useClient } from './parts.jsx';

export const isWaiting = (file) => !file.settled_at && !file.entries.length;

const PREVIEWS = { 'application/pdf': 'pdf', 'image/png': 'image', 'image/jpeg': 'image', 'image/jpg': 'image', 'image/gif': 'image' };
export function Preview({ file }) {
  const { path } = useClient();
  const address = fileAt(path, file.id);
  const kind = PREVIEWS[file.type];
  if (kind === 'pdf') return <iframe className="preview" src={`${address}#navpanes=0&view=FitH`} title={file.name} />;
  if (kind === 'image') return <a className="preview" href={address} target="_blank" rel="noreferrer"><img src={address} alt={file.name} /></a>;
  return <div className="preview preview-none"><p>This kind of file has no preview.</p><a className="btn btn-line" href={address}>Download</a></div>;
}

/** How well a transaction fits a document, judged by the name, the number and the amount in the name of the file. */
export function fitOf(file, item) {
  const words = `${file.name} ${file.note || ''}`.toLowerCase();
  const amount = Math.abs(item.amount);
  let fit = 0;
  for (const word of titleOf(item).toLowerCase().split(/[^\p{L}\d]+/u)) if (word.length > 2 && words.includes(word)) fit += 2;
  if (item.number && words.includes(item.number.toLowerCase())) fit += 3;
  if (amount && (words.includes(amount.toFixed(2)) || words.includes(amount.toFixed(2).replace('.', ',')))) fit += 3;
  return fit;
}

/** item: { entity, id, date, name, memo, number, amount }; price: the amount as text; files: those it has. */
export default function Files({ item, price, files = [], close }) {
  const { path, tell, client } = useClient();
  const dialog = useRef(null);
  const [picked, setPicked] = useState(null);
  const query = useApi(`${path}/documents`);
  useEffect(() => { dialog.current.showModal(); }, []);
  const put = (document, off) => post(`${path}/documents/attach`, { document, entity: item.entity, id: item.id, off });
  const done = { onDone: () => dialog.current?.close() };
  const add = useAction(async (file) => { await put(file.id); tell(`${file.name} is attached to ${titleOf(item)}.`, () => put(file.id, true)); }, done);
  const drop = useAction(async (file) => { await put(file.id, true); tell(`${file.name} was taken off ${titleOf(item)}.`, () => put(file.id)); }, done);
  const send = useAction(async (file) => { const { id } = await upload(`${path}/documents`, file, { kind: 'bill' }); await put(id); tell(`${file.name} is attached to ${titleOf(item)}.`, () => put(id, true)); }, done);
  const busy = add.busy || drop.busy || send.busy;
  const problem = add.error || drop.error || send.error || query.error?.message;
  const waiting = client.archived ? [] : (query.data?.documents || []).filter(isWaiting).map((file) => ({ ...file, fit: fitOf(file, item) })).sort((a, b) => b.fit - a.fit);
  const list = [...files.map((file) => ({ ...file, attached: true })), ...waiting];
  const shown = list.find((file) => file.id === picked) || list[0];
  return (
    <dialog className="files" ref={dialog} aria-label="Documents" onClose={close} onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <header>
        <h2>{titleOf(item)}</h2><span>{joined(dayText(item.date), price)}</span>
        <button type="button" aria-label="Close" onClick={() => dialog.current.close()}><Icon name="close" /></button>
      </header>
      {problem && <Notice>{problem}</Notice>}
      <div className="files-body">
        <div className="files-list">
          <ul>
            {list.map((file) => (
              <li key={file.id}><button type="button" aria-pressed={file === shown} onClick={() => setPicked(file.id)}><strong>{file.name}</strong><span>{file.attached ? 'Attached to this line' : joined(DOCUMENTS[file.kind], file.note, brief(file.sent_at))}</span></button></li>
            ))}
          </ul>
          {!list.length && <p className="row-meta">{query.data ? 'No document is waiting. What the client sends appears here.' : 'Loading the documents…'}</p>}
          {!client.archived && <label className={`btn btn-line${busy ? ' is-busy' : ''}`}><Icon name="plus" />{send.busy ? 'Sending…' : 'From this computer'}<input className="sr-only" type="file" disabled={busy} onChange={(event) => event.target.files[0] && send.run(event.target.files[0])} /></label>}
        </div>
        {shown && (
          <div className="files-view">
            <Preview key={shown.id} file={shown} />
            {!client.archived && (shown.attached ? <button className="btn btn-line" type="button" disabled={busy} onClick={() => drop.run(shown)}>Take off</button> : <button className="btn btn-ink" type="button" disabled={busy} onClick={() => add.run(shown)}>{add.busy ? 'Attaching…' : 'Attach to this line'}</button>)}
          </div>
        )}
      </div>
    </dialog>
  );
}
