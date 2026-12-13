import { useApi } from '../shared/api.js';
import { brief, excerpt } from '../shared/format.js';
import { Avatar, Card, Empty, Loaded, Page, Row } from '../shared/ui.jsx';

export default function Messages() {
  return (
    <Loaded query={useApi('/conversations', { every: 30 })} title="Messages">
      {({ conversations }) => (
        <Page title="Messages" sub="Conversations with clients, the latest first.">
          <Card>
            {conversations.length ? (
              <ul className="rows">
                {conversations.map((item) => (
                  <Row key={item.id} to={`/clients/${item.id}/messages`} lead={<Avatar name={item.name} />} title={item.name}
                    text={`${item.from_staff ? 'You: ' : ''}${excerpt(item.body, 120)}`}
                    side={<>
                      <span className="row-meta">{brief(item.created_at)}</span>
                      {item.unanswered > 0 && <span className="late">{item.unanswered} to answer</span>}
                    </>} />
                ))}
              </ul>
            ) : <Empty>No messages yet. Open a client to write the first one.</Empty>}
          </Card>
        </Page>
      )}
    </Loaded>
  );
}
