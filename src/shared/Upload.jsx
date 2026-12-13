// Sending documents: what it is, a note, and one or more files. Used in the client portal and for the team's own uploads.
import { useState } from 'react';
import { upload } from './api.js';
import { plural } from './format.js';
import { Field, Icon, Notice } from './ui.jsx';

export const DOCUMENTS = { bill: 'Bill or receipt', invoice: 'Invoice to a customer', statement: 'Bank statement', other: 'Something else' };
// Photos are taken over as JPEG: with this list an iPhone converts its own format
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.gif,.tif,.tiff,.csv,.txt,.doc,.docx,.xls,.xlsx,.ods,.rtf,application/pdf,image/jpeg,image/png';

/** path: where the files go. onSent(count): called when at least one has arrived. */
export default function Upload({ path, onSent, hint }) {
  const [kind, setKind] = useState('bill');
  const [note, setNote] = useState('');
  const [state, setState] = useState({ busy: '', sent: 0, failed: [] });
  const [over, setOver] = useState(false);
  async function send(files) {
    if (!files.length || state.busy) return;
    const failed = [];
    let sent = 0;
    for (const file of files) {
      setState({ busy: file.name, sent, failed });
      try { await upload(path, file, { kind, note }); sent += 1; } catch (error) { failed.push(`${file.name}: ${error.message}`); }
    }
    setState({ busy: '', sent, failed });
    if (sent) { setNote(''); onSent(sent); }
  }
  return (
    <div className="upload">
      <fieldset className="choices">
        <legend className="field-label">What is it?</legend>
        {Object.entries(DOCUMENTS).map(([key, label]) => (
          <label key={key} className="choice"><input type="radio" name="kind" value={key} checked={kind === key} onChange={() => setKind(key)} /><span>{label}</span></label>
        ))}
      </fieldset>
      <Field label="Note, if there is something to know" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
      <label className={`drop${over ? ' is-over' : ''}`} onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); send([...event.dataTransfer.files]); }}>
        <input className="sr-only" type="file" multiple accept={ACCEPT} disabled={Boolean(state.busy)} onChange={(event) => { send([...event.target.files]); event.target.value = ''; }} />
        <Icon name="file" />
        <strong>{state.busy ? `Sending ${state.busy}…` : 'Choose files or drop them here'}</strong>
        <span>{hint || 'PDF, photo, Word, Excel or CSV, up to 15 MB each'}</span>
      </label>
      {state.sent > 0 && !state.busy && <Notice kind="done">{plural(state.sent, 'document')} sent.</Notice>}
      {state.failed.map((text) => <Notice key={text}>{text}</Notice>)}
    </div>
  );
}
