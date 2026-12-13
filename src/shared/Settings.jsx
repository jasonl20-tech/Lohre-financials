// Own settings: name and password. The same page in the portal and the admin area.
import { NewPasswordFields } from './access.jsx';
import { onSubmit, post, useAction } from './api.js';
import { useCounts, useSession } from './start.jsx';
import { Card, EmailField, Field, Page } from './ui.jsx';

export default function Settings() {
  const { user, setUser } = useSession();
  const counts = useCounts();
  const name = useAction((fields) => post('/account/name', fields), { done: 'Your name is saved.', onDone: (result) => setUser({ ...user, name: result.name }) });
  const password = useAction((fields) => post('/account/password', fields), {
    done: 'Your password is changed. Other devices are signed out.', onDone: (_, fields, form) => form.reset(),
  });
  return (
    <Page title="Settings" sub="Your name and your password." note={name.note || password.note} error={name.error || password.error}>
      <div className="grid grid-2">
        <Card title="Your details">
          <form className="form" onSubmit={onSubmit(name.run)}>
            <Field label="Name" name="name" defaultValue={user.name} required maxLength={120} autoComplete="name" />
            <EmailField defaultValue={user.email} readOnly hint={`You sign in with this address.${user.company ? ' To change it, message your account manager.' : ''}`} />
            <div className="form-actions"><button className="btn btn-rose" type="submit" disabled={name.busy}>Save name</button></div>
          </form>
        </Card>
        <Card title="Password">
          <form className="form" onSubmit={onSubmit(password.run)}>
            <input className="sr-only" type="email" name="username" defaultValue={user.email} autoComplete="username" tabIndex={-1} readOnly aria-hidden="true" />
            <Field label="Current password" name="current" type="password" required maxLength={200} autoComplete="current-password" />
            <NewPasswordFields />
            <div className="form-actions"><button className="btn btn-rose" type="submit" disabled={password.busy}>Change password</button></div>
          </form>
        </Card>
        {user.company && (
          <Card title="Your company">
            <dl className="facts">
              <div><dt>Company</dt><dd>{user.company.name}</dd></div>
              {user.company.location && <div><dt>Location</dt><dd>{user.company.location}</dd></div>}
              <div><dt>Account manager</dt><dd>{counts.manager || 'Lohre & Co. team'}</dd></div>
            </dl>
            <p className="card-note">Something changed? Tell your account manager under Messages.</p>
          </Card>
        )}
      </div>
    </Page>
  );
}
