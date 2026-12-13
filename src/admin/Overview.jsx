// The start page: what is waiting across all clients, and new inquiries.
import { useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../shared/api.js';
import { COUNTRIES, brief, greeting, joined, plural } from '../shared/format.js';
import { useCounts, useSession } from '../shared/start.jsx';
import { Card, Empty, Icon, Loaded, Page, Row, State } from '../shared/ui.jsx';
import { Due, todoOf } from './work.jsx';

const Stat = ({ to, number, label }) => <Link className="stat" to={to}><span className="stat-number">{number}</span><span className="stat-label">{label}</span></Link>;
const SHORT = 10;

function Todos({ todos, today }) {
  const [all, setAll] = useState(false);
  if (!todos.length) return <Empty>Nothing is waiting. Every client is up to date.</Empty>;
  return (
    <>
      <ul className="rows">
        {(all ? todos : todos.slice(0, SHORT)).map((todo) => {
          const { icon, text, to } = todoOf(todo.client.id, todo);
          return (
            <li key={todo.client.id + (todo.id || todo.kind + (todo.month || ''))}>
              <Link className="row" to={to}>
                <Icon name={icon} />
                <span className="row-main"><strong>{text}</strong><span className="row-meta">{todo.client.name}</span></span>
                <span className="row-side"><Due todo={todo} today={today} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
      {todos.length > SHORT && <p className="card-actions"><button className="btn-text" type="button" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${todos.length}`}</button></p>}
    </>
  );
}

export default function Overview() {
  const { user } = useSession();
  const counts = useCounts();
  return (
    <Loaded query={useApi('/overview', { every: 60 })} title="Overview">
      {({ stats, todos, waiting, inquiries, today }) => (
        <Page title="Overview" heading={greeting(user.name)} sub="What is waiting for you and the team.">
          <div className="stats">
            <Stat to="/clients?books=overdue" number={stats.overdue} label="Clients with overdue books" />
            <Stat to="/clients?books=open" number={stats.open} label="Clients with books to close" />
            <Stat to="/messages" number={counts.messages ?? 0} label="Clients waiting for an answer" />
            <Stat to="/inquiries" number={counts.inquiries ?? 0} label="New inquiries" />
          </div>
          <div className="grid grid-main">
            <Card title="What to do next" aside={<Link to="/clients">{plural(stats.clients, 'client')}</Link>}><Todos todos={todos} today={today} /></Card>
            <div className="stack">
              <Card title="Inquiries" aside={<Link to="/inquiries">All inquiries</Link>}>
                {inquiries.length ? (
                  <ul className="rows">
                    {inquiries.map((item) => (
                      <Row key={item.id} to={`/inquiries/${item.id}`} title={item.company || item.name} meta={joined(item.company && item.name, COUNTRIES[item.country])}
                        side={<><State of={item.status} /><span className="row-meta">{brief(item.created_at)}</span></>} />
                    ))}
                  </ul>
                ) : <Empty>No open inquiries. New ones from the contact form appear here.</Empty>}
              </Card>
              <Card title="Waiting for clients">
                {waiting.length ? (
                  <ul className="rows">
                    {waiting.map((item) => (
                      <Row key={item.id} to={`/clients/${item.id}`} title={item.name} text={joined(...item.requests.map(({ request }) => request), item.asked > 0 && `${plural(item.asked, 'question')} in the chat`)} />
                    ))}
                  </ul>
                ) : <Empty>Nothing is missing at the moment.</Empty>}
              </Card>
            </div>
          </div>
        </Page>
      )}
    </Loaded>
  );
}
