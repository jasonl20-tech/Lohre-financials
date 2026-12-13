// The overview of one client: how its monthly books stand, what we still have to do, whom to talk to and what happened last.
import { useState } from 'react';
import { Link } from 'react-router';
import { onSubmit, post, remove, useAction, useApi } from '../shared/api.js';
import { SERVICES, brief, joined, mailto, plural } from '../shared/format.js';
import { Card, ConfirmButton, Empty, Icon, Notice } from '../shared/ui.jsx';
import { Events } from './ClientHistory.jsx';
import { ConnectionCard } from './QuickBooks.jsx';
import { Due, MonthStrip, booksText, todoOf } from './work.jsx';

export default function Overview({ client, books }) {
  return (
    <>
      {books.data && !books.data.connection && <div className="grid"><ConnectionCard client={client} books={books} /></div>}
      <Monthly client={client} />
      <div className="grid grid-client">
        <div className="stack"><Todos client={client} /><Latest client={client} /></div>
        <div className="stack"><Contact client={client} /><Notes client={client} /></div>
      </div>
    </>
  );
}

// ---------- The months we keep ----------
function Monthly({ client }) {
  const { books: { overdue }, months, unsorted, asked, requests } = client;
  const facts = [
    months.length > 0 && unsorted > 0 && `${plural(unsorted, 'bank line')} to post`,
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

// ---------- Who it is ----------
function Contact({ client }) {
  const facts = [
    ...client.people.filter((person) => person.status === 'active').slice(0, 3).map((person) => [person.name, <a href={mailto(person.email)}>{person.email}</a>]),
    ['Email', client.email && <a href={mailto(client.email)}>{client.email}</a>],
    ['Phone', client.phone && <a href={`tel:${client.phone.replace(/[^\d+]/g, '')}`}>{client.phone}</a>],
    ['Account manager', client.manager || 'No one yet'],
    ['Services', client.services.map((key) => SERVICES[key]).join(', ')],
  ].filter(([, value]) => value);
  return (
    <Card title="Contact" aside={<Link to={`/clients/${client.id}/info`}>Client info</Link>}>
      <dl className="facts facts-wide">{facts.map(([label, value], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </Card>
  );
}

// ---------- What happened last ----------
function Latest({ client }) {
  const { data } = useApi(`/clients/${client.id}/history`);
  return (
    <Card title="What happened last" aside={data?.events.length > 6 && <Link to={`/clients/${client.id}/history`}>Whole history</Link>}>
      {data && (data.events.length ? <Events events={data.events.slice(0, 6)} /> : <Empty>Nothing here yet.</Empty>)}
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
