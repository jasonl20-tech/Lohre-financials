// The page of one client: a coloured bar with its name and the sections, and below it the whole width for one section.
// What stands in its books comes from QuickBooks; working on them has its own pages (accounting/).
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { onSubmit, post, useAction, useApi } from '../shared/api.js';
import { Flag } from '../shared/Flag.jsx';
import { COUNTRIES, STAGES, brief, joined } from '../shared/format.js';
import { Avatar, Card, ConfirmButton, EmailField, Empty, Field, Icon, Loaded, Notice, Tabs } from '../shared/ui.jsx';
import { Purchases, Reports, Sales, Transactions } from './ClientBooks.jsx';
import Chat from './ClientChat.jsx';
import History from './ClientHistory.jsx';
import Invoices from './ClientInvoices.jsx';
import Overview, { Notes } from './ClientOverview.jsx';
import { ConnectResult, ConnectionCard, useBooks } from './QuickBooks.jsx';
import { Told } from './accounting/Accounting.jsx';
import Details from './accounting/Details.jsx';
import { Books } from './accounting/parts.jsx';
import { CompanyForm, LinkPanel, People } from './parts.jsx';
import { ToQuickBooks, accountingAt } from './work.jsx';

const SECTIONS = {
  overview: ['Overview', Overview], transactions: ['Transactions', Transactions], sales: ['Sales', Sales], purchases: ['Purchases', Purchases], reports: ['Reports', Reports],
  messages: ['Messages', Messages], history: ['History', History], invoices: ['Our invoices', Invoices], data: ['Client data', Data], access: ['Portal access', Access],
};
const FROM_BOOKS = ['transactions', 'sales', 'purchases', 'reports']; // sections that only a connected client has

export default function Client() {
  const { id } = useParams();
  return <Loaded query={useApi(`/clients/${id}`, { every: 60 })} title="Client" back={{ to: '/clients', label: 'All clients' }}>{(client) => <Record key={id} client={client} />}</Loaded>;
}

function Record({ client }) {
  const { id } = client;
  const { section = 'overview' } = useParams();
  const [search] = useSearchParams();
  const [told, setTold] = useState(null); // what was done last: { text, undo }
  const books = useBooks(id, client.archived_at);
  const connection = books.data?.connection;
  const sections = Object.entries(SECTIONS).filter(([key]) => client.quickbooks || !FROM_BOOKS.includes(key));
  const [label, View] = sections.find(([key]) => key === section)?.[1] || SECTIONS.overview;
  useEffect(() => { document.title = `${client.name}, ${label} · Lohre & Co.`; }, [client.name, label]);
  const path = `/clients/${id}/accounting`;
  const txn = search.get('txn');
  const questions = useApi(path, { enabled: Boolean(txn && connection) }).data?.questions || [];
  const bar = told && <Told key={told.text} {...told} close={() => setTold(null)} />;
  return (
    <>
      <header className="client-head">
        <div className="client-top">
          <Link className="client-back" to="/clients" aria-label="All clients" title="All clients"><Icon name="back" /></Link>
          {client.picture ? <img className="avatar avatar-picture" src={`/api/clients/${id}/picture?v=${client.picture}`} alt="" /> : <Avatar name={client.name} />}
          <div className="client-name">
            <h1>{client.name}</h1>
            <p><Flag country={client.country} />{joined(client.location, COUNTRIES[client.country], STAGES[client.stage], client.is_firm && 'Our own company', client.manager ? `Account manager ${client.manager}` : 'No account manager yet')}</p>
          </div>
          <div className="client-actions">
            {connection && <button className="client-sync" type="button" disabled={books.reading || connection.status !== 'connected'} onClick={books.readAll} title="Read everything again">{books.reading || !connection.synced_at ? 'Reading from QuickBooks…' : `Synced ${brief(connection.synced_at)}`}</button>}
            <ToQuickBooks connection={connection} path="homepage" className="btn btn-line">QuickBooks</ToQuickBooks>
            {!client.archived_at && <Link className="btn btn-ink" to={accountingAt(id)}>Open accounting</Link>}
          </div>
        </div>
        <Tabs items={sections.map(([key, [name]]) => ({ to: `/clients/${id}${key === 'overview' ? '' : `/${key}`}`, label: name, active: name === label, count: key === 'messages' ? client.unanswered : 0 }))} />
      </header>
      <div className="client-body">
        {client.archived_at && <Notice>This client is archived. Nobody of this company can sign in.</Notice>}
        <ConnectResult />
        {books.problem && <Notice>{books.problem}</Notice>}
        <Books value={{ id, path, client, connection, questions, tell: (text, undo) => setTold({ text, undo }) }}>
          <View client={client} books={books} />
          {txn && connection ? <Details key={txn} txn={txn}>{bar}</Details> : bar}
        </Books>
      </div>
    </>
  );
}

// ---------- Messages ----------
function Messages({ client }) {
  return <div className="grid grid-client"><Chat client={client} /><Notes client={client} /></div>;
}

// ---------- Client data ----------
function Data({ client, books }) {
  const save = useAction((fields) => post(`/clients/${client.id}`, fields), { done: 'The client data is saved.', onDone: () => window.scrollTo(0, 0) });
  useEffect(() => { if (save.error) window.scrollTo(0, 0); }, [save.error]);
  return (
    <>
      {save.note && <Notice kind="done">{save.note}</Notice>}
      {save.error && <Notice>{save.error}</Notice>}
      <CompanyForm company={client} onSave={save.run} busy={save.busy} />
      <ConnectionCard client={client} books={books} />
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
