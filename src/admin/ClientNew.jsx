// A new client. A client exists here only together with its company in QuickBooks: this page says how that company
// comes into our QuickBooks, and its last button connects it. The client is then made from what QuickBooks knows.
import { Fragment, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApi } from '../shared/api.js';
import { firstName, mailto } from '../shared/format.js';
import { useSession } from '../shared/start.jsx';
import { Field, Icon, Page } from '../shared/ui.jsx';
import { ConnectButton, ConnectResult } from './QuickBooks.jsx';
import { Bar, Part } from './parts.jsx';

const REMEMBERED = 'lohre.quickbooks-email';
const HOME = 'https://qbo.intuit.com/app/clients';

const inviteText = (name, ours) => `Hello ${name ? firstName(name) : ''},

please give us access to your QuickBooks, so that we can do your accounting:

1. Sign in to QuickBooks Online.
2. Open Settings (the gear), then "Manage users".
3. Open "Accounting firms" and choose "Invite".
4. Enter this email address: ${ours}

We then accept the invitation.

Please also connect your bank accounts and cards in QuickBooks under "Transactions", "Bank transactions". Only you can do this, because your bank asks for your own sign-in.

Kind regards
Lohre & Co. Financial Group`;

const bankText = (name) => `Hello ${name ? firstName(name) : ''},

your QuickBooks is set up. You get an email from QuickBooks with an invitation. Please accept it and choose a password.

Then connect your bank accounts and cards under "Transactions", "Bank transactions". Only you can do this, because your bank asks for your own sign-in.

Kind regards
Lohre & Co. Financial Group`;

/** An email to the client, ready to send, with its text to look at first. */
function Mail({ text }) {
  return <details className="mail-text"><summary>Show the email</summary><p className="prose">{text}</p></details>;
}

function MailActions({ to, subject, text }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <a className="btn btn-ink" href={mailto(to || '', { subject, body: text })}><Icon name="mail" />Write email</a>
      <button className="btn-text" type="button" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}>{copied ? 'Copied' : 'Copy the text'}</button>
    </>
  );
}

const Out = ({ children }) => <a className="btn btn-line" href={HOME} target="_blank" rel="noreferrer">{children}<Icon name="out" /></a>;

export default function ClientNew() {
  const [search] = useSearchParams();
  const inquiryId = search.get('inquiry');
  const inquiry = useApi(`/inquiries/${inquiryId}`, { enabled: Boolean(inquiryId) }).data;
  const { data } = useApi('/quickbooks');
  const { user } = useSession();
  const [has, setHas] = useState(true);
  const [ours, setOurs] = useState(() => localStorage.getItem(REMEMBERED) || user.email || '');
  const remember = (event) => { setOurs(event.target.value); localStorage.setItem(REMEMBERED, event.target.value); };
  const invite = inviteText(inquiry?.name, ours);
  const bank = bankText(inquiry?.name);
  const title = inquiry ? `New client: ${inquiry.company || inquiry.name}` : 'New client';
  return (
    <Page title="New client" heading={title} bare>
      <Bar title={title} back={{ to: '/clients', label: 'All clients' }} />
      <ConnectResult />
      <div className="dash-sheet new-client">
        <Part title="How it works">
          <p>Every client here is a company in QuickBooks. You connect it once. The client then appears in your list, and its details, accounts and transactions come from QuickBooks by themselves.</p>
          {data && (!data.configured || data.environment === 'sandbox') && (
            <p className="late">Real clients cannot be connected yet, only Intuit’s test companies. <Link to="/quickbooks">See what is missing</Link></p>
          )}
        </Part>
        <Part title="Does the client use QuickBooks?">
          <div className="picks" role="group" aria-label="Does the client use QuickBooks?">
            <button type="button" aria-pressed={has} onClick={() => setHas(true)}>Yes, already</button>
            <button type="button" aria-pressed={!has} onClick={() => setHas(false)}>No, not yet</button>
          </div>
        </Part>
        {has ? (
          <Fragment key="has">
            <Part title="1. The client invites you" action={<MailActions to={inquiry?.email} subject="Access to your QuickBooks" text={invite} />}>
              <p>Send the client this email. It says where to click in QuickBooks to let you in as their accountant.</p>
              <Field label="Your login at QuickBooks (the client invites this address)" type="email" value={ours} onChange={remember} autoCapitalize="none" spellCheck={false} />
              <Mail text={invite} />
            </Part>
            <Part title="2. You accept" action={<Out>Open QuickBooks</Out>}>
              <p>You get an email from Intuit at {ours || 'that address'}. Open it and accept the invitation. The company is then in your client list at QuickBooks.</p>
            </Part>
          </Fragment>
        ) : (
          <Fragment key="new">
            <Part title="1. You create the company" action={<Out>Open QuickBooks</Out>}>
              <p>In your QuickBooks accountant login, open “Clients”, “Client list” and choose “Add client”. Enter the company and choose a subscription. There you also decide whether you or the client pay Intuit for it.</p>
            </Part>
            <Part title="2. The client connects the bank" action={<MailActions to={inquiry?.email} subject="Your new QuickBooks" text={bank} />}>
              <p>Only the client can do this, because the bank asks for their own sign-in. Until then no bank transactions arrive. Send the client this email.</p>
              <Mail text={bank} />
            </Part>
          </Fragment>
        )}
        <Part title="3. You connect it here" action={data?.configured && <ConnectButton inquiry={inquiryId}>Connect to QuickBooks</ConnectButton>}>
          <p>Press “Connect to QuickBooks” and sign in with the same QuickBooks login. Intuit shows your companies: choose the one of the client and approve. You then land on the page of the new client.</p>
        </Part>
        <Part title="After that">
          <p>On the page of the client, under “Client info”, enter the fee and give the client access to the portal. Then start with “Transactions” in the menu.</p>
        </Part>
      </div>
    </Page>
  );
}
