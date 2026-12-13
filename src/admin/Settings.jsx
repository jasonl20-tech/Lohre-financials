// Own settings in the admin area: name, password, and where one is signed in.
import { NewPasswordFields } from '../shared/access.jsx';
import { onSubmit, post, useAction, useApi } from '../shared/api.js';
import { brief } from '../shared/format.js';
import { useSession } from '../shared/start.jsx';
import { EmailField, Field, Icon, Notice, Page } from '../shared/ui.jsx';
import { Bar, Part } from './parts.jsx';

const find = (text, names) => names.find(([, sign]) => sign.test(text))?.[0];
/** "Chrome on Mac", from what a browser says about itself. */
function deviceOf(text = '') {
  const browser = find(text, [['Edge', /Edg/], ['Opera', /OPR\//], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]]) || 'A browser';
  const system = find(text, [['iPhone', /iPhone/], ['iPad', /iPad/], ['Android', /Android/], ['Mac', /Mac OS X|Macintosh/], ['Windows', /Windows/], ['Linux', /Linux/]]);
  return system ? `${browser} on ${system}` : browser;
}

function Devices() {
  const { data, error } = useApi('/account/devices', { every: 60 });
  const leave = useAction(() => post('/account/devices/leave'), { refresh: ['/account/devices'] });
  const others = data?.devices.filter((device) => !device.here).length;
  return (
    <Part title="Signed in on" action={others > 0 && <button className="btn-text" type="button" disabled={leave.busy} onClick={() => leave.run()}>Sign out others</button>}>
      {(error || leave.error) && <Notice inline>{error?.message || leave.error}</Notice>}
      <ul className="devices">
        {data?.devices.map((device, index) => (
          <li key={index}><strong>{deviceOf(device.user_agent || '')}</strong><span className="row-meta">since {brief(device.created_at)}</span>
            <span className={device.here ? 'cell-ok' : 'row-meta'}>{device.here ? <><Icon name="check" />This device</> : `Last active ${brief(device.last_seen_at)}`}</span></li>
        ))}
      </ul>
      <p className="field-hint">A device is signed out by itself after 12 hours without use.</p>
    </Part>
  );
}

export default function Settings() {
  const { user, setUser } = useSession();
  const name = useAction((fields) => post('/account/name', fields), { done: 'Your name is saved.', onDone: (result) => setUser({ ...user, name: result.name }) });
  const password = useAction((fields) => post('/account/password', fields), { done: 'Your password is changed. Other devices are signed out.', onDone: (_, fields, form) => form.reset() });
  const problem = name.error || password.error;
  const note = name.note || password.note;
  return (
    <Page title="Settings" bare>
      <Bar title="Settings" />
      {problem ? <Notice>{problem}</Notice> : note && <Notice kind="done">{note}</Notice>}
      <div className="dash-sheet">
        <Part title="You">
          <form className="form" onSubmit={onSubmit(name.run)}>
            <div className="form-row">
              <Field label="Name" name="name" defaultValue={user.name} required maxLength={120} autoComplete="name" hint="Clients see this name in the portal." />
              <EmailField defaultValue={user.email} readOnly hint="You sign in with this address." />
            </div>
            <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={name.busy}>Save name</button></div>
          </form>
        </Part>
        <Part title="Password">
          <form className="form form-password" onSubmit={onSubmit(password.run)}>
            <input className="sr-only" type="email" name="username" defaultValue={user.email} autoComplete="username" tabIndex={-1} readOnly aria-hidden="true" />
            <div className="form-three">
              <Field label="Current password" name="current" type="password" required maxLength={200} autoComplete="current-password" />
              <NewPasswordFields />
            </div>
            <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={password.busy}>Change password</button></div>
          </form>
        </Part>
        <Devices />
      </div>
    </Page>
  );
}
