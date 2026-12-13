// The page of one client: a coloured bar with its name, the ways into its books and the sections, and below it one
// section. What stands in its books comes from QuickBooks; working on them has its own pages (accounting/).
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { useApi } from '../shared/api.js';
import { Loaded, Notice } from '../shared/ui.jsx';
import Chat from './ClientChat.jsx';
import Financials, { PARTS } from './ClientFinancials.jsx';
import ClientHead, { IconButton } from './ClientHead.jsx';
import History from './ClientHistory.jsx';
import Info, { PLACES } from './ClientInfo.jsx';
import Overview from './ClientOverview.jsx';
import Reports from './ClientReports.jsx';
import { ConnectResult, useBooks } from './QuickBooks.jsx';
import { Told } from './accounting/Accounting.jsx';
import Details from './accounting/Details.jsx';
import { Books } from './accounting/parts.jsx';
import { accountingAt } from './work.jsx';

const TABS = { overview: ['Overview', Overview], financials: ['Financials', Financials], reports: ['Reports', Reports], messages: ['Messages', Chat], info: ['Client info', Info] };
const FROM_BOOKS = ['financials', 'reports']; // tabs that only a connected client has
/** The tab an address belongs to: "sales" is a part of the financials, "billing" a place in the client info. */
const tabOf = (section) => (PARTS[section] ? 'financials' : PLACES.includes(section) ? 'info' : section === 'history' ? 'overview' : section);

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
  const tabs = Object.entries(TABS).filter(([key]) => client.quickbooks || !FROM_BOOKS.includes(key));
  const tab = tabs.some(([key]) => key === tabOf(section)) ? tabOf(section) : 'overview';
  const [label, View] = section === 'history' ? ['History', History] : TABS[tab];
  useEffect(() => { document.title = `${client.name}, ${label} · Lohre & Co.`; }, [client.name, label]);
  const path = `/clients/${id}/accounting`;
  const txn = search.get('txn');
  const questions = useApi(path, { enabled: Boolean(txn && connection) }).data?.questions || [];
  const bar = told && <Told key={told.text} {...told} close={() => setTold(null)} />;
  return (
    <>
      <ClientHead client={client} books={books} back={{ to: '/clients', label: 'All clients' }}
        tabs={tabs.map(([key, [name]]) => ({ to: `/clients/${id}${key === 'overview' ? '' : `/${key}`}`, label: name, active: key === tab, count: key === 'messages' ? client.unanswered : 0 }))}>
        {!client.archived_at && <IconButton icon="book" to={accountingAt(id)} label="Accounting" />}
      </ClientHead>
      <div className="client-body">
        {client.archived_at && <Notice>This client is archived. Nobody of this company can sign in.</Notice>}
        <ConnectResult />
        {books.problem && <Notice>{books.problem}</Notice>}
        <Books value={{ id, path, client, connection, questions, tell: (text, undo) => setTold({ text, undo }) }}>
          <View client={client} books={books} section={section} />
          {txn && connection ? <Details key={txn} txn={txn}>{bar}</Details> : bar}
        </Books>
      </div>
    </>
  );
}
