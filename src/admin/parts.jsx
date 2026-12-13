// Parts several admin pages use: a fresh access link, the list of people, the record of a company.
import { useState } from 'react';
import { onSubmit, post, useAction, useApi } from '../shared/api.js';
import { BASES, COUNTRIES, CURRENCIES, MONTHS, SERVICES, STAGES, TAX_NUMBERS, dateText, dateTime, firstName, joined, mailto, monthLabel } from '../shared/format.js';
import { Card, ConfirmButton, Field, Icon, Notice, Select, TextArea } from '../shared/ui.jsx';

/** An access link is shown once, right after it was created. The database keeps only its fingerprint. */
export function LinkPanel({ link, children }) {
  const [copied, setCopied] = useState(false);
  const first = link.purpose === 'invite';
  const place = link.client ? 'client portal' : 'admin area';
  const subject = first ? `Your access to the Lohre & Co. ${place}` : 'Choose a new password';
  const body = `Hello ${firstName(link.name)},\n\n${first ? `your access to our ${place} is ready. Please choose your password here:` : 'please choose a new password here:'}\n${link.url}\n\nThe link works once and for ${link.days} days.\n\nKind regards\nLohre & Co. Financial Group`;
  return (
    <Card title={`Access link for ${link.name}`} className="card-narrow">
      <p>Send this link to {link.email}. It works once and for {link.days} days, and it is shown only now.</p>
      <div className="copy">
        <input className="input" readOnly value={link.url} aria-label="Access link" onFocus={(event) => event.target.select()} />
        <button className="btn btn-ink" type="button" onClick={() => navigator.clipboard.writeText(link.url).then(() => setCopied(true), () => {})}>
          <Icon name={copied ? 'check' : 'copy'} />{copied ? 'Copied' : 'Copy'}
        </button>
        <a className="btn btn-line" href={mailto(link.email, { subject, body })}><Icon name="mail" />Write email</a>
      </div>
      {children}
    </Card>
  );
}

const accessOf = (person) => {
  if (person.status !== 'active') return 'Access disabled';
  if (person.last_login_at) return `Last signed in ${dateTime(person.last_login_at)}`;
  if (person.password_set_at) return 'Password set';
  return person.link_until ? `Invited, link works until ${dateText(person.link_until)}` : 'No password yet, needs a new link';
};

/** People with access. path: where their actions live, e.g. "/team". */
export function People({ people, path, locked = () => false, protectedLink = () => false, label = () => '', onLink }) {
  const link = useAction((person) => post(`${path}/${person.id}/link`), { onDone: (result) => onLink(result.link) });
  const status = useAction((person, value) => post(`${path}/${person.id}/status`, { status: value }));
  return (
    <>
      {(link.error || status.error) && <Notice inline>{link.error || status.error}</Notice>}
      <ul className="rows">
        {people.map((person) => (
          <li className="row" key={person.id}>
            <span className="row-main">
              <strong>{person.name}</strong>
              <span className="row-meta">{joined(label(person), person.email)}</span>
              <span className="row-meta">{accessOf(person)}</span>
            </span>
            <span className="row-actions">
              {person.status === 'active' && !protectedLink(person) && (
                person.password_set_at ? (
                  <ConfirmButton className="btn-text" question={`Create a link with which ${person.name} can choose a new password?`} confirm="Create link" onConfirm={() => link.run(person)}>New password link</ConfirmButton>
                ) : <button className="btn-text" type="button" disabled={link.busy} onClick={() => link.run(person)}>New access link</button>
              )}
              {!locked(person) && (person.status === 'active' ? (
                <ConfirmButton question={`Disable the access of ${person.name}? They are signed out everywhere.`} confirm="Disable access" onConfirm={() => status.run(person, 'disabled')}>Disable</ConfirmButton>
              ) : <button className="btn-text" type="button" disabled={status.busy} onClick={() => status.run(person, 'active')}>Enable</button>)}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The months that can be the first one we keep: from two years back to next month, and the one that is chosen now. */
function firstMonths(chosen) {
  const now = new Date();
  const months = Array.from({ length: 26 }, (_, index) => new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1 - index, 1)).toISOString().slice(0, 10));
  return [...new Set([...months, chosen])].sort().reverse().map((month) => [month, monthLabel(month)]);
}

/** The fields a new client starts with: name, country, location and account manager. */
export function CompanyBasics({ company = {}, managerId, onCountry }) {
  const locked = (name) => company.locked?.includes(name);
  const staff = useApi('/staff').data?.staff;
  return (
    <>
      <Field label="Company name" name="name" defaultValue={company.name} required maxLength={160} disabled={locked('name')} />
      <div className="form-row">
        <Select label="Country" name="country" defaultValue={company.country || ''} required disabled={locked('country')} onChange={(event) => onCountry?.(event.target.value)}
          options={[...(company.country ? [] : [['', 'Please choose']]), ...Object.entries(COUNTRIES)]} />
        <Field label="Location" name="location" defaultValue={company.location || ''} maxLength={120} placeholder="City" disabled={locked('location')} />
      </div>
      {staff && (
        <Select label="Account manager" name="manager" defaultValue={managerId || ''} hint="The client sees this name in the portal."
          options={[['', 'No one yet'], ...staff.map((person) => [person.id, person.name])]} />
      )}
    </>
  );
}

/** The whole record of a company as a form. */
export function CompanyForm({ company, onSave, busy }) {
  const [country, setCountry] = useState(company.country);
  const locked = (name) => company.locked.includes(name);
  const text = (name, label, max, rest) => <Field label={label} name={name} defaultValue={company[name] || ''} maxLength={max} disabled={locked(name)} {...rest} />;
  return (
    <form className="form" onSubmit={onSubmit((fields, form) => onSave({ ...fields, services: new FormData(form).getAll('services') }))}>
      {company.locked.length > 0 && <p className="form-lead">Grey fields come from QuickBooks. Change them there, and they change here.</p>}
      <div className="grid grid-2">
        <div className="stack">
          <Card title="Company">
            <div className="form">
              <CompanyBasics company={company} managerId={company.account_manager_id} onCountry={setCountry} />
              {text('legal_name', 'Legal name', 160)}
              <div className="form-row">{text('entity_type', 'Legal form', 80, { placeholder: { us: 'LLC', uk: 'Limited company', uae: 'Free zone company' }[country] })}{text('industry', 'Industry', 80)}</div>
            </div>
          </Card>
          <Card title="Contact">
            <div className="form">
              <div className="form-row">{text('email', 'Email', 254, { type: 'email', autoCapitalize: 'none', spellCheck: false })}{text('phone', 'Phone', 40, { type: 'tel' })}</div>
              {text('website', 'Website', 200, { autoCapitalize: 'none', spellCheck: false, placeholder: 'example.com' })}
              <TextArea label="Address" name="address" defaultValue={company.address || ''} maxLength={400} rows={3} disabled={locked('address')} />
            </div>
          </Card>
        </div>
        <div className="stack">
          <Card title="Agreement">
            <div className="form">
              <div className="form-row">
                <Select label="Status" name="stage" defaultValue={company.stage} options={Object.entries(STAGES)} />
                <Field label="Client since" name="client_since" type="date" defaultValue={company.client_since || ''} />
              </div>
              <Field label={`Monthly fee in ${CURRENCIES[country]}`} name="monthly_fee" inputMode="decimal" defaultValue={company.monthly_fee ? String(company.monthly_fee).replace(/\.00$/, '') : ''} />
              <fieldset className="checks">
                <legend className="field-label">Services</legend>
                {Object.entries(SERVICES).map(([key, label]) => (
                  <label className="check" key={key}><input type="checkbox" name="services" value={key} defaultChecked={company.services.includes(key)} />{label}</label>
                ))}
              </fieldset>
            </div>
          </Card>
          <Card title="Accounting">
            <div className="form">
              <div className="form-row">
                <Select label="Financial year ends in" name="year_end" defaultValue={company.year_end || ''} disabled={locked('year_end')} options={[['', 'Not set'], ...MONTHS.map((name, index) => [index + 1, name])]} />
                <Select label="Accounting method" name="basis" defaultValue={company.basis || ''} disabled={locked('basis')} options={[['', 'Not set'], ...Object.entries(BASES)]} />
              </div>
              {text('tax_number', TAX_NUMBERS[country], 40, country === 'us' ? { hint: 'Only the EIN, never a social security number.' } : {})}
              <div className="form-row">
                <Select label="First month we keep" name="books_from" defaultValue={company.books_from} hint="Months before are not listed." options={firstMonths(company.books_from)} />
                <Select label="Close each month by" name="books_due_day" defaultValue={company.books_due_day} hint="Later than that, it is overdue." options={Array.from({ length: 28 }, (_, index) => [index + 1, `Day ${index + 1} of the next month`])} />
              </div>
            </div>
          </Card>
          <div className="form-actions"><button className="btn btn-rose" type="submit" disabled={busy}>Save record</button></div>
        </div>
      </div>
    </form>
  );
}
