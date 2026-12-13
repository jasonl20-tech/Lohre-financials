import { Link } from 'react-router';
import { post, useAction, useApi } from '../shared/api.js';
import Chart from '../shared/Chart.jsx';
import { greeting, joined, monthLabel } from '../shared/format.js';
import { useSession } from '../shared/start.jsx';
import { Avatar, Card, Compose, Empty, Loaded, Notice, Page, State, Thread } from '../shared/ui.jsx';
import { Manager } from './Messages.jsx';

function Month({ period }) {
  return (
    <li>
      <div className="books-line">
        <span className="books-text"><strong>{monthLabel(period.month)}</strong>{period.summary && <span>{period.summary}</span>}</span>
        <State of={period.status} />
      </div>
      {period.status !== 'closed' && period.progress != null && (
        <svg className="progress" viewBox="0 0 100 4" preserveAspectRatio="none" role="img" aria-label={`${period.progress} percent done`}>
          <rect className="progress-track" width="100" height="4" /><rect className="progress-value" width={period.progress} height="4" />
        </svg>
      )}
    </li>
  );
}

export default function Overview() {
  const { user } = useSession();
  const query = useApi('/overview', { every: 60 });
  const send = useAction((body) => post('/messages', { body }));
  const { company } = user;
  return (
    <Loaded query={query} title="Overview">
      {({ periods, messages }) => {
        const requests = periods.filter((period) => period.request && period.status !== 'closed');
        return (
          <Page title="Overview" heading={greeting(user.name)} sub={joined(company.name, company.location)} actions={<Avatar name={user.name} kind="rose" />}>
            {requests.map((period) => <Notice key={period.month}>For {monthLabel(period.month)} we still need: {period.request} <Link to="/documents">Send it here</Link></Notice>)}
            <div className="grid grid-books">
              <Card title="Your books">
                {periods.length ? <ul className="books">{periods.slice(0, 4).map((period) => <Month key={period.month} period={period} />)}</ul>
                  : <Empty>Your first month appears here as soon as we have started on your books.</Empty>}
              </Card>
              <Card title="Revenue and expenses"><Chart periods={periods} country={company.country} /></Card>
            </div>
            <div className="grid grid-talk">
              <Card title="Messages" aside={messages.length > 0 && <Link to="/messages">All messages</Link>}>
                {messages.length ? <Thread messages={messages} isOwn={(message) => message.author_id === user.id} /> : <Empty>Questions about your books? Write to us here.</Empty>}
                {send.error && <Notice inline>{send.error}</Notice>}
                <Compose send={send.run} busy={send.busy} />
              </Card>
              <Manager />
            </div>
          </Page>
        );
      }}
    </Loaded>
  );
}
