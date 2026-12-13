// Inquiries from the contact form of the website.
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { boot, onSubmit, post, remove, useAction, useApi } from '../shared/api.js';
import { Flag } from '../shared/Flag.jsx';
import { COUNTRIES, brief, dateTime, excerpt, firstName, mailto } from '../shared/format.js';
import { Avatar, ConfirmButton, Empty, Icon, Loaded, Notice, Page, Select, TextArea } from '../shared/ui.jsx';
import { Bar, Part } from './parts.jsx';

const STATUS = { new: 'New', in_progress: 'In progress', done: 'Done' };
const VIEWS = {
  open: ['Open', (item) => item.status !== 'done', 'No open inquiries. What people send with the contact form on the website arrives here.'],
  done: ['Done', (item) => item.status === 'done', 'Nothing is marked as done yet.'],
  all: ['All', () => true, 'No inquiries yet. What people send with the contact form on the website arrives here.'],
};
const matches = (item, wanted) => [item.name, item.company, item.email, item.message, COUNTRIES[item.country]].some((value) => value?.toLowerCase().includes(wanted));

export function Inquiries() {
  const [search] = useSearchParams();
  const [text, setText] = useState('');
  const view = Object.hasOwn(VIEWS, search.get('show') || '') ? search.get('show') : 'open';
  const save = useAction((id, status) => post(`/inquiries/${id}`, { status }));
  const [, shown, empty] = VIEWS[view];
  const wanted = text.trim().toLowerCase();
  return (
    <Loaded query={useApi('/inquiries', { every: 30 })} title="Inquiries" bare>
      {({ inquiries }) => {
        const list = inquiries.filter(shown).filter((item) => matches(item, wanted));
        return (
          <Page title="Inquiries" bare>
            <div className="crm-bar">
              <input className="crm-search" type="search" placeholder="Search inquiries" aria-label="Search inquiries" value={text} onChange={(event) => setText(event.target.value)} />
              <div className="crm-actions">
                <nav className="picks" aria-label="Which inquiries">
                  {Object.entries(VIEWS).map(([key, [label, test]]) => {
                    const count = inquiries.filter(test).length;
                    return <Link key={key} to={key === 'open' ? '/inquiries' : `/inquiries?show=${key}`} aria-current={key === view ? 'page' : undefined}>{label}{count > 0 && ` ${count}`}</Link>;
                  })}
                </nav>
                <a className="btn btn-line" href={`${boot.site}/contact/`} target="_blank" rel="noreferrer">Contact form<Icon name="out" /></a>
              </div>
            </div>
            {save.error && <Notice>{save.error}</Notice>}
            {list.length ? (
              <table className="table table-clients table-inquiries">
                <thead><tr><th scope="col">From</th><th scope="col">Message</th><th scope="col">Country</th><th scope="col">Received</th><th scope="col">Status</th><th scope="col">Client</th></tr></thead>
                <tbody>
                  {list.map((item) => (
                    <tr key={item.id} data-new={item.status === 'new' || undefined}>
                      <th scope="row">
                        <span className="cell-client"><Avatar name={item.company || item.name} />
                          <span><Link to={`/inquiries/${item.id}`}>{item.company || item.name}</Link><span className="row-meta">{item.company ? item.name : item.email}</span></span></span>
                      </th>
                      <td className="cell-message">{excerpt(item.message, 160) || <span className="row-meta">No message</span>}</td>
                      <td>{item.country ? <span className="cell-place"><Flag country={item.country} />{COUNTRIES[item.country]}</span> : <span className="row-meta">Not given</span>}</td>
                      <td><span className="row-meta">{brief(item.created_at)}</span></td>
                      <td><select className="input cell-status" aria-label={`Status of ${item.company || item.name}`} value={item.status} disabled={save.busy} onChange={(event) => save.run(item.id, event.target.value)}>
                        {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select></td>
                      <td className="cell-client-link">{item.client_id ? <Link to={`/clients/${item.client_id}`}>{item.client_name}</Link> : <Link to={`/clients/new?inquiry=${item.id}`}>Make a client</Link>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <Empty>{wanted ? 'No inquiry matches this search.' : empty}</Empty>}
          </Page>
        );
      }}
    </Loaded>
  );
}

export function Inquiry() {
  const { id } = useParams();
  return <Loaded query={useApi(`/inquiries/${id}`)} title="Inquiry" bare>{(item) => <Details key={id} item={item} />}</Loaded>;
}

function Details({ item }) {
  const navigate = useNavigate();
  const save = useAction((fields) => post(`/inquiries/${item.id}`, fields), { done: 'Saved.' });
  const erase = useAction(() => remove(`/inquiries/${item.id}`), { onDone: () => navigate('/inquiries', { replace: true }) });
  const answer = mailto(item.email, { subject: 'Your inquiry to Lohre & Co. Financial Group', body: `Hello ${firstName(item.name)},\n\nthank you for your inquiry.\n\n` });
  const facts = [['Name', item.name], ['Company', item.company], ['Email', <a key="email" href={mailto(item.email)}>{item.email}</a>], ['Phone', item.phone], ['Country', COUNTRIES[item.country]], ['Received', dateTime(item.created_at)]];
  return (
    <Page title={item.company || item.name} bare>
      <Bar title={item.company || item.name} back={{ to: '/inquiries', label: 'All inquiries' }}><a className="btn btn-rose" href={answer}><Icon name="mail" />Answer by email</a></Bar>
      {(save.error || erase.error) && <Notice>{save.error || erase.error}</Notice>}
      {save.note && <Notice kind="done">{save.note}</Notice>}
      <div className="dash-sheet">
        <Part title="Message"><p className="prose prose-large">{item.message || 'No message was written.'}</p></Part>
        <Part title="Contact"><dl className="info-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || <span className="info-none">–</span>}</dd></div>)}</dl></Part>
        <Part title="Status">
          <form className="form" onSubmit={onSubmit(save.run)}>
            <div className="form-row">
              <Select label="Status" name="status" defaultValue={item.status} options={Object.entries(STATUS)} hint={item.updated_by_name && `Last changed by ${item.updated_by_name}, ${brief(item.updated_at)}`} />
              <TextArea label="Note for the team" name="note" defaultValue={item.note || ''} maxLength={2000} rows={3} hint="Only the team sees this note." />
            </div>
            <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={save.busy}>Save</button></div>
          </form>
        </Part>
        <Part title="Client">
          {item.client_id ? <p>This inquiry became the client <Link to={`/clients/${item.client_id}`}>{item.client_name}</Link>.</p>
            : <><p>Connect the QuickBooks of this company to make it a client.</p><p><Link className="btn btn-line" to={`/clients/new?inquiry=${item.id}`}>New client</Link></p></>}
        </Part>
        <Part title="Delete">
          <p><ConfirmButton className="btn btn-line" question={`Delete the inquiry of ${item.company || item.name} for good? This cannot be undone.`} confirm="Delete inquiry" onConfirm={erase.run}>Delete inquiry</ConfirmButton></p>
        </Part>
      </div>
    </Page>
  );
}
