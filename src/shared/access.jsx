// Everything before sign-in: the sign-in itself and setting a password with a one-time link.
// There is no registration; the firm creates every account.
import { useEffect, useState } from 'react';
import { boot, onSubmit, post, useAction } from './api.js';
import { firstName } from './format.js';
import { EmailField, Field, Notice } from './ui.jsx';

const FIRM = 'Lohre & Co. Financial Group';
const VISUALS = {
  portal: { line: 'Your books, figures and messages', image: '/assets/client-portal-1200.webp', className: 'auth-shot' },
  admin: { line: 'Inquiries, clients and messages', image: '/assets/review-charts-1200.webp', className: 'auth-photo' },
};
const Support = () => <a href="mailto:support@lohregroup.com">support@lohregroup.com</a>;
const PASSWORD = { type: 'password', required: true, minLength: 12, maxLength: 200, autoComplete: 'new-password' };
export const PASSWORD_HINT = 'At least 12 characters. A few words in a row are easy to remember and hard to guess.';
export const NewPasswordFields = ({ label = 'New password', ...props }) => (
  <>
    <Field label={label} name="password" hint={PASSWORD_HINT} {...PASSWORD} {...props} />
    <Field label={`Repeat the ${label.toLowerCase()}`} name="repeat" {...PASSWORD} />
  </>
);

/** A form on the left, a picture on the right. */
function AccessPage({ area, title, heading, faded, intro, children }) {
  useEffect(() => { document.title = `${title} · Lohre & Co.`; }, [title]);
  const visual = VISUALS[area];
  return (
    <div className="auth">
      <div className="auth-panel">
        <a className="auth-logo" href={area === 'admin' ? '/' : `${boot.site}/`}><img src="/assets/logo.svg" alt={FIRM} width="170" height="40" /></a>
        <main className="auth-main">
          <h1>{heading} <span className="faded">{faded}</span></h1>
          {intro && <p className="auth-intro">{intro}</p>}
          {children}
        </main>
        <p className="auth-foot">
          {area === 'admin' ? `Internal area of ${FIRM}.` : (
            <><a href={`${boot.site}/`}>Back to the website</a> <a href={`${boot.site}/privacy/`}>Privacy</a> <a href={`${boot.site}/legal-notice/`}>Legal notice</a></>
          )}
        </p>
      </div>
      <div className={`auth-visual ${visual.className}`} aria-hidden="true">
        <p className="auth-visual-line">{visual.line} <span>in one place.</span></p>
        <div className="auth-pic"><img src={visual.image} alt="" /></div>
      </div>
    </div>
  );
}

export function Login({ area }) {
  // The page loads again after signing in, so everything starts fresh for this person
  const signIn = useAction((fields) => post('/login', fields), {
    onDone: () => (window.location.pathname.startsWith('/login') ? window.location.replace('/') : window.location.reload()),
  });
  return (
    <AccessPage area={area} title="Sign in" heading="Sign in" faded={area === 'admin' ? 'to the admin area.' : 'to your client portal.'}>
      {signIn.error && <Notice>{signIn.error}</Notice>}
      <form className="form" onSubmit={onSubmit(signIn.run)}>
        <EmailField autoComplete="username" autoFocus />
        <Field label="Password" name="password" type="password" required maxLength={200} autoComplete="current-password" />
        <button className="btn btn-ink btn-block" type="submit" disabled={signIn.busy}>Sign in</button>
      </form>
      <p className="auth-note">
        {area === 'admin' ? 'No password yet, or forgotten it? A colleague can create a new access link for you under Team.'
          : <>Your account manager sets up your access, so there is nothing to register. Forgotten your password? Email <Support /> and we send you a new link.</>}
      </p>
    </AccessPage>
  );
}

export function Invite({ area }) {
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [link, setLink] = useState(null);
  const [gone, setGone] = useState('');
  useEffect(() => { post('/link', { token }).then(setLink, (error) => setGone(error.status === 410 ? 'gone' : error.message)); }, [token]);
  const save = useAction((fields) => post('/link/use', { token, ...fields }), { onDone: () => window.location.replace('/') });

  if (gone && gone !== 'gone') return <Unavailable area={area} text={gone} />;
  if (gone) {
    return (
      <AccessPage area={area} title="Link not valid" heading="This link" faded="no longer works."
        intro={area === 'admin' ? 'Access links work once and for 7 days. A colleague can create a new one for you under Team.'
          : <>Access links work once and for 7 days. Email <Support /> and we send you a new one.</>}>
        <p><a className="btn btn-ink" href="/">Go to sign in</a></p>
      </AccessPage>
    );
  }
  if (!link) return null;
  const first = link.purpose === 'invite';
  return (
    <AccessPage area={area} title={first ? 'Set your password' : 'Choose a new password'}
      heading={first ? `Welcome, ${firstName(link.name)}.` : 'Choose'} faded={first ? 'Set your password.' : 'a new password.'}
      intro={first ? `After that you are signed in to ${area === 'admin' ? 'the admin area' : 'your client portal'}.` : 'After that you are signed in, and all other devices are signed out.'}>
      {save.error && <Notice>{save.error}</Notice>}
      <form className="form" onSubmit={onSubmit(save.run)}>
        <EmailField name="username" defaultValue={link.email} readOnly autoComplete="username" />
        <NewPasswordFields autoFocus />
        <button className="btn btn-ink btn-block" type="submit" disabled={save.busy}>Save password and sign in</button>
      </form>
    </AccessPage>
  );
}

export const Unavailable = ({ area, text = 'Please try again in a little while.' }) => (
  <AccessPage area={area} title="Not available" heading="Not available" faded="at the moment." intro={text}>
    <p><a className="btn btn-ink" href="/">Try again</a></p>
  </AccessPage>
);
