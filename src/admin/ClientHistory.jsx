// What happened with a client, the latest first: messages, closed months, changes, sign-ins, notes and tasks.
import { useState } from 'react';
import { useApi } from '../shared/api.js';
import { brief, excerpt, monthLabel, plural } from '../shared/format.js';
import { Card, Empty, Icon } from '../shared/ui.jsx';

// kind: [part of the history, icon, text]. The overview shows the same events for all clients.
export const KINDS = {
  message: ['messages', 'message', ({ who, text }) => <><strong>{who || 'Former contact'}</strong> wrote: {excerpt(text, 200)}</>],
  month_closed: ['books', 'book', ({ text }) => <strong>{monthLabel(text)} closed</strong>],
  month_opened: ['books', 'book', ({ text }) => <strong>{monthLabel(text)} opened again</strong>],
  category_set: ['books', 'list', ({ text, count }) => (count === 1 ? <><strong>Posted</strong>{text && `: ${text}`}</> : <strong>{plural(count, 'bank line')} posted</strong>)],
  text_set: ['books', 'list', ({ text, count }) => (count === 1 ? <><strong>Text changed</strong>{text && `, ${text}`}</> : <strong>{plural(count, 'text')} changed</strong>)],
  entry_added: ['books', 'plus', ({ text, count }) => (count === 1 ? <><strong>Recorded</strong>{text && `: ${text}`}</> : <strong>{plural(count, 'entry', 'entries')} recorded</strong>)],
  entry_removed: ['books', 'plus', ({ text, count }) => (count === 1 ? <><strong>Taken back</strong>{text && `: ${text}`}</> : <strong>{plural(count, 'entry', 'entries')} taken back</strong>)],
  document_sent: ['books', 'clip', ({ who, text, count }) => <><strong>{who || 'Somebody'}</strong> sent {count === 1 ? text || 'a document' : plural(count, 'document')}</>],
  quickbooks_connected: ['books', 'link', () => <strong>QuickBooks connected</strong>],
  quickbooks_disconnected: ['books', 'link', () => <strong>QuickBooks disconnected</strong>],
  sign_in: ['portal', 'users', ({ who }) => <><strong>{who}</strong> signed in to the portal</>],
  person_added: ['portal', 'users', ({ person }) => <><strong>{person || 'A person'}</strong> was given access to the portal</>],
  link_created: ['portal', 'users', ({ person }) => <>New access link for <strong>{person || 'a person'}</strong></>],
  password_set: ['portal', 'users', ({ who, person }) => <><strong>{who || person || 'A person'}</strong> chose a password</>],
  access_disabled: ['portal', 'users', ({ person }) => <>Access of <strong>{person || 'a person'}</strong> disabled</>],
  access_enabled: ['portal', 'users', ({ person }) => <>Access of <strong>{person || 'a person'}</strong> enabled again</>],
  note: ['notes', 'note', ({ text }) => <><strong>Note</strong>: {excerpt(text, 200)}</>],
  task_done: ['notes', 'check', ({ text }) => <><strong>Done</strong>: {text}</>],
  client_created: ['data', 'building', () => <strong>Client created</strong>],
  client_updated: ['data', 'building', () => <strong>Client data changed</strong>],
  client_archived: ['data', 'building', () => <strong>Client archived</strong>],
  client_restored: ['data', 'building', () => <strong>Client restored</strong>],
  inquiry: ['messages', 'inbox', ({ person, text }) => <><strong>Inquiry of {person}</strong>: {excerpt(text, 200)}</>],
};
const PARTS = { messages: 'Messages', books: 'Books', portal: 'Portal', notes: 'Notes and tasks', data: 'Client data' };

/** The events of a client as a list. The author stands below when it is one of us. */
export const Events = ({ events }) => (
  <ul className="events">
    {events.map((event, index) => {
      const [, icon, words] = KINDS[event.kind];
      return (
        <li key={index}>
          <Icon name={icon} />
          <p>{words(event)}</p>
          <span className="row-meta">{brief(event.at)}{event.who && !event.by_client && event.kind !== 'message' && `, ${event.who}`}</span>
        </li>
      );
    })}
  </ul>
);

export default function History({ client }) {
  const { data, error } = useApi(`/clients/${client.id}/history`);
  const [part, setPart] = useState('');
  const events = (data?.events || []).filter((event) => !part || KINDS[event.kind][0] === part);
  return (
    <Card title="History" className="card-narrow" aside={(
      <select className="select-plain" aria-label="Part of the history" value={part} onChange={(event) => setPart(event.target.value)}>
        <option value="">Everything</option>
        {Object.entries(PARTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    )}>
      {events.length ? <Events events={events} /> : <Empty>{error ? error.message : data ? 'Nothing here yet.' : 'Loading…'}</Empty>}
    </Card>
  );
}
