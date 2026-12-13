// The overview of one client: its money as QuickBooks knows it, how its monthly books stand and what we still have to do.
import { useState } from 'react';
import { Link } from 'react-router';
import { onSubmit, post, remove, useAction, useApi } from '../shared/api.js';
import Chart from '../shared/Chart.jsx';
import { BASES, MONTHS, SERVICES, TAX_NUMBERS, brief, dateText, dayText, exact, joined, mailto, money, plural } from '../shared/format.js';
import { Card, ConfirmButton, Empty, Icon, Notice } from '../shared/ui.jsx';
import { Figures } from './ClientBooks.jsx';
import { ConnectionCard } from './QuickBooks.jsx';
import { Txn } from './accounting/parts.jsx';
import { Due, MonthStrip, booksText, todoOf } from './work.jsx';

export default function Overview({ client, books }) {
  const connection = books.data?.connection;
  return (
    <>
      {books.data && !connection && <div className="grid"><ConnectionCard client={client} books={books} /></div>}
      {connection?.balances && <Money client={client} connection={connection} months={books.data.months} />}
      <Monthly client={client} />
      <div className="grid grid-client">
        <Todos client={client} />
        <div className="stack">
          <Facts client={client} connection={connection} />
          <Notes client={client} />
        </div>
      </div>
    </>
  );
}

// ---------- The money, as QuickBooks knows it ----------
function Money({ client, connection, months }) {
  const { balances, work, company } = connection;
  const at = (section) => `/clients/${client.id}/${section}`;
  const currency = company?.currency || client.country;
  const total = (field) => months.slice(0, 12).reduce((sum, month) => sum + Number(month[field] || 0), 0);
  const open = (list, name) => list && joined(plural(list.count, name), list.overdue > 0 && `${list.overdue} overdue`);
  return (
    <>
      <Figures items={[
        ['In the bank', exact(balances.bank, currency), plural(balances.accounts.filter((account) => account.kind === 'bank').length, 'account')],
        ['On cards', exact(balances.cards, currency), 'Owed to the card companies'],
        [<Link to={at('sales')}>Customers owe</Link>, exact(balances.receivables, currency), open(work?.invoices, 'open invoice')],
        [<Link to={at('purchases')}>Owed to suppliers</Link>, exact(balances.payables, currency), open(work?.bills, 'open bill')],
        ['Profit in twelve months', exact(total('net_income'), currency), `${money(total('revenue'), currency)} in, ${money(total('expenses'), currency)} out`],
      ]} />
      <div className="grid grid-client">
        <section><h2 className="client-part">Twelve months</h2><Chart periods={months} country={currency} count={12} /></section>
        <section><h2 className="client-part">Where the money goes</h2><Largest list={balances.costs} currency={currency} /></section>
      </div>
      <div className="grid grid-3">
        <section>
          <h2 className="client-part">Bank and cards</h2>
          <ul className="persons">
            {balances.accounts.map((account) => (
              <li key={account.id}><span><strong>{account.name}</strong></span><span className="amount">{exact(account.kind === 'cards' ? -account.amount : account.amount, account.currency || currency)}</span><span className="row-meta">{account.kind === 'cards' ? 'Card' : 'Bank account'}</span></li>
            ))}
          </ul>
          {!balances.accounts.length && <Empty>No bank account in QuickBooks yet.</Empty>}
        </section>
        <Waiting title="Invoices waiting for money" list={work?.invoices} entity="Invoice" to={at('sales')} today={client.today} currency={currency} />
        <Waiting title="Bills to pay" list={work?.bills} entity="Bill" to={at('purchases')} today={client.today} currency={currency} />
      </div>
    </>
  );
}

/** The largest accounts with a bar each. They are there from the next full reading on. */
function Largest({ list, currency }) {
  if (!list?.length) return <Empty>{list ? 'No costs in the last twelve months.' : 'This appears with the next reading from QuickBooks.'}</Empty>;
  return (
    <ul className="shares">
      {list.slice(0, 6).map((account) => (
        <li key={account.id}>
          <span>{account.name.replaceAll(':', ': ')}</span><span className="amount">{exact(account.amount, currency)}</span>
          <svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width={(account.amount / list[0].amount) * 100} height="6" /></svg>
        </li>
      ))}
    </ul>
  );
}

function Waiting({ title, list, entity, to, today, currency }) {
  return (
    <section>
      <h2 className="client-part">{title}{list?.count > 6 && <Link to={to}>All {list.count}</Link>}</h2>
      {list?.items.length ? (
        <ul className="persons">
          {list.items.slice(0, 6).map((item) => (
            <li key={item.id}>
              <Txn item={{ ...item, entity }}><strong>{item.name || 'Without a name'}</strong></Txn>
              <span className="amount">{exact(item.amount, item.currency || currency)}</span>
              <span className={item.due && item.due < today ? 'late' : 'row-meta'}>{item.due ? `${item.due < today ? 'Overdue since' : 'Due'} ${dayText(item.due)}` : 'Open'}</span>
            </li>
          ))}
        </ul>
      ) : <Empty>Nothing is open.</Empty>}
    </section>
  );
}

// ---------- The months we keep ----------
function Monthly({ client }) {
  const { books: { first, steps, overdue }, months, unsorted, asked, requests } = client;
  const facts = [
    first?.steps > 0 && `${first.steps} of ${steps} steps done`,
    months.length > 0 && unsorted > 0 && `${plural(unsorted, 'transaction')} without a category`,
    asked > 0 && `${plural(asked, 'question')} with the client`,
    ...requests.map(({ request }) => `Waiting for: ${request}`),
  ].filter(Boolean);
  return (
    <section className="client-months">
      <div>
        <h2 className="client-part">Monthly books</h2>
        <p className={overdue ? 'late' : undefined}>{booksText(client)}</p>
        {facts.length > 0 && <p className="row-meta">{facts.join(' · ')}</p>}
        {!months.length && <p className="row-meta">Monthly accounting is not among the agreed services, or the client is paused.</p>}
      </div>
      {months.length > 0 && <MonthStrip client={client} today={client.today} count={12} />}
    </section>
  );
}

// ---------- What we still have to do ----------
function Todos({ client }) {
  const path = `/clients/${client.id}/tasks`;
  const add = useAction((fields) => post(path, fields), { onDone: (_, __, form) => form.reset() });
  const tick = useAction((id, done) => post(`${path}/${id}`, { done }));
  const drop = useAction((id) => remove(`${path}/${id}`));
  const [showDone, setShowDone] = useState(false);
  const problem = add.error || tick.error || drop.error;
  return (
    <Card title="What we still have to do" aside={client.todos.length > 0 && client.todos.length}>
      {client.todos.length ? (
        <ul className="rows">
          {client.todos.map((todo) => {
            const { icon, text, to, action } = todoOf(client.id, todo);
            return (
              <li className="row" key={todo.id || todo.kind + (todo.month || '')}>
                {todo.kind === 'task' ? <input className="tick" type="checkbox" checked={false} disabled={tick.busy} aria-label={`Done: ${text}`} onChange={() => tick.run(todo.id, true)} /> : <Icon name={icon} />}
                <span className="row-main"><span>{text}</span><Due todo={todo} today={client.today} /></span>
                {todo.kind === 'task' ? <ConfirmButton question={`Delete the task “${text}”?`} confirm="Delete task" onConfirm={() => drop.run(todo.id)}>Delete</ConfirmButton>
                  : to !== `/clients/${client.id}` && <Link className="btn-text" to={to}>{action}</Link>}
              </li>
            );
          })}
        </ul>
      ) : <Empty>Nothing at the moment. New transactions, messages and due dates appear here on their own.</Empty>}
      {!client.archived_at && (
        <form className="task-form" onSubmit={onSubmit(add.run)}>
          <input className="input" name="title" required maxLength={200} placeholder="Add a task…" aria-label="Task" />
          <input className="input" name="due" type="date" aria-label="Due" />
          <select className="input" name="repeat" aria-label="Repeat">
            <option value="">Once</option><option value="month">Every month</option><option value="quarter">Every quarter</option><option value="year">Every year</option>
          </select>
          <button className="btn btn-ink" type="submit" disabled={add.busy}>Add</button>
        </form>
      )}
      {problem && <Notice inline>{problem}</Notice>}
      <p className="card-note"><button className="btn-text btn-text-quiet" type="button" onClick={() => setShowDone(!showDone)}>{showDone ? 'Hide finished tasks' : 'Show finished tasks'}</button></p>
      {showDone && <DoneTasks path={path} onUndo={(id) => tick.run(id, false)} busy={tick.busy} />}
    </Card>
  );
}

function DoneTasks({ path, onUndo, busy }) {
  const { data } = useApi(`${path}/done`);
  if (!data) return null;
  return data.tasks.length ? (
    <ul className="rows">
      {data.tasks.map((task) => (
        <li className="row row-small" key={task.id}>
          <span className="row-main"><span>{task.title}</span><span className="row-meta">{joined(`Done ${brief(task.done_at)}`, task.done_by)}</span></span>
          <button className="btn-text btn-text-quiet" type="button" disabled={busy} onClick={() => onUndo(task.id)}>Open again</button>
        </li>
      ))}
    </ul>
  ) : <Empty>No finished task yet.</Empty>;
}

// ---------- What we know ----------
function Facts({ client, connection }) {
  const facts = [
    ['Email', client.email && <a href={mailto(client.email)}>{client.email}</a>],
    ['Phone', client.phone && <a href={`tel:${client.phone.replace(/[^\d+]/g, '')}`}>{client.phone}</a>],
    ['Website', client.website && <a href={client.website} target="_blank" rel="noreferrer">{client.website.replace(/^https?:\/\/(www\.)?|\/$/gi, '')}</a>],
    ['Address', client.address && <span className="prose">{client.address}</span>],
    ['Services', client.services.map((key) => SERVICES[key]).join(', ')],
    ['Monthly fee', client.monthly_fee && money(client.monthly_fee, client.country)],
    ['Client since', client.client_since && dateText(client.client_since)],
    ['Legal name', client.legal_name !== client.name && client.legal_name],
    ['Legal form', client.entity_type],
    ['Industry', client.industry],
    ['Financial year', client.year_end && `Ends in ${MONTHS[client.year_end - 1]}`],
    ['Accounting method', BASES[client.basis]],
    [TAX_NUMBERS[client.country], client.tax_number],
    ['Currency', connection?.company?.currency],
    ['Closed in QuickBooks', connection?.company?.closed_through && `Up to ${dateText(connection.company.closed_through)}`],
  ].filter(([, value]) => value);
  return (
    <Card title="Client data" aside={<Link to={`/clients/${client.id}/data`}>Edit</Link>}>
      {facts.length ? <dl className="facts facts-wide">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        : <Empty>Nothing entered yet. Add services, fee and contact details under “Edit”.</Empty>}
    </Card>
  );
}

export function Notes({ client }) {
  const path = `/clients/${client.id}/notes`;
  const { data } = useApi(path);
  const add = useAction((fields) => post(path, fields), { onDone: (_, __, form) => form.reset() });
  const drop = useAction((id) => remove(`${path}/${id}`));
  return (
    <Card title="Notes" aside="Only for us">
      <form className="form" onSubmit={onSubmit(add.run)}>
        <textarea className="input input-note" name="body" rows={2} maxLength={4000} required placeholder="Write a note…" aria-label="Note" />
        <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={add.busy}>Save note</button></div>
      </form>
      {(add.error || drop.error) && <Notice inline>{add.error || drop.error}</Notice>}
      {data?.notes.length > 0 && (
        <ul className="rows notes">
          {data.notes.map((note) => (
            <li className="row" key={note.id}>
              <span className="row-main"><span className="prose">{note.body}</span><span className="row-meta">{joined(note.author_name || 'Former colleague', brief(note.created_at))}</span></span>
              <ConfirmButton question="Delete this note? It cannot be restored." confirm="Delete note" onConfirm={() => drop.run(note.id)}>Delete</ConfirmButton>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
