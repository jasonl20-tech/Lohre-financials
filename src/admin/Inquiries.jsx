// Inquiries from the contact form of the website.
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { onSubmit, post, remove, useAction, useApi } from '../shared/api.js';
import { COUNTRIES, brief, dateTime, excerpt, firstName, joined, mailto } from '../shared/format.js';
import { Card, ConfirmButton, Empty, Loaded, Page, Row, Select, State, Tabs, TextArea } from '../shared/ui.jsx';

const VIEWS = {
  open: ['Open', (item) => item.status !== 'done', 'No open inquiries. New ones from the contact form appear here.'],
  done: ['Done', (item) => item.status === 'done', 'Nothing is marked as done yet.'],
  all: ['All', () => true, 'No inquiries yet. They arrive here from the contact form.'],
};

export function Inquiries() {
  const [search] = useSearchParams();
  const view = Object.hasOwn(VIEWS, search.get('show') || '') ? search.get('show') : 'open';
  const query = useApi('/inquiries', { every: 60 });
  const [, shown, empty] = VIEWS[view];
  return (
    <Loaded query={query} title="Inquiries">
      {({ inquiries }) => {
        const list = inquiries.filter(shown);
        return (
          <Page title="Inquiries" sub="Everything people send with the contact form on the website.">
            <Tabs items={Object.entries(VIEWS).map(([key, [label, test]]) => ({
              label, to: key === 'open' ? '/inquiries' : `/inquiries?show=${key}`, active: key === view, count: key === 'open' ? inquiries.filter(test).length : 0,
            }))} />
            <Card>
              {list.length ? (
                <ul className="rows">
                  {list.map((item) => (
                    <Row key={item.id} to={`/inquiries/${item.id}`} title={item.company || item.name}
                      meta={joined(item.company && item.name, COUNTRIES[item.country])} text={excerpt(item.message)}
                      side={<><State of={item.status} /><span className="row-meta">{brief(item.created_at)}</span></>} />
                  ))}
                </ul>
              ) : <Empty>{empty}</Empty>}
            </Card>
          </Page>
        );
      }}
    </Loaded>
  );
}

export function Inquiry() {
  const { id } = useParams();
  const query = useApi(`/inquiries/${id}`);
  const back = { to: '/inquiries', label: 'All inquiries' };
  return <Loaded query={query} title="Inquiry" back={back}>{(item) => <Details key={id} item={item} back={back} />}</Loaded>;
}

function Details({ item, back }) {
  const navigate = useNavigate();
  const save = useAction((fields) => post(`/inquiries/${item.id}`, fields), { done: 'Saved.' });
  const erase = useAction(() => remove(`/inquiries/${item.id}`), { onDone: () => navigate('/inquiries', { replace: true }) });
  const answer = mailto(item.email, { subject: 'Your inquiry to Lohre & Co. Financial Group', body: `Hello ${firstName(item.name)},\n\nthank you for your inquiry.\n\n` });
  return (
    <Page title={item.company || item.name} sub={joined(item.company && item.name, `received ${dateTime(item.created_at)}`)} back={back}
      note={save.note} error={save.error || erase.error}
      actions={<a className="btn btn-rose" href={answer}>Answer by email</a>}>
      <div className="grid grid-main">
        <div className="stack">
          <Card title="Message"><p className="prose">{item.message || 'No message was written.'}</p></Card>
          <Card title="Contact">
            <dl className="facts">
              <div><dt>Name</dt><dd>{item.name}</dd></div>
              {item.company && <div><dt>Company</dt><dd>{item.company}</dd></div>}
              <div><dt>Email</dt><dd><a href={mailto(item.email)}>{item.email}</a></dd></div>
              {item.phone && <div><dt>Phone</dt><dd>{item.phone}</dd></div>}
              <div><dt>Country</dt><dd>{COUNTRIES[item.country] || 'Not given'}</dd></div>
            </dl>
          </Card>
        </div>
        <div className="stack">
          <Card title="Status" aside={item.updated_by_name && `${item.updated_by_name}, ${brief(item.updated_at)}`}>
            <form className="form" onSubmit={onSubmit(save.run)}>
              <Select label="Status" name="status" defaultValue={item.status} options={[['new', 'New'], ['in_progress', 'In progress'], ['done', 'Done']]} />
              <TextArea label="Note for the team" name="note" defaultValue={item.note || ''} maxLength={2000} hint="Only the team sees this note." />
              <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={save.busy}>Save</button></div>
            </form>
          </Card>
          <Card title="Client">
            {item.client_id ? <p>This inquiry became the client <Link to={`/clients/${item.client_id}`}>{item.client_name}</Link>.</p> : (
              <>
                <p>Connect this company’s QuickBooks and make it a client.</p>
                <p><Link className="btn btn-line" to={`/clients/new?inquiry=${item.id}`}>New client</Link></p>
              </>
            )}
          </Card>
          <p><ConfirmButton question={`Delete the inquiry of ${item.company || item.name} for good? This cannot be undone.`} confirm="Delete inquiry" onConfirm={erase.run}>Delete inquiry</ConfirmButton></p>
        </div>
      </div>
    </Page>
  );
}
