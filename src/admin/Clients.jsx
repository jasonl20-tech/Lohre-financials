// The client list: every client with the months of a year, who is responsible, and how to reach it.
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApi } from '../shared/api.js';
import { Flag } from '../shared/Flag.jsx';
import { COUNTRIES, MONTHS, STAGES, dateText, dayText, joined } from '../shared/format.js';
import { Avatar, Empty, Icon, Loaded, Page } from '../shared/ui.jsx';
import { ConnectResult } from './QuickBooks.jsx';
import { YearBoxes, shiftMonth } from './work.jsx';

const matches = (client, wanted) => [client.name, client.legal_name, client.location, client.industry, client.manager, client.contact, client.email, COUNTRIES[client.country]]
  .some((value) => value?.toLowerCase().includes(wanted));

/** 0: no QuickBooks company, 1: has to be connected again, 2: connected. */
const linkOf = ({ environment, quickbooks }) => (!quickbooks || environment === 'sample' ? 0 : quickbooks === 'connected' ? 2 : 1);

/** What each column sorts by. The first click brings up what needs attention, or A to Z. */
const ORDERS = {
  client: ({ name }) => name,
  books: ({ books }) => -books.waiting,
  accountant: ({ manager }) => manager,
  contact: ({ contact, email }) => contact || email,
  industry: ({ industry }) => industry,
  yearEnd: ({ year_end: month }) => month,
  since: ({ client_since: day }) => day,
  quickbooks: linkOf,
  messages: ({ unanswered, last_message_at: at }) => (at ? (unanswered ? -1e14 : 0) - Date.parse(at) : null),
};
/** Empty cells stay at the end in both directions. */
function compare(a, b, down) {
  const empty = (value) => value === null || value === undefined || value === '';
  if (empty(a) || empty(b)) return empty(a) - empty(b);
  return (typeof a === 'string' ? a.localeCompare(b) : a - b) * (down ? -1 : 1);
}
const ariaSort = (sort, by) => (sort?.by === by ? (sort.down ? 'descending' : 'ascending') : undefined);
const Sort = ({ by, sort, choose, className, children }) => (
  <th scope="col" className={className} aria-sort={ariaSort(sort, by)}><button className="table-sort" type="button" onClick={() => choose(by)}>{children}</button></th>
);

/** The filters: [name in the address, title, { value: [label, which clients] }]. */
const filtersFor = (clients) => [
  ['books', 'Books', {
    open: [<><span className="square square-open">!</span>Not done</>, ({ books }) => books.waiting > 0],
    done: [<><span className="square square-closed"><Icon name="check" /></span>Done</>, ({ books, months }) => months.length > 0 && !books.waiting],
  }],
  ['country', 'Country', Object.fromEntries(Object.entries(COUNTRIES).map(([key, name]) => [key, [<><Flag country={key} />{name}</>, ({ country }) => country === key]]))],
  ['manager', 'Accountant', Object.fromEntries(clients.filter((client) => client.manager).map(({ account_manager_id: id, manager }) => [id, [manager, (client) => client.account_manager_id === id]]))],
  ['show', 'Status', {
    ...Object.fromEntries(Object.entries(STAGES).map(([key, name]) => [key, [name, ({ stage }) => stage === key]])),
    archived: ['Archived', ({ archived }) => archived],
  }],
];

/** The symbol at the search. It opens the filters; a click on one switches it on or off. */
function Filter({ filters, chosen, toggle, clear }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const count = filters.filter(([name, , options]) => options[chosen(name)]).length;
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (event.key === 'Escape' || (event.type === 'pointerdown' && !box.current.contains(event.target))) setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <div className="crm-filter" ref={box}>
      <button className="crm-icon" type="button" aria-expanded={open} aria-label={count ? `Filter, ${count} active` : 'Filter'} title="Filter" data-active={count > 0 || undefined} onClick={() => setOpen(!open)}><Icon name="filter" /></button>
      {open && (
        <div className="crm-panel">
          {filters.filter(([, , options]) => Object.keys(options).length > 0).map(([name, title, options]) => (
            <fieldset key={name}>
              <legend>{title}</legend>
              {Object.entries(options).map(([key, [label]]) => <button key={key} type="button" aria-pressed={chosen(name) === key} onClick={() => toggle(name, key)}>{label}</button>)}
            </fieldset>
          ))}
          {count > 0 && <button className="btn-text" type="button" onClick={clear}>Show all clients</button>}
        </div>
      )}
    </div>
  );
}

/** Whether the figures of a client really come from QuickBooks. The invented ones of a test client do not. */
function Connection({ client }) {
  if (linkOf(client) === 2) return <span className="cell-ok"><Icon name="check" />Connected</span>;
  return <span className="late">{linkOf(client) ? 'Connect again' : 'Not connected'}</span>;
}

function ClientRow({ client, today, year }) {
  return (
    <tr>
      <th scope="row">
        <span className="cell-client">
          {client.picture ? <img className="avatar avatar-picture" src={`/api/clients/${client.id}/picture?v=${client.picture}`} alt="" width="32" height="32" /> : <Avatar name={client.name} />}
          <span><Link to={`/clients/${client.id}`}>{client.name}</Link>
            <span className="row-meta cell-place"><Flag country={client.country} />{joined(client.location || COUNTRIES[client.country], client.archived ? 'Archived' : client.stage !== 'active' && STAGES[client.stage], client.is_firm && 'Our own company')}</span></span>
        </span>
      </th>
      <td className="cell-books"><YearBoxes client={client} today={today} year={year} /></td>
      <td data-label="Accountant">{client.manager || <span className="late">Nobody yet</span>}</td>
      <td data-label="Contact" className="cell-contact"><span>{client.contact || client.email || ''}{client.contact && client.email && <span className="row-meta">{client.email}</span>}</span></td>
      <td data-label="Industry" className="wide-1">{client.industry}</td>
      <td data-label="Year end">{client.year_end && MONTHS[client.year_end - 1]}</td>
      <td data-label="Client since" className="wide-2"><span className="row-meta">{client.client_since && dateText(client.client_since)}</span></td>
      <td data-label="QuickBooks"><Connection client={client} /></td>
      <td data-label="Messages">{client.unanswered ? <span className="late">{client.unanswered} to answer</span> : <span className="row-meta">{client.last_message_at ? dayText(client.last_message_at) : 'None yet'}</span>}</td>
    </tr>
  );
}

export function Clients() {
  const [search, setSearch] = useSearchParams();
  const [text, setText] = useState('');
  const [sort, setSort] = useState(null); // { by, down }; null: what needs work comes first
  const [chosenYear, setYear] = useState(null);
  const query = useApi('/clients', { every: 60 });
  // The overview links to overdue books; they are among those not done
  const chosen = (name) => { const value = search.get(name); return name === 'books' && value === 'overdue' ? 'open' : value; };
  const toggle = (name, key) => setSearch((now) => { if (chosen(name) === key) now.delete(name); else now.set(name, key); return now; }, { replace: true });
  return (
    <Loaded query={query} title="Clients" bare>
      {({ clients, today }) => {
        const filters = filtersFor(clients);
        const wanted = text.trim().toLowerCase();
        const list = clients
          .filter((client) => client.archived === (chosen('show') === 'archived') && matches(client, wanted))
          .filter((client) => filters.every(([name, , options]) => options[chosen(name)]?.[1](client) ?? true))
          .sort((a, b) => (sort ? compare(ORDERS[sort.by](a), ORDERS[sort.by](b), sort.down) : b.books.overdue - a.books.overdue || b.books.waiting - a.books.waiting) || a.name.localeCompare(b.name));
        // The first click sorts, the second turns the order round, the third goes back to what needs work first
        const sorting = { sort, choose: (by) => setSort(sort?.by !== by ? { by, down: false } : sort.down ? null : { by, down: true }) };
        // In January it is still last year, whose December is to close
        const latest = Number(today.slice(0, 4));
        const year = chosenYear || Number(shiftMonth(today, -1).slice(0, 4));
        return (
          <Page title="Clients" bare>
            <div className="crm-bar">
              <input className="crm-search" type="search" placeholder="Search clients" aria-label="Search clients" value={text} onChange={(event) => setText(event.target.value)} />
              <Filter filters={filters} chosen={chosen} toggle={toggle} clear={() => setSearch({}, { replace: true })} />
              <div className="crm-actions"><Link className="btn btn-rose" to="/clients/new">New client</Link></div>
            </div>
            <ConnectResult />
            {list.length ? (
              <table className="table table-clients">
                <thead>
                  <tr>
                    <Sort by="client" {...sorting}>Client</Sort>
                    <th scope="col" aria-sort={ariaSort(sort, 'books')}>
                      <span className="year">
                        <button type="button" aria-label={`Books ${year - 1}`} disabled={year <= latest - 5} onClick={() => setYear(year - 1)}><Icon name="left" /></button>
                        <button className="table-sort" type="button" onClick={() => sorting.choose('books')}>Books {year}</button>
                        <button type="button" aria-label={`Books ${year + 1}`} disabled={year >= latest} onClick={() => setYear(year + 1)}><Icon name="right" /></button>
                      </span>
                    </th>
                    <Sort by="accountant" {...sorting}>Accountant</Sort>
                    <Sort by="contact" {...sorting}>Contact</Sort>
                    <Sort by="industry" className="wide-1" {...sorting}>Industry</Sort>
                    <Sort by="yearEnd" {...sorting}>Year end</Sort>
                    <Sort by="since" className="wide-2" {...sorting}>Client since</Sort>
                    <Sort by="quickbooks" {...sorting}>QuickBooks</Sort>
                    <Sort by="messages" {...sorting}>Messages</Sort>
                  </tr>
                </thead>
                <tbody>{list.map((client) => <ClientRow key={client.id} client={client} today={today} year={year} />)}</tbody>
              </table>
            ) : <Empty>{clients.length ? 'No client matches this selection.' : 'No clients yet.'}</Empty>}
          </Page>
        );
      }}
    </Loaded>
  );
}
