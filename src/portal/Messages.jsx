import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { post, useAction, useApi } from '../shared/api.js';
import { useCounts, useSession } from '../shared/start.jsx';
import { Card, Compose, Empty, FirmAvatar, Loaded, Notice, Page, Thread } from '../shared/ui.jsx';

/** Who looks after this company. */
export function Manager() {
  const { manager } = useCounts();
  return (
    <Card title="Your account manager">
      <div className="manager">
        <FirmAvatar large />
        <p><strong>{manager || 'Lohre & Co. team'}</strong><span>Replies within one business day</span></p>
      </div>
    </Card>
  );
}

export default function Messages() {
  const { user } = useSession();
  const queries = useQueryClient();
  const query = useApi('/messages', { every: 15 });
  const send = useAction((body) => post('/messages', { body }));
  const last = query.data?.messages.at(-1)?.id;
  useEffect(() => { if (last) queries.invalidateQueries({ queryKey: ['/counts'] }); }, [last, queries]);
  return (
    <Loaded query={query} title="Messages">
      {({ messages }) => (
        <Page title="Messages" sub="Ask us anything about your books. We reply within one business day.">
          <div className="grid grid-talk">
            <Card>
              {messages.length ? <Thread messages={messages} isOwn={(message) => message.author_id === user.id} /> : <Empty>No messages yet. Write the first one here.</Empty>}
              {send.error && <Notice inline>{send.error}</Notice>}
              <Compose send={send.run} busy={send.busy} />
            </Card>
            <Manager />
          </div>
        </Page>
      )}
    </Loaded>
  );
}
