// The people of the firm who can sign in to the admin area, and what each of them looks after.
import { useState } from 'react';
import { Link } from 'react-router';
import { onSubmit, post, useAction, useApi } from '../shared/api.js';
import { brief, monthLabel, plural } from '../shared/format.js';
import { useSession } from '../shared/start.jsx';
import { Avatar, ConfirmButton, EmailField, Field, Loaded, Notice, Page } from '../shared/ui.jsx';
import { Bar, LinkPanel, accessOf } from './parts.jsx';

const MANY = 4; // how many clients are named

export default function Team() {
  const { user } = useSession();
  const [link, setLink] = useState(null);
  const [adding, setAdding] = useState(false);
  const add = useAction((fields) => post('/team', fields), { onDone: (result) => { setLink(result.link); setAdding(false); } });
  const renew = useAction((person) => post(`/team/${person.id}/link`), { onDone: (result) => setLink(result.link) });
  const status = useAction((person, value) => post(`/team/${person.id}/status`, { status: value }));
  const problem = add.error || renew.error || status.error;
  return (
    <Loaded query={useApi('/team', { every: 60 })} title="Team" bare>
      {({ people, today }) => (
        <Page title="Team" bare>
          <Bar title="Team">{!adding && <button className="btn btn-rose" type="button" onClick={() => setAdding(true)}>Add colleague</button>}</Bar>
          {problem && <Notice>{problem}</Notice>}
          {(adding || link) && (
            <div className="dash-form">
              {link && <LinkPanel key={link.url} link={link} />}
              {adding && (
                <form className="form" onSubmit={onSubmit(add.run)}>
                  <div className="form-row"><Field label="Name" name="name" required maxLength={120} autoFocus /><EmailField /></div>
                  <p className="field-hint">You get a link to send. With it your colleague chooses a password. Colleagues see all clients and inquiries.</p>
                  <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={add.busy}>Add and create link</button><button className="btn btn-line" type="button" onClick={() => setAdding(false)}>Cancel</button></div>
                </form>
              )}
            </div>
          )}
          <table className="table table-clients table-team">
            <thead><tr><th scope="col">Name</th><th scope="col">Clients</th><th scope="col" className="num">Posted in {monthLabel(today, 'name')}</th><th scope="col" className="num">Months closed</th><th scope="col">Last active</th><th scope="col">Access</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {people.map((person) => {
                const active = person.status === 'active';
                const isMe = person.id === user.id;
                return (
                  <tr key={person.id}>
                    <th scope="row">
                      <span className="cell-client"><Avatar name={person.name} kind={person.is_owner ? 'rose' : 'tint'} />
                        <span><strong>{person.name}</strong><span className="row-meta">{person.is_owner ? 'Owner' : 'Colleague'}{isMe && ', you'}</span></span></span>
                    </th>
                    <td>{person.clients.length ? <>{person.clients.slice(0, MANY).map(({ id, name }, index) => <span key={id}>{index > 0 && ', '}<Link className="plain" to={`/clients/${id}`}>{name}</Link></span>)}{person.clients.length > MANY && ` and ${person.clients.length - MANY} more`}</> : <span className="row-meta">None yet</span>}</td>
                    <td className="num">{person.posted ? plural(person.posted, 'line') : <span className="row-meta">–</span>}</td>
                    <td className="num">{person.closed || <span className="row-meta">–</span>}</td>
                    <td><span className="row-meta">{person.last_seen_at || person.last_login_at ? brief(person.last_seen_at || person.last_login_at) : 'Never'}</span></td>
                    <td><span>{person.email}<span className="row-meta team-access">{active && person.password_set_at ? 'Can sign in' : accessOf(person)}</span></span></td>
                    <td><span className="team-actions">
                      {active && !(person.is_owner && !isMe) && (person.password_set_at ? (
                        <ConfirmButton className="btn-text" question={`Create a link with which ${person.name} can choose a new password?`} confirm="Create link" onConfirm={() => renew.run(person)}>New password link</ConfirmButton>
                      ) : <button className="btn-text" type="button" disabled={renew.busy} onClick={() => renew.run(person)}>New access link</button>)}
                      {!person.is_owner && !isMe && (active ? (
                        <ConfirmButton question={`Disable the access of ${person.name}? They are signed out everywhere.`} confirm="Disable access" onConfirm={() => status.run(person, 'disabled')}>Disable</ConfirmButton>
                      ) : <button className="btn-text" type="button" disabled={status.busy} onClick={() => status.run(person, 'active')}>Enable</button>)}
                    </span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Page>
      )}
    </Loaded>
  );
}
