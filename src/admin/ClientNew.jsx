// A new client. A client exists here only together with its company in QuickBooks: this page says how that company
// comes into our QuickBooks, and its last button connects it. The client is then made from what QuickBooks knows.
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApi } from '../shared/api.js';
import { firstName, mailto } from '../shared/format.js';
import { useSession } from '../shared/start.jsx';
import { Card, Field, Icon, Page } from '../shared/ui.jsx';
import { ConnectButton, ConnectResult } from './QuickBooks.jsx';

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

function Mail({ to, subject, body }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="card-actions">
      <a className="btn btn-line" href={mailto(to || '', { subject, body })}><Icon name="mail" />Write email to the client</a>
      <button className="btn btn-line" type="button" onClick={() => navigator.clipboard.writeText(body).then(() => setCopied(true), () => {})}><Icon name={copied ? 'check' : 'copy'} />{copied ? 'Copied' : 'Copy text'}</button>
    </div>
  );
}

const Accountant = ({ children }) => <a className="out" href={HOME} target="_blank" rel="noreferrer">{children}<Icon name="out" /></a>;

export default function ClientNew() {
  const [search] = useSearchParams();
  const inquiryId = search.get('inquiry');
  const inquiry = useApi(`/inquiries/${inquiryId}`, { enabled: Boolean(inquiryId) }).data;
  const { data } = useApi('/quickbooks');
  const { user } = useSession();
  const [has, setHas] = useState(true);
  const [ours, setOurs] = useState(() => localStorage.getItem(REMEMBERED) || user.email || '');
  const remember = (event) => { setOurs(event.target.value); localStorage.setItem(REMEMBERED, event.target.value); };
  const connect = (
    <li>
      <strong>Connect it here</strong>
      <p>Intuit opens. Sign in with the QuickBooks login that has this client, choose the client’s company and approve. The client is then created here with everything from QuickBooks: company details, accounts, bank transactions, invoices and reports.</p>
      {data?.configured === false
        ? <p className="late">This does not work yet: our own app at Intuit is missing. <Link to="/quickbooks">See what is missing</Link></p>
        : <div className="card-actions"><ConnectButton inquiry={inquiryId}>Connect company</ConnectButton></div>}
    </li>
  );
  return (
    <Page title="New client" heading={inquiry ? `New client: ${inquiry.company || inquiry.name}` : 'New client'} back={{ to: '/clients', label: 'All clients' }}>
      <ConnectResult />
      <div className="tiles tiles-2 tiles-new">
        <button className="tile" type="button" aria-pressed={has} onClick={() => setHas(true)}><strong className="tile-title">The client already has QuickBooks</strong><span className="tile-note">They invite us as their accountant</span></button>
        <button className="tile" type="button" aria-pressed={!has} onClick={() => setHas(false)}><strong className="tile-title">The client has no QuickBooks yet</strong><span className="tile-note">We create their company in QuickBooks</span></button>
      </div>
      <Card>
        {has ? (
          <ol className="guide" key="has">
            <li>
              <strong>The client invites us</strong>
              <p>In their own QuickBooks, under Settings, Manage users, Accounting firms. Send them the steps:</p>
              <Field label="Email of our QuickBooks Accountant login" type="email" value={ours} onChange={remember} autoCapitalize="none" spellCheck={false} />
              <Mail to={inquiry?.email} subject="Access to your QuickBooks" body={inviteText(inquiry?.name, ours)} />
            </li>
            <li>
              <strong>We accept the invitation</strong>
              <p>An email from Intuit arrives at {ours || 'that address'}. Open it and accept. The company is then in <Accountant>our client list at QuickBooks</Accountant>.</p>
            </li>
            {connect}
          </ol>
        ) : (
          <ol className="guide" key="new">
            <li>
              <strong>Create the company in QuickBooks</strong>
              <p>Open <Accountant>our client list at QuickBooks</Accountant>, choose “Add client”, enter the company and choose a subscription. There you also decide whether we or the client pay Intuit for it.</p>
            </li>
            <li>
              <strong>The client connects the bank</strong>
              <p>Invite the client there as company admin. Only the client can connect the bank accounts, because the bank asks for their own sign-in. Without this, no bank transactions arrive.</p>
              <Mail to={inquiry?.email} subject="Your new QuickBooks" body={bankText(inquiry?.name)} />
            </li>
            {connect}
          </ol>
        )}
      </Card>
    </Page>
  );
}
