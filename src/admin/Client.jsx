// The page of one client: everything the firm needs to know about it. The bookkeeping itself has its own pages
// (accounting/), which the button in the header opens.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { onSubmit, post, useAction, useApi } from '../shared/api.js';
import { COUNTRIES, STAGES, joined } from '../shared/format.js';
import { Card, ConfirmButton, EmailField, Empty, Field, Loaded, Notice, Page, Tabs } from '../shared/ui.jsx';
import Chat from './ClientChat.jsx';
import History from './ClientHistory.jsx';
import Invoices from './ClientInvoices.jsx';
import Overview from './ClientOverview.jsx';
import { ConnectResult } from './QuickBooks.jsx';
import { CompanyForm, LinkPanel, People } from './parts.jsx';
import { accountingAt } from './work.jsx';

const SECTIONS = {
  overview: ['Overview', Overview], messages: ['Messages', Chat], invoices: ['Invoices', Invoices],
  history: ['History', History], data: ['Client data', Data], access: ['Portal access', Access],
};

export default function Client() {
  const { id, section = 'overview' } = useParams();
  const query = useApi(`/clients/${id}`, { every: 60 });
  const back = { to: '/clients', label: 'All clients' };
  const View = (SECTIONS[section] || SECTIONS.overview)[1];
  return (
    <Loaded query={query} title="Client" back={back}>
      {(client) => (
        <Page title={client.name} back={back}
          sub={joined(client.is_firm && 'Our own company', STAGES[client.stage], client.location, COUNTRIES[client.country], client.manager ? `Account manager ${client.manager}` : 'No account manager yet')}
          actions={!client.archived_at && <Link className="btn btn-rose" to={accountingAt(id)}>Open accounting</Link>}>
          {client.archived_at && <Notice>This client is archived. Nobody of this company can sign in.</Notice>}
          <ConnectResult />
          <Tabs items={Object.entries(SECTIONS).map(([key, [label]]) => ({
            to: `/clients/${id}${key === 'overview' ? '' : `/${key}`}`, label, active: section === key, count: key === 'messages' ? client.unanswered : 0,
          }))} />
          <View key={id} client={client} />
        </Page>
      )}
    </Loaded>
  );
}

// ---------- Client data ----------
function Data({ client }) {
  const save = useAction((fields) => post(`/clients/${client.id}`, fields), { done: 'The client data is saved.', onDone: () => window.scrollTo(0, 0) });
  useEffect(() => { if (save.error) window.scrollTo(0, 0); }, [save.error]);
  return (
    <>
      {save.note && <Notice kind="done">{save.note}</Notice>}
      {save.error && <Notice>{save.error}</Notice>}
      <CompanyForm company={client} onSave={save.run} busy={save.busy} />
    </>
  );
}

// ---------- Portal access ----------
function Access({ client }) {
  const path = `/clients/${client.id}`;
  const [link, setLink] = useState(null);
  const add = useAction((fields) => post(`${path}/people`, fields), { onDone: (result, _, form) => { setLink(result.link); form.reset(); } });
  const archive = useAction((archived) => post(`${path}/archive`, { archived }));
  const archived = Boolean(client.archived_at);
  return (
    <>
      {(add.error || archive.error) && <Notice>{add.error || archive.error}</Notice>}
      {link && <div className="grid"><LinkPanel key={link.url} link={link} /></div>}
      <div className="grid grid-2">
        <Card title="People with access">
          {client.people.length ? <People people={client.people} path={`${path}/people`} onLink={setLink} protectedLink={() => archived} /> : <Empty>Nobody of this company can sign in yet.</Empty>}
        </Card>
        <div className="stack">
          {!archived && (
            <Card title="Add a person">
              <form className="form" onSubmit={onSubmit(add.run)}>
                <div className="form-row"><Field label="Name" name="name" required maxLength={120} /><EmailField /></div>
                <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={add.busy}>Add and create link</button></div>
              </form>
            </Card>
          )}
          <p>
            {archived ? <button className="btn btn-line" type="button" disabled={archive.busy} onClick={() => archive.run(false)}>Restore client</button> : (
              <ConfirmButton question={`Archive ${client.name}? Its people are signed out and cannot sign in any more. Books and messages stay, and you can restore the client at any time.`}
                confirm="Archive client" onConfirm={() => archive.run(true)}>Archive client</ConfirmButton>
            )}
          </p>
        </div>
      </div>
    </>
  );
}
