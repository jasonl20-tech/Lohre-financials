// The building blocks every page of the portal and the admin area uses. The look follows the client
// portal preview on the website: ink sidebar, paper background, white cards.
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { brief, initials } from './format.js';

// Icons: 24 px grid, drawn as lines in the text colour
const PATHS = {
  home: 'M4 10.5L12 4l8 6.5V19a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z',
  inbox: 'M4 13.5l2.2-7.3a1 1 0 011-.7h9.6a1 1 0 011 .7L20 13.5V18a1 1 0 01-1 1H5a1 1 0 01-1-1zM4 13.5h4.2l1 2.5h5.6l1-2.5H20',
  building: 'M5 20V5a1 1 0 011-1h7a1 1 0 011 1v15M14 9h4a1 1 0 011 1v10M3 20h18M8.5 8h2M8.5 12h2M8.5 16h2',
  message: 'M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7.5L7 19.5V16H5a1 1 0 01-1-1V6a1 1 0 011-1z',
  users: 'M9 11a3.25 3.25 0 100-6.5A3.25 3.25 0 009 11zM3 19.5c0-2.9 2.7-5 6-5s6 2.1 6 5M15.5 4.8a3.25 3.25 0 010 6.1M17.5 14.8c2.1.6 3.5 2.4 3.5 4.7',
  sliders: 'M4 7h16M4 12h16M4 17h16M15 5v4M9 10v4M14 15v4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7.5v5.5M12 16v.5',
  book: 'M12 6.5C10.5 5.2 8 4.5 4 4.5v13.5c4 0 6.5.7 8 2 1.5-1.3 4-2 8-2V4.5c-4 0-6.5.7-8 2zM12 6.5V20',
  send: 'M20 4L4 10.5l6.5 3 3 6.5zM10.5 13.5L20 4',
  plus: 'M12 5v14M5 12h14',
  logout: 'M14 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 8l-4 4 4 4M6 12h10',
  back: 'M19 12H5M11 6l-6 6 6 6',
  copy: 'M9 9h10a1 1 0 011 1v10a1 1 0 01-1 1H9a1 1 0 01-1-1V10a1 1 0 011-1zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01',
  bank: 'M4 9.5L12 5l8 4.5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19.5h16',
  invoice: 'M6 3.5h12a1 1 0 011 1v16l-2.5-1.5L14 20.5 12 19l-2 1.5L7.5 19 5 20.5v-16a1 1 0 011-1zM9 8.5h6M9 12.5h6',
  report: 'M5 19.5V5M5 19.5h14.5M9 16v-4M13 16V8M17 16v-6',
  calendar: 'M5 6h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1zM4 10.5h16M8.5 4v4M15.5 4v4',
  link: 'M10 14a4 4 0 005.7 0l2.8-2.8a4 4 0 00-5.7-5.7L11.5 6.8M14 10a4 4 0 00-5.7 0l-2.8 2.8a4 4 0 005.7 5.7l1.3-1.3',
  out: 'M14 5h5v5M19 5l-8.5 8.5M17 14v4a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4',
  note: 'M6 4h12a1 1 0 011 1v9l-5 6H6a1 1 0 01-1-1V5a1 1 0 011-1zM14 20v-5a1 1 0 011-1h4M8.5 8.5h7M8.5 12h4',
  filter: 'M4 5.5h16l-6.2 7.2v5.1l-3.6 1.9v-7z',
  left: 'M14.5 6l-6 6 6 6',
  right: 'M9.5 6l6 6-6 6',
  cards: 'M4.5 8.5h11a1 1 0 011 1v9a1 1 0 01-1 1h-11a1 1 0 01-1-1v-9a1 1 0 011-1zM7.5 8.5v-3a1 1 0 011-1h11a1 1 0 011 1v9a1 1 0 01-1 1h-3M6.5 12.5h7M6.5 15.5h4',
  clip: 'M19 11.5l-7.4 7.4a4.6 4.6 0 01-6.5-6.5l7.9-7.9a3 3 0 014.3 4.3l-7.8 7.8a1.5 1.5 0 01-2.1-2.1l7-7',
  close: 'M6 6l12 12M18 6L6 18',
  file: 'M7 3.5h7l5 5v11a1 1 0 01-1 1H7a1 1 0 01-1-1v-15a1 1 0 011-1zM14 3.5v5h5',
  download: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14',
  sync: 'M19.5 12a7.5 7.5 0 01-13.3 4.8M4.5 12a7.5 7.5 0 0113.3-4.8M18.2 3.5v4h-4M5.8 20.5v-4h4',
  fold: 'M5 4.5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1v-13a1 1 0 011-1zM9.5 4.5v15M16.5 9.5L14 12l2.5 2.5',
  unfold: 'M5 4.5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1v-13a1 1 0 011-1zM9.5 4.5v15M14 9.5l2.5 2.5-2.5 2.5',
  up: 'M12 19V5.5M6.5 11L12 5.5l5.5 5.5',
  down: 'M12 5v13.5M6.5 13l5.5 5.5 5.5-5.5',
  mail: 'M4 6h16a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM3.5 7l8.5 6 8.5-6',
};
export const Icon = ({ name }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);

// ---------- Pages and cards ----------
/** Heading, notices and content of one page. bare: without a visible heading. */
export function Page({ title, heading = title, bare = false, sub, back, actions, note, error, children }) {
  useEffect(() => { document.title = `${title} · Lohre & Co.`; }, [title]);
  return (
    <>
      {back && <Link className="back" to={back.to}><Icon name="back" />{back.label}</Link>}
      {bare ? <h1 className="sr-only">{heading}</h1> : (
        <header className="top">
          <div className="top-text">
            <h1>{heading}</h1>
            {sub && <p className="sub">{sub}</p>}
          </div>
          {actions && <div className="top-actions">{actions}</div>}
        </header>
      )}
      {note && <Notice kind="done">{note}</Notice>}
      {error && <Notice>{error}</Notice>}
      {children}
    </>
  );
}

/** A page that needs data first. children gets the data; until then the page says so, or what went wrong. */
export const Loaded = ({ query, title, back, bare, children }) => (query.data ? children(query.data) : (
  <Page title={title} back={back} bare={bare} error={query.error?.message}>{!query.error && <p className="sub">Loading…</p>}</Page>
));

export const Card = ({ title, aside, className = '', children }) => (
  <section className={`card ${className}`}>
    {title && <header className="card-head"><h2>{title}</h2>{aside && <span className="card-aside">{aside}</span>}</header>}
    {children}
  </section>
);

export const Notice = ({ kind = 'alert', inline = false, children }) => (
  <p className={`notice${inline ? ' notice-inline' : ''}`} role={kind === 'alert' ? 'alert' : 'status'}>
    <Icon name={kind === 'alert' ? 'alert' : 'check'} /><span>{children}</span>
  </p>
);
export const Empty = ({ children }) => <p className="empty">{children}</p>;

/** Sub-navigation as plain text links; the current one is underlined. items: [{ to, label, active, count }] */
export const Tabs = ({ items }) => (
  <nav className="tabs" aria-label="Sections">
    {items.map((item) => (
      <Link key={item.label} to={item.to} aria-current={item.active ? 'page' : undefined}>
        {item.label}{item.count ? <> <span className="tab-count">{item.count}</span></> : null}
      </Link>
    ))}
  </nav>
);

/** One entry of a list that opens a page. */
export const Row = ({ to, lead, title, meta, text, side }) => (
  <li>
    <Link className="row" to={to}>
      {lead}
      <span className="row-main"><strong>{title}</strong>{meta && <span className="row-meta">{meta}</span>}{text && <span className="row-text">{text}</span>}</span>
      {side && <span className="row-side">{side}</span>}
    </Link>
  </li>
);

/** Status as plain text with a small mark, the way the preview shows "Closed" and "In progress". */
const STATES = { new: ['New', 'dot'], in_progress: ['In progress'], done: ['Done', 'check'], open: ['Open'], closed: ['Closed', 'check'] };
export const State = ({ of, label }) => (
  <span className={`state state-${of}`}>
    {STATES[of][1] === 'check' && <Icon name="check" />}
    {STATES[of][1] === 'dot' && <span className="dot" aria-hidden="true" />}
    {label || STATES[of][0]}
  </span>
);

export const Avatar = ({ name, kind = 'tint' }) => <span className={`avatar avatar-${kind}`} aria-hidden="true">{initials(name)}</span>;
export const FirmAvatar = ({ large = false }) => <img className={`avatar avatar-firm${large ? ' avatar-large' : ''}`} src="/favicon.svg" alt="" width="36" height="36" />;

// ---------- Forms ----------
export const Field = ({ label, hint, ...input }) => (
  <label className="field">{label && <span className="field-label">{label}</span>}
    <input className="input" type="text" {...input} />
    {hint && <span className="field-hint">{hint}</span>}
  </label>
);
export const TextArea = ({ label, hint, ...input }) => (
  <label className="field"><span className="field-label">{label}</span>
    <textarea className="input" rows={4} {...input} />
    {hint && <span className="field-hint">{hint}</span>}
  </label>
);
/** options: [[value, label], ...] */
export const Select = ({ label, hint, options, ...input }) => (
  <label className="field"><span className="field-label">{label}</span>
    <select className="input" {...input}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
    {hint && <span className="field-hint">{hint}</span>}
  </label>
);
export const EmailField = (props) => <Field label="Email" name="email" type="email" required maxLength={254} autoCapitalize="none" spellCheck={false} {...props} />;

/** A button that asks before it does something people might regret. */
export function ConfirmButton({ question, confirm, onConfirm, className = 'btn-text btn-text-quiet', children }) {
  const dialog = useRef(null);
  return (
    <>
      <button className={className} type="button" onClick={() => dialog.current.showModal()}>{children}</button>
      <dialog className="dialog" ref={dialog}>
        <p>{question}</p>
        <div className="form-actions">
          <button className="btn btn-ink" type="button" onClick={() => { dialog.current.close(); onConfirm(); }}>{confirm}</button>
          <button className="btn btn-line" type="button" onClick={() => dialog.current.close()}>Cancel</button>
        </div>
      </dialog>
    </>
  );
}

// ---------- Messages ----------
/** A conversation: messages of the firm on paper, the reader's own on rose. */
export function Thread({ messages, isOwn, className = '' }) {
  const box = useRef(null);
  const last = messages.at(-1)?.id;
  useEffect(() => { box.current.scrollTop = box.current.scrollHeight; }, [last]);
  return (
    <div className={`thread ${className}`} ref={box}>
      {messages.map((message) => {
        const own = isOwn(message);
        const name = own ? 'You' : message.author_name || (message.from_staff ? 'Lohre & Co.' : 'Former contact');
        return (
          <article key={message.id} className={`msg${own ? ' msg-own' : ''}`}>
            {message.from_staff ? <FirmAvatar /> : <Avatar name={message.author_name} />}
            <div className="msg-body">
              <p className="msg-head"><strong>{name}</strong> <span>{brief(message.created_at)}</span></p>
              <p className="bubble">{message.body}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** The field to write a message. send(text) returns undefined when it did not work; the text then stays. */
export function Compose({ send, busy, placeholder = 'Write a message…' }) {
  const id = useId();
  const [text, setText] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (text.trim() && !busy && await send(text)) setText('');
  }
  return (
    <form className="compose" onSubmit={submit}>
      <label className="sr-only" htmlFor={id}>Message</label>
      <textarea className="compose-text" id={id} rows={2} maxLength={4000} placeholder={placeholder} required value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit(event); }} />
      <button className="btn btn-rose" type="submit" disabled={busy}><Icon name="send" />Send</button>
    </form>
  );
}
