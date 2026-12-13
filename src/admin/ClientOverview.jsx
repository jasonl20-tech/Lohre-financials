// The overview of one client: how its books stand, what we still have to do, what was said and what happened.
import { useState } from 'react';
import { Link } from 'react-router';
import { onSubmit, post, remove, useAction, useApi } from '../shared/api.js';
import { BASES, MONTHS, SERVICES, TAX_NUMBERS, brief, dateText, dayText, joined, mailto, money, plural } from '../shared/format.js';
import { Card, ConfirmButton, Empty, Icon, Notice } from '../shared/ui.jsx';
import Chat from './ClientChat.jsx';
import { Events } from './ClientHistory.jsx';
import { InvoicesCard } from './ClientInvoices.jsx';
import { ConnectionCard, useBooks } from './QuickBooks.jsx';
import { Due, MonthStrip, booksText, todoOf } from './work.jsx';

export default function Overview({ client }) {
  const books = useBooks(client.id, client.archived_at);
  const path = `/clients/${client.id}`;
  return (
    <>
      <Books client={client} />
      <div className="grid grid-main">
        <div className="stack">
          <Todos client={client} />
          <Chat client={client} className="" threadClass="thread-short" aside={<Link to={`${path}/messages`}>Whole conversation</Link>} />
          <Latest client={client} />
        </div>
        <div className="stack">
          {books.data && !books.data.connection && <ConnectionCard client={client} books={books} />}
          <Facts client={client} />
          <InvoicesCard client={client} />
          <Access client={client} />
          <Notes client={client} />
          {books.data?.connection && <ConnectionCard client={client} books={books} />}
        </div>
      </div>
    </>
  );
}

// ---------- The books ----------
function Books({ client }) {
  const { books: { first, steps, overdue }, months, unsorted, asked, requests } = client;
  const facts = [
    first?.steps > 0 && `${first.steps} of ${steps} steps done`,
    months.length > 0 && unsorted > 0 && `${plural(unsorted, 'transaction')} without a category`,
    asked > 0 && `${plural(asked, 'question')} with the client`,
    ...requests.map(({ request }) => `Waiting for: ${request}`),
  ].filter(Boolean);
  return (
    <section className="card card-books">
      <div>
        <h2 className={`books-state${overdue ? ' late' : ''}`}>{booksText(client)}</h2>
        {facts.length > 0 && <p className="sub">{facts.join(' · ')}</p>}
        {!months.length && <p className="sub">Monthly accounting is not among the agreed services, or the client is paused.</p>}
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

// ---------- What happened ----------
function Latest({ client }) {
  const { data } = useApi(`/clients/${client.id}/history`);
  // Messages and notes have their own place on this page
  const events = data?.events.filter((event) => event.kind !== 'message' && event.kind !== 'note') || [];
  return (
    <Card title="History" aside={<Link to={`/clients/${client.id}/history`}>Everything</Link>}>
      {events.length ? <Events events={events.slice(0, 8)} /> : <Empty>{data ? 'Nothing has happened yet.' : 'Loading…'}</Empty>}
    </Card>
  );
}

// ---------- What we know ----------
function Facts({ client }) {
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
  ].filter(([, value]) => value);
  return (
    <Card title="Client data" aside={<Link to={`/clients/${client.id}/data`}>Edit</Link>}>
      {facts.length ? <dl className="facts facts-wide">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        : <Empty>Nothing entered yet. Add services, fee and contact details under “Edit”.</Empty>}
    </Card>
  );
}

function Access({ client }) {
  return (
    <Card title="Portal access" aside={<Link to={`/clients/${client.id}/access`}>Manage</Link>}>
      {client.people.length ? (
        <ul className="rows">
          {client.people.map((person) => (
            <li className="row row-small" key={person.id}>
              <span className="row-main"><span>{person.name}</span><span className="row-meta">{person.email}</span></span>
              <span className="row-side row-meta">{person.status !== 'active' ? 'Disabled' : person.last_login_at ? `Signed in ${dayText(person.last_login_at)}` : person.password_set_at ? 'Not signed in yet' : 'Invited'}</span>
            </li>
          ))}
        </ul>
      ) : <Empty>Nobody of this company can sign in yet.</Empty>}
    </Card>
  );
}

function Notes({ client }) {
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
