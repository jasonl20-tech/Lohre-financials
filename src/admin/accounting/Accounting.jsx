// The accounting of one client: the bank to post, line by line, and the documents that were sent. The books themselves
// are in QuickBooks. Everything here is read from there, and everything that is posted, recorded or attached is done there.
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useAction, useApi } from '../../shared/api.js';
import { Icon, Notice, Page } from '../../shared/ui.jsx';
import ClientHead from '../ClientHead.jsx';
import { ConnectButton, useBooks } from '../QuickBooks.jsx';
import { accountingAt } from '../work.jsx';
import Details from './Details.jsx';
import Documents from './Documents.jsx';
import NewEntry from './Entry.jsx';
import Posting, { waitingOf } from './Posting.jsx';
import Sheet from './Sheet.jsx';
import { Books, MonthPicker, Screen } from './parts.jsx';

// page: [component, whether it is about one month]
const PAGES = { '': [Posting, true], documents: [Documents], accounts: [Sheet, true], new: [NewEntry] };
const TABS = { '': 'Bank', documents: 'Documents' };

export default function Accounting() {
  const { id, page = '', item } = useParams();
  const [search] = useSearchParams();
  const path = `/clients/${id}/accounting`;
  const { data, error } = useApi(path, { every: 60 });
  const [told, setTold] = useState(null); // what was done last: { text, undo }
  const [start, setStart] = useState(null);
  const client = data?.client;
  const books = useBooks(id, client?.archived);
  const [View, monthly] = PAGES[page] || PAGES[''];
  if (!data) return <Page title="Accounting" error={error?.message}>{!error && <p className="sub">Loading…</p>}</Page>;

  // Without a month in the address: the first one with something to post, and that one stays while it is worked on
  if (!start) { setStart(waitingOf(data).map((entry) => entry.month).sort()[0] || (client.books.first || client.books.last)?.month || `${data.today.slice(0, 7)}-01`); return null; }
  const asked = `${search.get('month')}-01`;
  const month = /^20\d\d-(0[1-9]|1[0-2])-01$/.test(asked) && asked <= data.today ? asked : start;
  const at = (to, query) => accountingAt(id, to, month, query);
  const bar = told && <Told key={told.text} {...told} close={() => setTold(null)} />;
  const counts = { '': client.unsorted, documents: client.documents };
  const current = PAGES[page] && page !== 'new' && page !== 'accounts' ? page : page === 'new' ? null : '';
  const tabs = data.connection ? Object.entries(TABS).map(([key, label]) => ({ to: at(key), label, active: key === current, count: counts[key] })) : [];
  return (
    <Books value={{ ...data, id, path, month, at, currency: client.currency || client.country, tell: (text, undo) => setTold({ text, undo }) }}>
      <ClientHead client={client} area="Accounting" back={{ to: `/clients/${id}`, label: 'Client page' }} books={books} tabs={tabs} before={monthly && data.connection && <MonthPicker />}>
        {data.connection && !client.archived && <Link className="btn btn-ink" to={at('new/journal')}><Icon name="plus" />New entry</Link>}
      </ClientHead>
      <div className="client-body">
        {books.problem && <Notice>{books.problem}</Notice>}
        {!data.connection ? (
          <Screen title="Accounting" heading="The books are not connected yet">
            <p>The accounting works with the books in QuickBooks.</p>
            {books.data?.configured ? <ConnectButton client={id}>Connect QuickBooks</ConnectButton> : <Link className="btn btn-line" to="/quickbooks">Set up QuickBooks</Link>}
          </Screen>
        ) : <View key={id} item={item} />}
        {search.get('txn') && data.connection ? <Details key={search.get('txn')} txn={search.get('txn')}>{bar}</Details> : bar}
      </div>
    </Books>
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
