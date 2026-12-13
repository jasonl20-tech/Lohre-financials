// One month of a client's books at a glance: its figures, the steps before it is closed, and closing it.
import { useRef } from 'react';
import { Link } from 'react-router';
import { onSubmit, post, useAction, useApi } from '../../shared/api.js';
import { CURRENCIES, brief, dateText, dayText, excerpt, joined, money, monthLabel, plural } from '../../shared/format.js';
import { Card, ConfirmButton, Empty, Field, Notice, Page } from '../../shared/ui.jsx';
import { ToQuickBooks, lastMonths } from '../work.jsx';
import { Screen, useClient } from './parts.jsx';

const open = (entries, late) => (entries ? { text: entries.count ? joined(`${entries.count}${entries.more ? '+' : ''} open`, entries.overdue > 0 && `${entries.overdue} ${late}`) : 'Nothing open' } : { text: 'Not read yet' });

/**
 * The steps before a month is closed, in the order of our month-end close checklist. Each says what QuickBooks knows
 * about it: { text, missing: it is not done there yet, page: where it is done here, path: where it is done in QuickBooks }.
 */
const STEPS = {
  bank: ['Bank is recorded', () => ({ text: 'Empty the list “For review” in QuickBooks', path: 'banking', action: 'Bank feed' })],
  receipts: ['Documents are assigned', ({ client, check }) => ({
    text: client.documents ? `${plural(client.documents, 'document')} to assign` : check ? `${check.documented} of ${check.payments} payments have one` : 'Reading…', missing: client.documents > 0, page: 'documents', action: 'Documents',
  })],
  reconciled: ['Bank and cards are reconciled', ({ check }) => ({
    text: !check ? 'Reading…' : check.moves ? `${check.reconciled} of ${check.moves} transactions` : 'Nothing moved', missing: check?.reconciled < check?.moves, page: 'accounts', action: 'Accounts',
  })],
  categories: ['Everything is sorted', ({ unsorted }) => ({ text: unsorted ? `${unsorted} without a category` : 'Nothing is left', missing: unsorted > 0, page: 'sort', action: 'Sort' })],
  invoices: ['Open invoices are reviewed', ({ work }) => ({ ...open(work?.invoices, 'overdue'), page: 'documents/invoices', action: 'Invoices' })],
  bills: ['Open bills are reviewed', ({ work }) => ({ ...open(work?.bills, 'past due'), page: 'documents/bills', action: 'Bills' })],
  tax: ['Tax is checked', ({ client }) => ({ text: client.country === 'us' ? 'Sales tax collected and owed' : 'VAT on sales and purchases', page: 'accounts', action: 'Accounts' })],
  entries: ['Month-end entries are made', () => ({ text: 'Depreciation, prepaid costs, loans', page: 'new/journal', action: 'Journal entry' })],
  reports: ['Reports are read', ({ before }) => ({ text: `Compare with ${monthLabel(before, 'name')}`, page: 'reports', action: 'Reports' })],
};

const sum = (...values) => values.reduce((total, value) => total + Number(value), 0);
/** Other income counts as revenue and all costs as expenses, so the difference is the net profit of QuickBooks. */
export const figuresOf = (entry) => ({ month: entry.month, revenue: sum(entry.income, entry.other_income), expenses: sum(entry.cogs, entry.expenses, entry.other_expenses), profit: Number(entry.net_income) });

export default function Overview() {
  const { id, path, client, connection, periods, figures, questions, month, currency, at } = useClient();
  const check = useApi(`${path}/check?month=${month}`, { enabled: Boolean(connection) }).data;
  const entry = client.months.find((item) => item.month === month);
  if (!entry) {
    return (
      <Page title={`Accounting, ${client.name}`} heading={client.name}>
        <Card className="card-narrow"><Empty>We keep no monthly books for this client: monthly accounting is not among the agreed services, or the client is paused or archived. <Link to={`/clients/${id}/data`}>Change that</Link></Empty></Card>
      </Page>
    );
  }
  const period = periods.find((item) => item.month === month);
  const [before] = lastMonths(month, 2);
  const [current, previous] = [month, before].map((wanted) => { const found = figures.find((item) => item.month === wanted); return found && figuresOf(found); });
  const name = monthLabel(month, 'name');
  const closed = period?.status === 'closed';
  const steps = period?.steps || {};
  const missing = Object.keys(STEPS).filter((step) => !steps[step]).length;
  const unsorted = connection?.work?.unsorted?.months?.[month] || 0;
  const compared = (key) => previous && `${monthLabel(before, 'name')} ${money(previous[key], currency)}`;
  return (
    <Screen title={monthLabel(month)} picker="kept" entry={Boolean(connection)}
      sub={entry.state === 'closed' ? (closed ? `Closed ${joined(dateText(period.closed_at), period.closed_by)}` : `Closed in QuickBooks, up to ${dateText(client.closed_through)}`)
        : entry.state === 'running' ? 'The month is still running' : <span className={entry.state === 'overdue' ? 'late' : undefined}>{entry.state === 'overdue' ? 'Overdue since' : 'To close by'} {dayText(entry.due)}</span>}>
      {client.changed_months.includes(month) && <Changed period={period} current={current} />}
      {current && (
        <div className="tiles tiles-4">
          {[['Revenue', 'revenue'], ['Costs', 'expenses'], ['Net profit', 'profit']].map(([label, key]) => (
            <Link className="tile" key={key} to={at('reports/ProfitAndLoss')}><span className="tile-name">{label}</span><strong className="tile-number">{money(current[key], currency)}</strong><span className="tile-note">{compared(key)}</span></Link>
          ))}
          <Link className="tile" to={at('accounts')}><span className="tile-name">In the bank today</span><strong className="tile-number">{money(connection?.balances?.bank, currency)}</strong>
            <span className="tile-note">{connection?.balances?.cards > 0 && `${money(connection.balances.cards, currency)} owed on cards`}</span></Link>
        </div>
      )}
      <div className="grid grid-month">
        <section>
          <h2 className="part">Before closing <span>{Object.keys(STEPS).length - missing} of {Object.keys(STEPS).length} done</span></h2>
          <Steps steps={steps} facts={{ client, work: connection?.work, unsorted, check, before }} locked={closed} />
        </section>
        <div className="stack">
          {closed ? <Closed period={period} />
            : entry.state === 'running' ? <Card title={`Close ${name}`}><p>{name} can be closed once it is over. Until then the steps can already be ticked.</p></Card>
              : <Close period={period} current={current} missing={missing} unsorted={unsorted} />}
          {!closed && <Request period={period} />}
          {questions.length > 0 && <Questions />}
        </div>
      </div>
    </Screen>
  );
}

// ---------- The steps ----------
function Steps({ steps, facts, locked }) {
  const { path, month, connection, at } = useClient();
  const tick = useAction((step, done) => post(`${path}/step`, { month, step, done }), { refresh: [path] });
  return (
    <>
      {tick.error && <Notice>{tick.error}</Notice>}
      <ul className="tiles tiles-3">
        {Object.entries(STEPS).map(([key, [title, hintOf]]) => {
          const hint = hintOf(facts);
          const ticked = steps[key];
          return (
            <li className={`tile step${ticked ? ' is-done' : ''}`} key={key}>
              <label className="step-title" title={ticked && joined(ticked.by, dayText(ticked.at))}>
                <input className="tick" type="checkbox" checked={Boolean(ticked)} disabled={locked || tick.busy} onChange={(event) => tick.run(key, event.target.checked)} />
                <strong>{title}</strong>
              </label>
              {(connection || !hint.page) && <span className={hint.missing ? 'late' : 'tile-note'}>{hint.text}</span>}
              {hint.page ? connection && <Link className="btn-text" to={at(hint.page)}>{hint.action}</Link>
                : <ToQuickBooks connection={connection} path={hint.path}>{hint.action}</ToQuickBooks>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ---------- Closing ----------
/** The figures for the portal, which shows them in the currency of the country. Otherwise they are entered by hand. */
const usable = (client, current) => Boolean(current) && (client.currency || CURRENCIES[client.country]) === CURRENCIES[client.country] && current.revenue >= 0 && current.expenses >= 0;
const plain = (value) => Number(value).toFixed(2);

function Close({ period, current, missing, unsorted }) {
  const { path, month, client } = useClient();
  const form = useRef(null);
  const close = useAction((fields) => post(`${path}/close`, { ...fields, month }));
  const name = monthLabel(month, 'name');
  const doubts = [missing > 0 && `${plural(missing, 'step')} ${missing === 1 ? 'is' : 'are'} not ticked`, unsorted > 0 && `${plural(unsorted, 'transaction')} ${unsorted === 1 ? 'has' : 'have'} no category`].filter(Boolean);
  return (
    <Card title={`Close ${name}`}>
      <form className="form" ref={form} onSubmit={onSubmit(close.run)}>
        {usable(client, current) ? (
          <>
            <p className="form-lead">The client then sees revenue of {money(current.revenue, client.country)} and expenses of {money(current.expenses, client.country)} in the portal.</p>
            <input type="hidden" name="revenue" value={plain(current.revenue)} /><input type="hidden" name="expenses" value={plain(current.expenses)} />
          </>
        ) : (
          <>
            <p className="form-lead">The client then sees these figures in the portal.</p>
            <div className="form-row">
              <Field label={`Revenue in ${CURRENCIES[client.country]}`} name="revenue" inputMode="decimal" defaultValue={period?.revenue || ''} />
              <Field label={`Expenses in ${CURRENCIES[client.country]}`} name="expenses" inputMode="decimal" defaultValue={period?.expenses || ''} />
            </div>
          </>
        )}
        <Field label="Short summary for the client" name="summary" maxLength={160} defaultValue={period?.summary || 'All accounts reconciled'} />
        {close.error && <Notice>{close.error}</Notice>}
        <div className="form-actions">
          {doubts.length ? (
            <ConfirmButton className="btn btn-ink" question={`${doubts.join(' and ')}. Close ${name} anyway?`} confirm={`Close ${name}`} onConfirm={() => form.current.requestSubmit()}>Close {name}</ConfirmButton>
          ) : <button className="btn btn-ink" type="submit" disabled={close.busy}>Close {name}</button>}
        </div>
      </form>
    </Card>
  );
}

function Closed({ period }) {
  const { path, month, client, connection } = useClient();
  const reopen = useAction(() => post(`${path}/open`, { month }));
  const name = monthLabel(month, 'name');
  const lockedThere = (client.closed_through || '').slice(0, 7) >= month.slice(0, 7);
  return (
    <Card title={`${name} is closed`}>
      <dl className="facts">
        {period.revenue != null && <div><dt>Revenue in the portal</dt><dd>{money(period.revenue, client.country)}</dd></div>}
        {period.expenses != null && <div><dt>Expenses in the portal</dt><dd>{money(period.expenses, client.country)}</dd></div>}
        {period.summary && <div><dt>Summary</dt><dd>{period.summary}</dd></div>}
      </dl>
      {connection && !lockedThere && <p className="card-note">QuickBooks still allows changes in {name}. Lock it there with the closing date: Settings, Account and settings, Advanced, Close the books.</p>}
      {reopen.error && <Notice inline>{reopen.error}</Notice>}
      <div className="card-actions"><ConfirmButton className="btn btn-line" question={`Open ${name} again? The client sees in the portal that it is being worked on.`} confirm="Open again" onConfirm={() => reopen.run()}>Open again</ConfirmButton></div>
    </Card>
  );
}

/** Somebody changed the books of a month after it was closed. */
function Changed({ period, current }) {
  const { path, month, currency } = useClient();
  const take = useAction(() => post(`${path}/close`, { month, summary: period.summary, revenue: plain(current.revenue), expenses: plain(current.expenses) }));
  return (
    <Notice>
      QuickBooks now shows other figures for {monthLabel(month, 'name')} than at closing: revenue {money(current?.revenue, currency)}, costs {money(current?.expenses, currency)}. {take.error || 'Look at what was changed, then take them over or correct them there.'}{' '}
      {current && current.revenue >= 0 && current.expenses >= 0 && <button className="btn-text" type="button" disabled={take.busy} onClick={() => take.run()}>Take over the new figures</button>}
    </Notice>
  );
}

// ---------- The client ----------
function Request({ period }) {
  const { path, month } = useClient();
  const save = useAction((fields) => post(`${path}/request`, { ...fields, month }), { done: (_, { request }) => (request.trim() ? 'Saved. The client sees it in the portal.' : 'Saved.') });
  return (
    <Card title="What we need from the client">
      <form className="form" key={period?.request} onSubmit={onSubmit(save.run)}>
        <Field aria-label="What is missing" name="request" maxLength={240} defaultValue={period?.request || ''} placeholder="Bank statement for November" hint="It stands in the portal, where the client can send it at once." />
        {(save.error || save.note) && <Notice kind={save.error ? 'alert' : 'done'}>{save.error || save.note}</Notice>}
        <div className="form-actions"><button className="btn btn-line" type="submit" disabled={save.busy}>Save</button></div>
      </form>
    </Card>
  );
}

function Questions() {
  const { id, path, questions } = useClient();
  const done = useAction((txn) => post(`${path}/question/done`, { txn }));
  return (
    <Card title="Questions to the client" aside={<Link to={`/clients/${id}/messages`}>Open chat</Link>}>
      <ul className="rows">
        {questions.map((question) => (
          <li className="row" key={question.txn}>
            <span className="row-main"><span>{excerpt(question.body, 160)}</span><span className={question.answered ? 'late' : 'row-meta'}>{question.answered ? 'The client has answered in the chat' : `Asked ${brief(question.asked_at)}, no answer yet`}</span></span>
            <button className="btn-text btn-text-quiet" type="button" disabled={done.busy} onClick={() => done.run(question.txn)}>Settled</button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
