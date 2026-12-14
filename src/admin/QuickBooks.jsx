// QuickBooks in the admin area: connecting a company, how fresh the copy of its books is, and the list of all
// connected companies. What is read from QuickBooks is for the team only. A client sees its closed months.
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { post, useAction, useApi } from '../shared/api.js';
import { Flag } from '../shared/Flag.jsx';
import { BASES, COUNTRIES, brief, joined } from '../shared/format.js';
import { Avatar, Card, ConfirmButton, Empty, Icon, Loaded, Notice, Page } from '../shared/ui.jsx';
import { Bar, Part } from './parts.jsx';
import { ToQuickBooks } from './work.jsx';

const APP = 'https://developer.intuit.com/app/developer/dashboard';
const TERMS = 'https://developer.intuit.com/app/developer/qbo/docs/legal-agreements/intuit-terms-of-service-for-intuit-developer-services';

const PROBLEMS = {
  reconnect: 'QuickBooks no longer accepts the connection. Please connect the company again.',
  busy: 'QuickBooks was busy. The figures are read again later.',
  failed: 'The figures could not be read from QuickBooks. Please try again.',
};

// What came out of an approval at Intuit; the server adds it to the address (functions/_app/quickbooks.js)
const RESULTS = {
  connected: ['done', 'QuickBooks is connected. The figures are being read.'],
  existing: ['done', 'This QuickBooks company already belongs to this client. Its connection was renewed.'],
  declined: ['alert', 'The access was not approved at Intuit. Nothing was connected.'],
  expired: ['alert', 'The connection took too long or was started in another browser. Please start it again.'],
  different: ['alert', 'This client is already connected to another QuickBooks company. Disconnect that one first.'],
  country: ['alert', 'The company is not in the US, the UK or the UAE. Nothing was connected.'],
  failed: ['alert', 'The connection did not work. Please try again.'],
};
export function ConnectResult() {
  const [search, setSearch] = useSearchParams();
  const [result] = useState(() => RESULTS[search.get('result')]);
  const inAddress = search.has('result');
  // Reloading the page must not show the message again
  useEffect(() => { if (inAddress) setSearch((now) => { now.delete('result'); return now; }, { replace: true }); }, [inAddress, setSearch]);
  return result ? <Notice kind={result[0]}>{result[1]}</Notice> : null;
}

/** Opens the approval page of Intuit in this tab. client: whom to connect; without it, the client is created, from an inquiry if one is given. */
export function ConnectButton({ client, inquiry, className = 'btn btn-rose', children }) {
  const start = useAction(() => post('/quickbooks/connect', { client, inquiry }), { onDone: ({ url }) => window.location.assign(url) });
  return (
    <>
      <button className={className} type="button" disabled={start.busy} onClick={() => start.run()}>{children}</button>
      {start.error && <Notice inline>{start.error}</Notice>}
    </>
  );
}

/**
 * The copy of one client's books, kept in step while a page of the client is open: every minute the server asks
 * QuickBooks whether anything changed, and reads it anew if so.
 */
export function useBooks(id, archived) {
  const path = `/clients/${id}/quickbooks`;
  const client = useQueryClient();
  const { data, error } = useApi(path, { every: 30 });
  // Everything on the screen is asked for again only when something has changed in QuickBooks
  const sync = useAction((all) => post(`${path}/sync`, { all }), { refresh: [path], onDone: ({ changed }, all) => { if (changed || all) client.invalidateQueries(); } });
  const { configured, connection } = data || {};
  const due = Boolean((configured || connection?.environment === 'sample') && connection?.status === 'connected' && connection.stale && !connection.running && !archived);
  const { run } = sync;
  useEffect(() => { if (due) run(false); }, [due]); // eslint-disable-line react-hooks/exhaustive-deps
  return { data, error, readAll: () => run(true), reading: sync.busy || Boolean(connection?.running), problem: sync.error || PROBLEMS[connection?.sync_error] };
}

/** Where the figures come from and how fresh they are; or the way to connect the client. */
export function ConnectionCard({ client, books }) {
  const { data, error, reading, problem, readAll } = books;
  const drop = useAction(() => post(`/clients/${client.id}/quickbooks/disconnect`));
  const { configured, connection } = data || {};
  if (!data) return <Card title="QuickBooks">{error ? <Notice inline>{error.message}</Notice> : <Empty>Loading…</Empty>}</Card>;
  if (!connection) {
    return (
      <Card title="QuickBooks">
        <p>Connect the QuickBooks Online company of {client.name}. Its details fill in here, and the accounting then works with its books.</p>
        {configured ? !client.archived_at && <ConnectButton client={client.id}>Connect to QuickBooks</ConnectButton> : <NotSetUp />}
      </Card>
    );
  }
  const { company, environment } = connection;
  const sample = environment === 'sample';
  return (
    <Card title="QuickBooks" aside={sample ? 'Invented books' : connection.synced_at ? `Synced ${brief(connection.synced_at)}` : 'Reading…'}>
      {(problem || drop.error) && <Notice inline>{problem || drop.error}</Notice>}
      <p>{sample ? 'A test client. You can try everything, nothing reaches QuickBooks.' : joined(company?.name, company?.currency, company?.basis && `${BASES[company.basis]} method`, environment === 'sandbox' && 'Test company of Intuit')}</p>
      {(configured || !sample) && <div className="card-actions">
        {sample || connection.status === 'expired' ? configured && <ConnectButton client={client.id}>{sample ? 'Connect a real company' : 'Connect again'}</ConnectButton>
          : <button className="btn btn-line" type="button" disabled={reading || !configured} onClick={readAll}>{reading ? 'Reading…' : 'Read everything again'}</button>}
        {!sample && (
          <ConfirmButton question={`Disconnect QuickBooks from ${client.name}? The copied figures are deleted here. The books in QuickBooks and the closed months stay as they are.`}
            confirm="Disconnect" onConfirm={() => drop.run()}>Disconnect from QuickBooks</ConfirmButton>
        )}
      </div>}
    </Card>
  );
}

const NotSetUp = () => <p className="card-note">This needs the Intuit app of the firm first. <Link to="/quickbooks">See what is missing</Link></p>;

/** The page "QuickBooks": all connected companies, and the state of the app at Intuit. */
export function QuickBooks() {
  return (
    <Loaded query={useApi('/quickbooks', { every: 60 })} title="QuickBooks" bare>
      {({ configured, environment, returnAddress, notices, connections }) => (
        <Page title="QuickBooks" bare>
          <Bar title="QuickBooks"><Link className="btn btn-rose" to="/clients/new">New client</Link></Bar>
          <ConnectResult />
          {connections.length ? (
            <table className="table table-clients">
              <thead><tr><th scope="col">Company</th><th scope="col">Country</th><th scope="col">Currency</th><th scope="col">Method</th><th scope="col">Last read</th><th scope="col">State</th><th scope="col"><span className="sr-only">In QuickBooks</span></th></tr></thead>
              <tbody>{connections.map((item) => <Company key={item.client_id} item={item} />)}</tbody>
            </table>
          ) : <Empty>No company is connected yet. “New client” says how to connect one.</Empty>}
          <div className="dash-sheet">
            {configured && environment === 'sandbox' && (
              <Part title="Real clients" action={<a className="out" href={APP} target="_blank" rel="noreferrer">Open our app<Icon name="out" /></a>}>
                <p>At the moment only Intuit’s test companies can be connected. Before the first real client, Intuit has to release our app. In the app, under “Keys and credentials”, choose “Production” and fill in the questionnaire. Then the new keys go on the server.</p>
                <p>Intuit’s <a href={TERMS} target="_blank" rel="noreferrer">terms</a> offer this to firms in the US, the UK, Canada and Australia. Ask Intuit first if the firm is in another country.</p>
              </Part>
            )}
            {!configured && (
              <Part title="Set up the connection">
                <p>The server does not have the keys of an Intuit app yet. Once, the owner does this:</p>
                <ol className="steps">
                  <li>Sign in at <a href={APP} target="_blank" rel="noreferrer">developer.intuit.com</a> and create an app with the scope “Accounting”.</li>
                  <li>Under “Keys &amp; OAuth”, add this redirect URI exactly as it stands here:<input className="input" readOnly value={returnAddress} aria-label="Redirect URI" onFocus={(event) => event.target.select()} /></li>
                  <li>Store the client ID and the client secret on the server as QBO_CLIENT_ID and QBO_CLIENT_SECRET.</li>
                </ol>
              </Part>
            )}
            {configured && !notices.configured && notices.address && (
              <Part title="Changes at once">
                <p>Changes in QuickBooks arrive here within minutes while somebody works in the admin area. With “Webhooks” in the Intuit app they arrive at once, at any time. Enter this endpoint URL there and store the verifier token on the server as QBO_WEBHOOK_TOKEN:</p>
                <input className="input" readOnly value={notices.address} aria-label="Endpoint URL" onFocus={(event) => event.target.select()} />
              </Part>
            )}
          </div>
        </Page>
      )}
    </Loaded>
  );
}

const KINDS = { sandbox: 'Test company of Intuit', sample: 'Test client with invented books' };

function Company({ item }) {
  const { company } = item;
  return (
    <tr>
      <th scope="row">
        <span className="cell-client"><Avatar name={item.name} />
          <span><Link to={`/clients/${item.client_id}`}>{item.name}</Link><span className="row-meta">{joined(item.archived && 'Archived', KINDS[item.environment]) || company?.name}</span></span></span>
      </th>
      <td>{item.country && <span className="cell-place"><Flag country={item.country} />{COUNTRIES[item.country]}</span>}</td>
      <td>{company?.currency}</td>
      <td>{BASES[company?.basis]}</td>
      <td><span className="row-meta">{item.synced_at ? brief(item.synced_at) : 'Not yet'}</span></td>
      <td>{item.sync_error || item.status === 'expired' ? <span className="late">{PROBLEMS[item.sync_error] || PROBLEMS.reconnect}</span> : item.environment === 'sample' ? <span className="row-meta">Not in QuickBooks</span> : <span className="cell-ok"><Icon name="check" />Connected</span>}</td>
      <td className="cell-client-link"><ToQuickBooks connection={item} path="homepage">Open in QuickBooks</ToQuickBooks></td>
    </tr>
  );
}
