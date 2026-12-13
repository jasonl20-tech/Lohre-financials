// The start page: how the firm grows, which books are still open, and what happened last.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../shared/api.js';
import { Flag } from '../shared/Flag.jsx';
import { COUNTRIES, brief, dateText, dayText, excerpt, greeting, monthLabel, plural } from '../shared/format.js';
import { useSession } from '../shared/start.jsx';
import { Avatar, Empty, Icon, Loaded, Page } from '../shared/ui.jsx';
import Chart from './charts.jsx';
import { KINDS } from './ClientHistory.jsx';
import { accountingAt } from './work.jsx';

/** A choice the browser remembers. */
function useKept(name, options) {
  const [value, setValue] = useState(() => options.find((option) => String(option) === localStorage.getItem(name)) ?? options[0]);
  return [value, (next) => { localStorage.setItem(name, next); setValue(next); }];
}

/** A number that counts to its value when the page opens, and from the old value to the new one when it changes. */
function Counted({ value, write = String }) {
  const [shown, setShown] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? value : 0));
  const last = useRef(shown);
  useEffect(() => {
    const from = last.current;
    if (from === value) return undefined;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) { last.current = value; setShown(value); return undefined; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, now - start) / 600);
      last.current = part === 1 ? value : from + (value - from) * (1 - (1 - part) ** 3);
      setShown(last.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <><span aria-hidden="true">{write(shown)}</span><span className="sr-only">{write(value)}</span></>;
}
const whole = (value) => String(Math.round(value));

const amount = (value, currency, compact) => new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: compact && value >= 1000 ? 1 : 0, ...(compact && value >= 1000 && { notation: 'compact' }) })
  .format(value).replace(/K$/, 'k').replace(/^AED\s*/, compact ? '' : 'AED ');

// ---------- How the firm grows ----------
/** How a number moved since the month before: "2 more than in November". */
function Change({ now, before, month, write = String, percent = false }) {
  const by = now - before;
  const name = monthLabel(month, 'name');
  if (Math.round(by * 100) === 0) return <p className="growth-change">The same as in {name}</p>;
  return (
    <p className="growth-change">
      <Icon name={by > 0 ? 'up' : 'down'} />{write(Math.abs(by))} {by > 0 ? 'more' : 'less'} than in {name}{percent && before > 0 && ` (${by > 0 ? '+' : '−'}${Math.round((Math.abs(by) / before) * 100)}%)`}
    </p>
  );
}

const Growth = ({ title, aside, value, unit, change, children, foot }) => (
  <section className="growth">
    <header><h2>{title}</h2>{aside}</header>
    <p className="growth-now"><strong>{value}</strong> {unit}</p>
    {change}
    {children}
    {foot && <p className="growth-foot">{foot}</p>}
  </section>
);

const shortOf = (month) => (month.slice(5, 7) === '01' ? `Jan ${month.slice(2, 4)}` : monthLabel(month, 'short'));

function Charts({ data, span }) {
  const [currency, setCurrency] = useKept('lohre-currency', ['USD', 'EUR', 'GBP', 'AED']);
  const { months, exchange, without_fee: missing } = data;
  const [now, before] = [months.at(-1), months.at(-2)];
  const point = (entry, more) => ({ key: entry.month, label: monthLabel(entry.month), short: shortOf(entry.month), ...more });
  const shown = months.slice(-span);
  // Every fee in the chosen currency, at today's rate, so that only real changes move the chart
  const inCurrency = (fee, field) => (fee[field] / exchange.rates[fee.currency]) * exchange.rates[currency];
  const sum = (entry, field) => (exchange ? entry.fees.reduce((total, fee) => total + inCurrency(fee, field), 0) : 0);
  const write = (value) => amount(value, currency);
  const hasOnce = shown.some((entry) => sum(entry, 'once') > 0);
  const largest = (entry) => {
    const list = entry.fees.map((fee) => [fee.name, inCurrency(fee, 'monthly') + inCurrency(fee, 'once')]).sort((a, b) => b[1] - a[1]);
    const rest = list.slice(6);
    return [...list.slice(0, 6).map(([name, value]) => [name, write(value)]), ...(rest.length ? [[plural(rest.length, 'more client', 'more clients'), write(rest.reduce((total, [, value]) => total + value, 0))]] : [])];
  };
  return (
    <div className="growths">
      <Growth title={<Link to="/clients">Clients</Link>} value={<Counted value={now.clients} write={whole} />} unit={now.clients === 1 ? 'client' : 'clients'} change={<Change now={now.clients} before={before.clients} month={before.month} />}>
        <Chart title="Clients" whole line points={shown.map((entry) => point(entry, { value: entry.clients, details: entry.added.slice(0, 6).map((name) => [`New: ${name}`, '']) }))} />
      </Growth>
      <Growth title="Fees" value={exchange ? <Counted value={sum(now, 'monthly')} write={write} /> : '–'} unit="a month"
        aside={(
          <select className="select-plain" aria-label="Currency" value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {['USD', 'EUR', 'GBP', 'AED'].map((code) => <option key={code}>{code}</option>)}
          </select>
        )}
        change={exchange ? <Change percent now={sum(now, 'monthly')} before={sum(before, 'monthly')} month={before.month} write={write} /> : <p className="growth-change">The exchange rates could not be read. Please try again later.</p>}
        foot={<>
          {hasOnce && <span className="legend"><span className="key key-ink" />Every month<span className="key key-rose" />Single fees</span>}
          {exchange && <span>Exchange rates of {dateText(exchange.day)}, European Central Bank.</span>}
          {missing.length > 0 && <span>No fee entered yet: {missing.map(({ id, name }, index) => <span key={id}>{index > 0 && ', '}<Link to={`/clients/${id}/services`}>{name}</Link></span>)}</span>}
        </>}>
        {exchange && <Chart title="Fees" names={['Every month', hasOnce ? 'Single fees' : undefined]} left={46} tick={(value) => amount(value, currency, true)} text={write}
          points={shown.map((entry) => point(entry, { value: sum(entry, 'monthly'), extra: sum(entry, 'once'), details: largest(entry) }))} />}
      </Growth>
      <Growth title={<Link to="/inquiries">Inquiries</Link>} value={<Counted value={now.inquiries} write={whole} />} unit="this month" change={<Change now={now.inquiries} before={before.inquiries} month={before.month} />}
        foot={<span>{plural(shown.reduce((total, entry) => total + entry.inquiries, 0), 'inquiry', 'inquiries')} in {span} months, {shown.reduce((total, entry) => total + entry.won, 0)} became a client.</span>}>
        <Chart title="Inquiries" whole points={shown.map((entry) => point(entry, { value: entry.inquiries, details: entry.inquiries ? [['Became a client', entry.won]] : [] }))} />
      </Growth>
    </div>
  );
}

// ---------- Which books are still open ----------
const Waiting = ({ count, to, label }) => (count > 0 ? <Link className="open-count" to={to} aria-label={label}>{count}</Link> : <span className="row-meta">–</span>);

function Books({ books, today }) {
  const days = (due) => Math.round((Date.parse(today) - Date.parse(due)) / 86_400_000);
  return (
    <section className="dash-part">
      <header><h2>Open books</h2><span className="row-meta">{books.kept ? `${books.kept - books.open.length} of ${plural(books.kept, 'client')} done` : ''}</span></header>
      {books.open.length ? (
        <table className="table table-open">
          <thead><tr><th scope="col">Client</th><th scope="col">Months to close</th><th scope="col">Due</th><th scope="col" className="num">To post</th><th scope="col" className="num">Documents</th></tr></thead>
          <tbody>
            {books.open.map((client) => (
              <tr key={client.id}>
                <th scope="row">
                  <span className="cell-client">
                    {client.picture ? <img className="avatar avatar-picture" src={`/api/clients/${client.id}/picture?v=${client.picture}`} alt="" width="32" height="32" /> : <Avatar name={client.name} />}
                    <span><Link to={accountingAt(client.id, '', client.months[0]?.month)}>{client.name}</Link><span className="row-meta cell-place"><Flag country={client.country} />{COUNTRIES[client.country]}</span></span>
                  </span>
                </th>
                <td>{client.months.length ? (
                  <span className="open-months">{client.months.slice(0, 4).map(({ month }) => <Link key={month} to={accountingAt(client.id, '', month)}><span className="square square-open" aria-hidden="true">!</span>{monthLabel(month, 'name')}</Link>)}
                    {client.months.length > 4 && <span className="row-meta">and {client.months.length - 4} more</span>}</span>
                ) : <span className="row-meta">Only the current month</span>}</td>
                <td>{client.books.first && (client.books.overdue ? <span className="late">{plural(days(client.books.first.due), 'day')} late</span> : dayText(client.books.first.due))}</td>
                <td className="num"><Waiting count={client.unsorted} to={accountingAt(client.id)} label={`${client.unsorted} bank lines to post`} /></td>
                <td className="num"><Waiting count={client.documents} to={accountingAt(client.id, 'documents')} label={`${client.documents} documents to assign`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <Empty>{books.kept ? 'All books are closed, posted and assigned.' : 'We keep no books yet.'}</Empty>}
    </section>
  );
}

// ---------- What happened last ----------
const SHORT = 9;
const targetOf = ({ kind, client_id: id, text, item }) => (kind === 'inquiry' ? `/inquiries/${item}` : kind === 'message' ? `/clients/${id}/messages` : kind === 'document_sent' ? accountingAt(id, 'documents')
  : kind.startsWith('month_') ? accountingAt(id, '', text) : ['category_set', 'entry_added', 'entry_removed'].includes(kind) ? accountingAt(id) : `/clients/${id}`);

function Activity({ events }) {
  const [from, setFrom] = useState('');
  const [all, setAll] = useState(false);
  const list = events.filter((event) => !from || event.by_client === (from === 'clients'));
  return (
    <section className="dash-part">
      <header><h2>Latest activity</h2>
        <select className="select-plain" aria-label="Whose activity" value={from} onChange={(event) => setFrom(event.target.value)}>
          <option value="">Everything</option><option value="clients">From clients</option><option value="team">From us</option>
        </select>
      </header>
      {list.length ? (
        <ul className="latest">
          {list.slice(0, all ? undefined : SHORT).map((event, index) => {
            const [, icon, words] = KINDS[event.kind];
            return (
              <li key={index}>
                <Link to={targetOf(event)}>
                  <Icon name={icon} />
                  <span className="latest-text">{words({ ...event, who: event.who || event.client, text: event.kind === 'message' || event.kind === 'inquiry' ? excerpt(event.text, 90) : event.text })}
                    <span className="row-meta">{event.client || 'Website'}{event.who && !event.by_client && `, ${event.who}`}</span></span>
                  <span className="row-meta">{brief(event.at)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <Empty>Nothing yet.</Empty>}
      {list.length > SHORT && <p><button className="btn-text" type="button" onClick={() => setAll(!all)}>{all ? 'Show less' : 'Show more'}</button></p>}
    </section>
  );
}

const SPANS = [12, 6, 24];

export default function Overview() {
  const { user } = useSession();
  const [span, setSpan] = useKept('lohre-span', SPANS);
  return (
    <Loaded query={useApi('/overview', { every: 60 })} title="Overview" bare>
      {(data) => (
        <Page title="Overview" bare>
          <div className="crm-bar dash-bar">
            <p className="dash-title">{greeting(user.name)}</p>
            <div className="picks" role="group" aria-label="Period of the charts">
              {[...SPANS].sort((a, b) => a - b).map((count) => <button key={count} type="button" aria-pressed={span === count} onClick={() => setSpan(count)}>{count} months</button>)}
            </div>
          </div>
          <Charts data={data} span={span} />
          <div className="dash-parts"><Books books={data.books} today={data.today} /><Activity events={data.events} /></div>
        </Page>
      )}
    </Loaded>
  );
}
