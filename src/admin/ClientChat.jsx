// The conversation with one client. The client reads and answers in the portal.
import { post, useAction, useApi } from '../shared/api.js';
import { useSession } from '../shared/start.jsx';
import { Card, Compose, Empty, Notice, Thread } from '../shared/ui.jsx';

export default function Chat({ client, aside, className = 'card-narrow', threadClass }) {
  const { user } = useSession();
  const path = `/clients/${client.id}/messages`;
  const { data, error } = useApi(path, { every: 15 });
  const send = useAction((body) => post(path, { body }));
  const settle = useAction(() => post(`${path}/settled`));
  return (
    <Card title="Chat" aside={aside} className={className}>
      {data?.messages.length ? <Thread messages={data.messages} isOwn={(message) => message.author_id === user.id} className={threadClass} />
        : <Empty>{error ? error.message : data ? 'No messages yet. What you write here appears in the client’s portal.' : 'Loading…'}</Empty>}
      {(send.error || settle.error) && <Notice inline>{send.error || settle.error}</Notice>}
      {!client.archived_at && <Compose send={send.run} busy={send.busy} placeholder={`Write to ${client.name}…`} />}
      {client.unanswered > 0 && <p className="card-note">Still to answer. <button className="btn-text" type="button" disabled={settle.busy} onClick={() => settle.run()}>No answer needed</button></p>}
    </Card>
  );
}
