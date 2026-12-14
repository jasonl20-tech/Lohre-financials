// Letters on our letterhead: the list, writing one with the sheet beside it, and the letterhead itself.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { onSubmit, post, remove, useAction, useApi } from '../shared/api.js';
import { dateText } from '../shared/format.js';
import { useSession } from '../shared/start.jsx';
import { ConfirmButton, Empty, Field, Icon, Loaded, Notice, Page, Select, TextArea } from '../shared/ui.jsx';
import { Sheet } from './Paper.jsx';
import { WORDS, letterPages } from './letter.js';
import { Bar } from './parts.jsx';
import { letterFont, pdfOf, saveFile } from './pdf.js';

const LANGUAGES = [['de', 'German'], ['en', 'English']];
const BACK = { to: '/letters', label: 'All letters' };
const EMPTY = { recipient: '', subject: '', body: '' };
const isReady = (head) => Boolean(head.owner && head.street && head.city);

/** The pages of a letter for the screen, as soon as their font is there. */
function usePages(letter, head) {
  const [isLoaded, setLoaded] = useState(false);
  useEffect(() => { letterFont().then(() => setLoaded(true), () => setLoaded(true)); }, []);
  return useMemo(() => (isLoaded ? letterPages(letter, head) : []), [isLoaded, letter, head]);
}
const BLANK = { ...EMPTY, language: 'de' };

/** Makes the PDF and hands it over. problem says when that did not work. */
function useDownload() {
  const [problem, setProblem] = useState('');
  const download = async (letter, head, name) => {
    setProblem('');
    try { await letterFont(); saveFile(await pdfOf(letterPages(letter, head), name), `${name}.pdf`); } catch { setProblem('The PDF could not be made. Please try again.'); }
  };
  return [download, problem];
}

const Missing = ({ isOwner }) => <Notice>The letterhead has no owner or no address yet. {isOwner ? <Link to="/letters/letterhead">Fill in the letterhead</Link> : 'The owner can fill it in.'}</Notice>;

export function Letters() {
  const { user } = useSession();
  const [text, setText] = useState('');
  const [download, problem] = useDownload();
  const wanted = text.trim().toLowerCase();
  return (
    <Loaded query={useApi('/letters')} title="Letters" bare>
      {({ letters, letterhead }) => {
        const list = letters.filter((item) => [item.subject, item.recipient, item.client_name].some((value) => value?.toLowerCase().includes(wanted)));
        return (
          <Page title="Letters" bare>
            <div className="crm-bar">
              <input className="crm-search" type="search" placeholder="Search letters" aria-label="Search letters" value={text} onChange={(event) => setText(event.target.value)} />
              <div className="crm-actions">
                {user.isOwner && <Link className="btn btn-line" to="/letters/letterhead">Letterhead</Link>}
                <button className="btn btn-line" type="button" onClick={() => download(BLANK, letterhead, 'Letterhead')}><Icon name="download" />Empty sheet</button>
                <Link className="btn btn-rose" to="/letters/new"><Icon name="plus" />New letter</Link>
              </div>
            </div>
            {problem && <Notice>{problem}</Notice>}
            {!isReady(letterhead) && <Missing isOwner={user.isOwner} />}
            {list.length ? (
              <table className="table table-clients">
                <thead><tr><th scope="col">Subject</th><th scope="col">To</th><th scope="col">Client</th><th scope="col">Date</th><th scope="col">Written by</th><th scope="col"><span className="sr-only">Copy</span></th></tr></thead>
                <tbody>
                  {list.map((item) => (
                    <tr key={item.id}>
                      <th scope="row"><Link to={`/letters/${item.id}`}>{item.subject}</Link></th>
                      <td>{item.recipient}</td>
                      <td>{item.client_id ? <Link to={`/clients/${item.client_id}`}>{item.client_name}</Link> : <span className="row-meta">–</span>}</td>
                      <td>{dateText(item.date)}</td>
                      <td><span className="row-meta">{item.created_by || '–'}</span></td>
                      <td className="cell-client-link"><Link to={`/letters/new?from=${item.id}`}>Use again</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <Empty>{wanted ? 'No letter matches this search.' : 'No letters yet. Write the first one with “New letter”.'}</Empty>}
          </Page>
        );
      }}
    </Loaded>
  );
}

/** A new letter (/letters/new, with ?from= as a copy) or a saved one. */
export function Letter() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const from = id || search.get('from');
  const base = useApi('/letters');
  const saved = useApi(`/letters/${from}`, { enabled: Boolean(from) });
  const query = { data: base.data && (!from || saved.data) ? { ...base.data, saved: saved.data } : undefined, error: base.error || saved.error };
  return <Loaded query={query} title="Letter" back={BACK} bare>{(data) => <Editor key={id || `new-${from}`} id={id} {...data} />}</Loaded>;
}

const addressOf = (client) => [client.legal_name || client.name, client.billing_address].filter(Boolean).join('\n');

function Editor({ id, saved, today, letterhead, letters, clients }) {
  const { user } = useSession();
  const navigate = useNavigate();
  const [letter, setLetter] = useState(() => {
    if (saved) return { client: saved.client_id || '', language: saved.language, recipient: saved.recipient, date: id ? saved.date : today, reference: saved.reference || '', subject: saved.subject, body: saved.body, closing: saved.closing || '', signer: saved.signer || '' };
    const language = letters[0]?.language || 'de';
    return { client: '', language, recipient: '', date: today, reference: '', subject: '', body: `${WORDS[language].greeting}\n\n`, closing: WORDS[language].closing, signer: user.name };
  });
  const [isChanged, setChanged] = useState(!id);
  // A saved letter keeps the letterhead it was written on until it is changed
  const head = isChanged || !saved ? letterhead : saved.letterhead;
  const pages = usePages(letter, head);
  const area = useRef(null);
  const [download, problem] = useDownload();
  const set = (fields) => { setLetter((now) => ({ ...now, ...fields })); setChanged(true); };
  const field = (name) => ({ name, value: letter[name], onChange: (event) => set({ [name]: event.target.value }) });

  const save = useAction(async () => (await post(id ? `/letters/${id}` : '/letters', letter)).id, { done: 'Saved.' });
  const erase = useAction(() => remove(`/letters/${id}`), { refresh: ['/letters'], onDone: () => navigate('/letters', { replace: true }) });
  const keep = async () => {
    const number = isChanged ? await save.run() : id;
    if (number) { setChanged(false); if (!id) navigate(`/letters/${number}`, { replace: true }); }
    return number;
  };
  // What is downloaded is always saved first, so the list shows every letter that went out
  const toPdf = async () => { if (await keep()) download(letter, head, `${letter.date} ${letter.subject}`); };

  const pickClient = (event) => {
    const before = clients.find((client) => client.id === letter.client);
    const client = clients.find((one) => one.id === event.target.value);
    // An address that was typed in stays
    const isOwn = letter.recipient.trim() && letter.recipient !== (before && addressOf(before));
    set({ client: client?.id || '', ...(!isOwn && { recipient: client ? addressOf(client) : '' }) });
  };
  const pickLanguage = (event) => {
    const [old, next] = [WORDS[letter.language], WORDS[event.target.value]];
    set({
      language: event.target.value,
      closing: letter.closing === old.closing ? next.closing : letter.closing,
      body: letter.body.startsWith(old.greeting) ? next.greeting + letter.body.slice(old.greeting.length) : letter.body,
    });
  };
  /** Makes the marked words bold, or the marked lines a list. */
  const mark = (kind) => {
    const { selectionStart, selectionEnd } = area.current;
    const start = kind === 'list' ? letter.body.lastIndexOf('\n', selectionStart - 1) + 1 : selectionStart;
    const chosen = letter.body.slice(start, selectionEnd);
    const made = kind === 'list' ? chosen.split('\n').map((line) => (line.trim() ? `- ${line.replace(/^\s*[-•]\s+/, '')}` : line)).join('\n') || '- ' : `**${chosen || 'text'}**`;
    set({ body: letter.body.slice(0, start) + made + letter.body.slice(selectionEnd) });
    requestAnimationFrame(() => { area.current?.focus(); area.current?.setSelectionRange(kind === 'list' ? start + made.length : start + 2, kind === 'list' ? start + made.length : start + made.length - 2); });
  };
  const client = clients.find((one) => one.id === letter.client);
  const title = id ? saved.subject : 'New letter';
  return (
    <Page title={title} bare>
      <Bar title={title} back={BACK}>
        <div className="letter-actions">
          {id && <ConfirmButton className="btn btn-line" question={`Delete the letter “${saved.subject}” for good? This cannot be undone.`} confirm="Delete letter" onConfirm={erase.run}>Delete</ConfirmButton>}
          <button className="btn btn-line" type="button" disabled={save.busy || !isChanged} onClick={keep}>Save</button>
          <button className="btn btn-rose" type="button" disabled={save.busy} onClick={toPdf}><Icon name="download" />Download PDF</button>
        </div>
      </Bar>
      {(save.error || erase.error || problem) && <Notice>{save.error || erase.error || problem}</Notice>}
      {!isReady(head) && <Missing isOwner={user.isOwner} />}
      <div className="letter">
        <form className="form" onSubmit={(event) => { event.preventDefault(); keep(); }}>
          <div className="form-row">
            <Select label="Client" value={letter.client} onChange={pickClient} options={[['', 'No client'], ...clients.map((one) => [one.id, one.name]), ...(letter.client && !client ? [[letter.client, 'Archived client']] : [])]} />
            <Select label="Language of the letter" value={letter.language} onChange={pickLanguage} options={LANGUAGES} />
          </div>
          <TextArea label="Name and address" rows={4} maxLength={480} {...field('recipient')} hint={client && !client.billing_address ? <>No address is saved for this client. You can add it in the <Link to={`/clients/${client.id}/info`}>client info</Link>.</> : 'One line each, six lines at most.'} />
          <div className="form-row">
            <Field label="Date" type="date" {...field('date')} />
            <Field label="Our reference" maxLength={60} {...field('reference')} />
          </div>
          <Field label="Subject" maxLength={200} {...field('subject')} />
          <div className="field">
            <div className="letter-tools"><label className="field-label" htmlFor="letter-text">Text</label>
              <button className="btn-text" type="button" onClick={() => mark('bold')}><strong>Bold</strong></button>
              <button className="btn-text" type="button" onClick={() => mark('list')}>List</button></div>
            <textarea className="input letter-text" id="letter-text" ref={area} maxLength={20000} {...field('body')} />
          </div>
          <div className="form-row">
            <Field label="Closing" maxLength={80} {...field('closing')} />
            <TextArea label="Name below the signature" rows={2} maxLength={160} {...field('signer')} />
          </div>
        </form>
        <div className="letter-sheets" aria-label="Preview">{pages.map((page, index) => <Sheet key={index} page={page} />)}</div>
      </div>
    </Page>
  );
}

/** The letterhead: who we are and how we are paid. The sheet beside it shows every change at once. */
export function Letterhead() {
  return <Loaded query={useApi('/letters')} title="Letterhead" back={BACK} bare>{({ letterhead }) => <LetterheadForm saved={letterhead} />}</Loaded>;
}

function LetterheadForm({ saved }) {
  const { user } = useSession();
  const [head, setHead] = useState(saved);
  const save = useAction((fields) => post('/letters/letterhead', fields), { refresh: ['/letters'], done: 'The letterhead is saved. New letters use it from now on.' });
  const pages = usePages(BLANK, head);
  const field = (name, label, more) => <Field label={label} name={name} value={head[name] || ''} readOnly={!user.isOwner} onChange={(event) => setHead({ ...head, [name]: event.target.value })} {...more} />;
  return (
    <Page title="Letterhead" bare>
      <Bar title="Letterhead" back={BACK}>
        {user.isOwner && <button className="btn btn-rose" type="submit" form="letterhead" disabled={save.busy}>Save letterhead</button>}
      </Bar>
      {save.error ? <Notice>{save.error}</Notice> : save.note && <Notice kind="done">{save.note}</Notice>}
      <div className="letter">
        <form className="form" id="letterhead" onSubmit={onSubmit(save.run)}>
          <h2 className="form-title">Firm</h2>
          <div className="form-row">{field('name', 'Name of the firm', { maxLength: 80, required: true })}{field('owner', 'Owner, first and last name', { maxLength: 80 })}</div>
          <div className="form-row">{field('street', 'Street and number', { maxLength: 80 })}{field('city', 'Postcode and city', { maxLength: 80 })}</div>
          <div className="form-row">{field('country', 'Country', { maxLength: 60 })}</div>
          <div className="form-row">{field('email', 'Email', { maxLength: 120 })}{field('website', 'Website', { maxLength: 120 })}</div>
          <h2 className="form-title">Tax</h2>
          <div className="form-row">{field('taxNumber', 'Tax number', { maxLength: 40 })}{field('vatId', 'VAT ID', { maxLength: 40 })}</div>
          <h2 className="form-title">Bank account</h2>
          <div className="form-row">{field('bank', 'Bank', { maxLength: 80 })}{field('bic', 'BIC', { maxLength: 14 })}</div>
          {field('iban', 'IBAN', { maxLength: 42, hint: 'What you leave empty does not appear on the sheet.' })}
        </form>
        <div className="letter-sheets" aria-label="Preview">{pages.map((page, index) => <Sheet key={index} page={page} />)}</div>
      </div>
    </Page>
  );
}
