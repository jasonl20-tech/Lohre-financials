// The accounting of one client: a dashboard of its own, in which its books are worked on. The books themselves are in
// QuickBooks. Everything here is read from there, and everything that is recorded, sorted or attached is done there.
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useAction, useApi } from '../../shared/api.js';
import { Frame } from '../../shared/start.jsx';
import { Card, Icon, Notice, Page } from '../../shared/ui.jsx';
import { ConnectButton, useBooks } from '../QuickBooks.jsx';
import { accountingAt } from '../work.jsx';
import Accounts from './Accounts.jsx';
import Details from './Details.jsx';
import Documents from './Documents.jsx';
import NewEntry from './Entry.jsx';
import Overview from './Overview.jsx';
import Reports from './Reports.jsx';
import Sort from './Sort.jsx';
import { Books } from './parts.jsx';

// page: [component, name and icon in the sidebar]. Some have pages below them, such as the sheet of one account.
const PAGES = {
  '': [Overview, 'Overview', 'calendar'],
  accounts: [Accounts, 'Accounts', 'bank'],
  sort: [Sort, 'To sort', 'list'],
  documents: [Documents, 'Invoices and bills', 'invoice'],
  reports: [Reports, 'Reports', 'report'],
  new: [NewEntry],
};

export default function Accounting() {
  const { id, page = '', item } = useParams();
  const [search] = useSearchParams();
  const path = `/clients/${id}/accounting`;
  const { data, error } = useApi(path, { every: 60 });
  const [told, setTold] = useState(null); // what was done last: { text, undo }
  const client = data?.client;
  const books = useBooks(id, client?.archived);
  const [View] = PAGES[page] || PAGES[''];

  // Without a month in the address: the first one that waits to be closed
  const asked = `${search.get('month')}-01`;
  const isMonth = /^20\d\d-(0[1-9]|1[0-2])-01$/.test(asked) && data && asked <= data.today && (page || client.months.some((entry) => entry.month === asked));
  const month = isMonth ? asked : client && ((client.books.first || client.books.last || client.months[0])?.month || `${data.today.slice(0, 7)}-01`);
  const at = (to, query) => accountingAt(id, to, month, query);
  const bar = told && <Told key={told.text} {...told} close={() => setTold(null)} />;
  const counts = { sort: [data?.connection?.work?.unsorted?.count, 'without a category'], documents: [client?.documents, 'to assign'] };

  const head = (
    <div className="side-client">
      <Link className="side-back" to={`/clients/${id}`}><Icon name="back" />Client page</Link>
      <p className="side-title">{client?.name}</p>
      <p className="side-sub">Accounting</p>
    </div>
  );
  const nav = Object.entries(PAGES).filter(([, [, label]]) => label).map(([key, [, label, icon]]) => ({ to: at(key), label, icon, end: !key, count: counts[key]?.[0] || 0, unit: counts[key]?.[1] }));
  return (
    <Frame head={head} nav={nav} className="is-books">
      {!data ? <Page title="Accounting" error={error?.message}>{!error && <p className="sub">Loading…</p>}</Page>
        : page && !data.connection ? (
          <Page title={`Accounting, ${client.name}`} heading="Accounting">
            <Card className="card-narrow">
              <p>This page works with the books in QuickBooks. {client.name} is not connected yet.</p>
              {books.data?.configured ? <ConnectButton client={id}>Connect QuickBooks</ConnectButton> : <Link className="btn btn-line" to="/quickbooks">Set up QuickBooks</Link>}
            </Card>
          </Page>
        ) : (
          <Books value={{ ...data, id, path, month, at, currency: client.currency || client.country, tell: (text, undo) => setTold({ text, undo }) }}>
            {books.problem && <Notice>{books.problem}</Notice>}
            <View key={id} item={item} />
            {search.get('txn') ? <Details key={search.get('txn')} txn={search.get('txn')}>{bar}</Details> : bar}
          </Books>
        )}
    </Frame>
  );
}

/** What was just done, at the bottom of the screen, with the way to take it back. */
export function Told({ text, undo, close }) {
  const back = useAction(undo, { onDone: close });
  return (
    <div className="told" role="status">
      <span>{back.error || text}</span>
      {undo && <button type="button" disabled={back.busy} onClick={() => back.run()}>{back.busy ? 'Taking back…' : 'Undo'}</button>}
      <button type="button" aria-label="Close" onClick={close}><Icon name="close" /></button>
    </div>
  );
}
