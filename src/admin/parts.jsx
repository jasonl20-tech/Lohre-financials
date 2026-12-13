// Parts several admin pages use: the bar on top, the named parts of a page, a fresh access link and the list of people.
import { useState } from 'react';
import { Link } from 'react-router';
import { post, useAction } from '../shared/api.js';
import { dateText, dateTime, firstName, joined, mailto } from '../shared/format.js';
import { Card, ConfirmButton, Icon, Notice } from '../shared/ui.jsx';

/** The bar on top of a page: its name on the left, with the way back if there is one, and its buttons on the right. */
export const Bar = ({ title, back, children }) => (
  <div className="crm-bar dash-bar">
    <p className="dash-title">{back && <Link className="icon-plain" to={back.to} aria-label={back.label} title={back.label}><Icon name="back" /></Link>}{title}</p>
    {children}
  </div>
);

/** One part of a page: its name on the left, its content in the middle, what can be done with it on the right. */
export const Part = ({ id, title, action, children }) => (
  <section className="info-part" id={id}>
    <h2>{title}</h2>
    <div className="info-content">{children}</div>
    <div className="info-action">{action}</div>
  </section>
);

/** An access link is shown once, right after it was created. The database keeps only its fingerprint. */
export function LinkPanel({ link, children }) {
  const [copied, setCopied] = useState(false);
  const first = link.purpose === 'invite';
  const place = link.client ? 'client portal' : 'admin area';
  const subject = first ? `Your access to the Lohre & Co. ${place}` : 'Choose a new password';
  const body = `Hello ${firstName(link.name)},\n\n${first ? `your access to our ${place} is ready. Please choose your password here:` : 'please choose a new password here:'}\n${link.url}\n\nThe link works once and for ${link.days} days.\n\nKind regards\nLohre & Co. Financial Group`;
  return (
    <Card title={`Access link for ${link.name}`} className="card-narrow">
      <p>Send this link to {link.email}. It works once and for {link.days} days, and it is shown only now.</p>
      <div className="copy">
        <input className="input" readOnly value={link.url} aria-label="Access link" onFocus={(event) => event.target.select()} />
        <button className="btn btn-ink" type="button" onClick={() => navigator.clipboard.writeText(link.url).then(() => setCopied(true), () => {})}>
          <Icon name={copied ? 'check' : 'copy'} />{copied ? 'Copied' : 'Copy'}
        </button>
        <a className="btn btn-line" href={mailto(link.email, { subject, body })}><Icon name="mail" />Write email</a>
      </div>
      {children}
    </Card>
  );
}

export const accessOf = (person) => {
  if (person.status !== 'active') return 'Access disabled';
  if (person.last_login_at) return `Last signed in ${dateTime(person.last_login_at)}`;
  if (person.password_set_at) return 'Password set';
  return person.link_until ? `Invited, link works until ${dateText(person.link_until)}` : 'No password yet, needs a new link';
};

/** People with access. path: where their actions live, e.g. "/team". */
export function People({ people, path, locked = () => false, protectedLink = () => false, label = () => '', onLink }) {
  const link = useAction((person) => post(`${path}/${person.id}/link`), { onDone: (result) => onLink(result.link) });
  const status = useAction((person, value) => post(`${path}/${person.id}/status`, { status: value }));
  return (
    <>
      {(link.error || status.error) && <Notice inline>{link.error || status.error}</Notice>}
      <ul className="rows">
        {people.map((person) => (
          <li className="row" key={person.id}>
            <span className="row-main">
              <strong>{person.name}</strong>
              <span className="row-meta">{joined(label(person), person.email)}</span>
              <span className="row-meta">{accessOf(person)}</span>
            </span>
            <span className="row-actions">
              {person.status === 'active' && !protectedLink(person) && (
                person.password_set_at ? (
                  <ConfirmButton className="btn-text" question={`Create a link with which ${person.name} can choose a new password?`} confirm="Create link" onConfirm={() => link.run(person)}>New password link</ConfirmButton>
                ) : <button className="btn-text" type="button" disabled={link.busy} onClick={() => link.run(person)}>New access link</button>
              )}
              {!locked(person) && (person.status === 'active' ? (
                <ConfirmButton question={`Disable the access of ${person.name}? They are signed out everywhere.`} confirm="Disable access" onConfirm={() => status.run(person, 'disabled')}>Disable</ConfirmButton>
              ) : <button className="btn-text" type="button" disabled={status.busy} onClick={() => status.run(person, 'active')}>Enable</button>)}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
