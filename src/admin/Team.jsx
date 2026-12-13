import { useState } from 'react';
import { onSubmit, post, useAction, useApi } from '../shared/api.js';
import { useSession } from '../shared/start.jsx';
import { Card, EmailField, Field, Loaded, Page } from '../shared/ui.jsx';
import { LinkPanel, People } from './parts.jsx';

export default function Team() {
  const { user } = useSession();
  const [link, setLink] = useState(null);
  const add = useAction((fields) => post('/team', fields), { onDone: (result, _, form) => { setLink(result.link); form.reset(); } });
  return (
    <Loaded query={useApi('/team')} title="Team">
      {({ people }) => (
        <Page title="Team" sub="Colleagues who can sign in to the admin area." error={add.error}>
          {link && <div className="grid"><LinkPanel key={link.url} link={link} /></div>}
          <div className="grid grid-2">
            <Card title="People">
              <People people={people} path="/team" onLink={setLink}
                label={(person) => (person.is_owner ? 'Owner' : '')}
                locked={(person) => person.is_owner || person.id === user.id}
                protectedLink={(person) => person.is_owner && person.id !== user.id} />
            </Card>
            <Card title="Add a colleague">
              <form className="form" onSubmit={onSubmit(add.run)}>
                <div className="form-row"><Field label="Name" name="name" required maxLength={120} /><EmailField /></div>
                <p className="field-hint">Colleagues see all clients, inquiries and messages.</p>
                <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={add.busy}>Add and create link</button></div>
              </form>
            </Card>
          </div>
        </Page>
      )}
    </Loaded>
  );
}
