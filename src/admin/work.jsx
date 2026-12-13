// The state of a client's books and what there is to do, in words and marks, the same on every admin page.
import { Link } from 'react-router';
import { brief, dayText, monthLabel, plural } from '../shared/format.js';
import { Icon } from '../shared/ui.jsx';

/** Address of a page in the accounting of a client. page: one of PAGES in accounting/Accounting.jsx. */
export function accountingAt(id, page = '', month = '', query = {}) {
  const search = new URLSearchParams({ ...(month && { month: month.slice(0, 7) }), ...query }).toString();
  return `/clients/${id}/accounting${page && `/${page}`}${search && `?${search}`}`;
}

const HOSTS = { production: 'https://app.qbo.intuit.com', sandbox: 'https://app.sandbox.qbo.intuit.com' };
/** Address of a page in QuickBooks itself. Test clients have none. */
export const inQuickBooks = (connection, path, query = {}) => (HOSTS[connection?.environment]
  ? `${HOSTS[connection.environment]}/app/${path}?${new URLSearchParams({ ...query, deeplinkcompanyid: connection.realm_id })}` : null);
/** A link into QuickBooks, in a new tab. */
export const ToQuickBooks = ({ connection, path, query, className = 'btn-text', children }) => {
  const address = inQuickBooks(connection, path, query);
  return address && <a className={`${className} out`} href={address} target="_blank" rel="noreferrer">{children}<Icon name="out" /></a>;
};

// ---------- Months ----------
const isoDay = (...parts) => new Date(Date.UTC(...parts)).toISOString().slice(0, 10);
/** The first day of the month that lies a number of months after (or before) that of a day. */
export const shiftMonth = (day, by) => isoDay(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1 + by, 1);
/** The last day of a month: lastDay('2026-11-01') is '2026-11-30'. */
export const lastDay = (month) => isoDay(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0);
/** The months up to a day, the latest last: lastMonths('2026-12-13', 2) is ['2026-11-01', '2026-12-01']. */
export const lastMonths = (day, count) => Array.from({ length: count }, (_, index) => shiftMonth(day, index + 1 - count));

export const STATES = { closed: 'closed', overdue: 'overdue', open: 'to close', running: 'current month' };

/** One mark per month: filled when closed, rose when overdue, empty when there is something to do. */
export const MonthStrip = ({ client, today, count = 6 }) => (
  <ul className="strip" style={{ '--months': count }}>
    {lastMonths(today, count).map((month) => {
      const entry = client.months.find((item) => item.month === month);
      const words = `${monthLabel(month)}: ${entry ? STATES[entry.state] : 'not kept by us'}`;
      return (
        <li key={month}>
          {entry ? (
            <Link className={`mark mark-${entry.state}`} to={accountingAt(client.id, '', month)} title={words} aria-label={words}>
              {entry.state === 'closed' && <Icon name="check" />}{entry.state === 'overdue' && '!'}
            </Link>
          ) : <span className="mark" title={words} />}
          <span className="strip-name" aria-hidden="true">{monthLabel(month, 'short')}</span>
        </li>
      );
    })}
  </ul>
);

/**
 * The twelve months of the year as small boxes: a check when closed, an exclamation mark when not, white when there is
 * nothing to close yet, grey when we did not keep the books.
 */
export function YearBoxes({ client, today, year }) {
  const kept = new Map(client.months.map((entry) => [entry.month, entry]));
  const earlier = client.months.filter((entry) => entry.month < String(year) && ['open', 'overdue'].includes(entry.state)).length;
  return (
    <>
      <ul className="boxes">
        {Array.from({ length: 12 }, (_, index) => shiftMonth(`${year}-01-01`, index)).map((month) => {
          const { state, due } = kept.get(month) || {};
          const isWaiting = state === 'open' || state === 'overdue';
          const words = `${monthLabel(month)}: ${state === 'closed' ? 'done' : isWaiting ? `${state === 'open' ? 'to close by' : 'overdue since'} ${dayText(due)}` : state === 'running' ? 'current month' : month > today ? 'not started' : 'not with us'}`;
          const look = `square square-${state === 'closed' ? 'closed' : isWaiting ? 'open' : state === 'running' || month > today ? 'white' : 'none'}`;
          return (
            <li key={month} data-tip={words}>
              {state ? <Link className={look} to={accountingAt(client.id, '', month)} aria-label={words}>{state === 'closed' && <Icon name="check" />}{isWaiting && '!'}</Link> : <span className={look} role="img" aria-label={words} />}
            </li>
          );
        })}
      </ul>
      {earlier > 0 && <span className="late">{plural(earlier, 'month')} before {year} not done</span>}
    </>
  );
}

/** How the books of a client stand, in one line: "November to close by 15 Dec". */
export function booksText({ books: { waiting, overdue, first, last }, months }) {
  if (!months.length) return 'No monthly books';
  if (!last) return `${monthLabel(months[0].month, 'name')} is the first month`;
  if (!waiting) return `Done up to ${monthLabel(last.month)}`;
  const name = monthLabel(first.month, 'name');
  if (overdue > 1) return `${overdue} months overdue, ${name} first`;
  return overdue ? `${name} overdue since ${dayText(first.due)}` : `${name} to close by ${dayText(first.due)}`;
}

// ---------- What there is to do ----------
/** One thing to do as { icon, text, to, action }. */
export function todoOf(id, { kind, count, month, title }) {
  const at = (page) => `/clients/${id}${page && `/${page}`}`;
  const name = month && monthLabel(month, 'name');
  const make = (icon, text, to, action) => ({ icon, text, to, action });
  return {
    reconnect: () => make('link', 'Connect QuickBooks again, the connection has ended', at(''), 'Connect'),
    connect: () => make('link', 'Connect QuickBooks', at(''), 'Connect'),
    message: () => make('message', count === 1 ? 'Answer the message' : `Answer ${count} messages`, at('messages'), 'Answer'),
    books: () => make('book', count === 1 ? `Close ${name}` : `Close ${count} months, ${name} first`, accountingAt(id, '', month), 'Open month'),
    category: () => make('list', `Give ${plural(count, 'transaction')} a category`, accountingAt(id, 'sort'), 'Open list'),
    documents: () => make('clip', `Assign ${plural(count, 'document')}`, accountingAt(id, 'documents'), 'Open list'),
    changed: () => make('alert', `Look at ${name} again, its figures changed after closing`, accountingAt(id, '', month), 'Open month'),
    invoice: () => make('invoice', count === 1 ? 'Our invoice is not paid yet' : `${count} of our invoices are not paid yet`, at('invoices'), 'Open invoices'),
    access: () => make('users', 'Give somebody access to the portal', at('access'), 'Add person'),
    agreement: () => make('building', 'Enter the agreed services and the fee', at('data'), 'Enter'),
    task: () => make('check', title, at(''), 'Open client'),
  }[kind]();
}

const REPEATS = { month: 'every month', quarter: 'every quarter', year: 'every year' };
/** Until when something is due: "3 days late", "Due 15 Dec, every quarter". */
export function Due({ todo, today }) {
  if (todo.late) return <span className="late">{plural(Math.round((Date.parse(today) - Date.parse(todo.due)) / 86_400_000), 'day')} late</span>;
  if (todo.kind === 'message') return <span className="row-meta">Since {brief(todo.since)}</span>;
  if (!todo.due) return null;
  return <span className="row-meta">{todo.due === today ? 'Due today' : `Due ${dayText(todo.due)}`}{todo.repeat && `, ${REPEATS[todo.repeat]}`}</span>;
}
