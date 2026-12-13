// Everything we keep about a client, one part below the other: company, contact, agreement, services, billing with our
// own invoices, accounting, portal access and QuickBooks. Each part is read first and opens as a form with "Edit".
import { useEffect, useState } from 'react';
import { onSubmit, post, useAction, useApi } from '../shared/api.js';
import { BASES, COUNTRIES, CURRENCIES, EVERY, MONTHS, SERVICES, STAGES, TAX_NUMBERS, dateText, exact, mailto, monthLabel } from '../shared/format.js';
import { ConfirmButton, EmailField, Empty, Field, Icon, Notice, Select, TextArea } from '../shared/ui.jsx';
import Invoices from './ClientInvoices.jsx';
import { ConnectionCard } from './QuickBooks.jsx';
import { LinkPanel, Part, People } from './parts.jsx';

/** The parts that have an address of their own, such as /clients/…/billing. */
export const PLACES = ['company', 'contact', 'agreement', 'services', 'billing', 'invoices', 'accounting-details', 'access', 'connection'];

/** The whole record as the server takes it; a form then changes its own fields only. */
const recordOf = (client) => ({
  ...Object.fromEntries(['name', 'country', 'location', 'legal_name', 'industry', 'entity_type', 'tax_number', 'phone', 'email', 'website', 'address', 'stage', 'client_since', 'year_end', 'basis', 'books_from', 'books_due_day',
    'services', 'service_terms', 'billing_name', 'billing_email', 'billing_address'].map((key) => [key, client[key] ?? ''])),
  manager: client.account_manager_id || '',
});

/** A part that can be edited. facts: [[label, value]], form: its fields, read: turns the form into fields of the record. */
function Editable({ client, id, title, facts, form, read = (fields) => fields, onEdit, children }) {
  const [open, setOpen] = useState(false);
  const save = useAction((fields) => post(`/clients/${client.id}`, { ...recordOf(client), ...fields }), { onDone: () => setOpen(false) });
  return (
    <Part id={id} title={title} action={!open && <button className="btn-text" type="button" onClick={() => { onEdit?.(); setOpen(true); }}>Edit</button>}>
      {open ? (
        <form className="form" onSubmit={onSubmit((fields, element) => save.run(read(fields, element)))}>
          {form}
          {save.error && <Notice inline>{save.error}</Notice>}
          <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={save.busy}>Save</button><button className="btn btn-line" type="button" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      ) : children || (
        <dl className="info-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || <span className="info-none">–</span>}</dd></div>)}</dl>
      )}
    </Part>
  );
}

export default function Info({ client, books, section }) {
  const { country } = client;
  const staff = useApi('/staff').data?.staff || [];
  useEffect(() => { if (PLACES.includes(section)) document.getElementById(section)?.scrollIntoView(); }, [section]);
  const locked = (name) => client.locked.includes(name);
  const hint = (name) => (locked(name) ? 'Comes from QuickBooks' : undefined);
  const text = (name, label, max, rest) => <Field label={label} name={name} defaultValue={client[name] || ''} maxLength={max} disabled={locked(name)} hint={hint(name)} {...rest} />;
  const choice = (name, label, options, rest) => <Select label={label} name={name} defaultValue={client[name] || ''} disabled={locked(name)} hint={hint(name)} options={options} {...rest} />;
  return (
    <div className="info">
      <Editable client={client} id="company" title="Company"
        facts={[['Name', client.name], ['Legal name', client.legal_name], ['Legal form', client.entity_type], ['Industry', client.industry], [TAX_NUMBERS[country], client.tax_number],
          ['Address', client.address && <span className="prose">{client.address}</span>], ['Location', client.location], ['Country', COUNTRIES[country]]]}
        form={<>
          <div className="form-row">{text('name', 'Name', 160, { required: true })}{text('legal_name', 'Legal name', 160)}</div>
          <div className="form-row">{text('entity_type', 'Legal form', 80, { placeholder: { us: 'LLC', uk: 'Limited company', uae: 'Free zone company' }[country] })}{text('industry', 'Industry', 80)}</div>
          <div className="form-row">{text('location', 'Location', 120)}{choice('country', 'Country', Object.entries(COUNTRIES))}</div>
          <div className="form-row">{text('tax_number', TAX_NUMBERS[country], 40, country === 'us' ? { hint: 'Only the EIN, never a social security number.' } : {})}
            <TextArea label="Address" name="address" defaultValue={client.address || ''} maxLength={400} rows={3} disabled={locked('address')} hint={hint('address')} /></div>
        </>} />
      <Editable client={client} id="contact" title="Contact"
        facts={[['Email', client.email && <a href={mailto(client.email)}>{client.email}</a>], ['Phone', client.phone && <a href={`tel:${client.phone.replace(/[^\d+]/g, '')}`}>{client.phone}</a>],
          ['Website', client.website && <a href={client.website} target="_blank" rel="noreferrer">{client.website.replace(/^https?:\/\/(www\.)?|\/$/gi, '')}</a>]]}
        form={<>
          <div className="form-row">{text('email', 'Email', 254, { type: 'email', autoCapitalize: 'none', spellCheck: false })}{text('phone', 'Phone', 40, { type: 'tel' })}</div>
          <div className="form-row">{text('website', 'Website', 200, { autoCapitalize: 'none', spellCheck: false, placeholder: 'example.com' })}</div>
        </>} />
      <Editable client={client} id="agreement" title="Working with us"
        facts={[['Status', STAGES[client.stage]], ['Client since', client.client_since && dateText(client.client_since)], ['Account manager', client.manager]]}
        form={<>
          <div className="form-row">{choice('stage', 'Status', Object.entries(STAGES))}{text('client_since', 'Client since', undefined, { type: 'date' })}</div>
          <div className="form-row"><Select label="Account manager" name="manager" defaultValue={client.account_manager_id || ''} key={staff.length} hint="The client sees this name in the portal." options={[['', 'No one yet'], ...staff.map((person) => [person.id, person.name])]} /></div>
        </>} />
      <Services client={client} />
      <Editable client={client} id="billing" title="Billing"
        facts={[['Invoices go to', client.billing_name || client.legal_name || client.name], ['Email for invoices', client.billing_email || client.email], ['Billing address', (client.billing_address || client.address) && <span className="prose">{client.billing_address || client.address}</span>]]}
        form={<>
          <div className="form-row">{text('billing_name', 'Invoices go to', 160, { placeholder: client.legal_name || client.name })}{text('billing_email', 'Email for invoices', 254, { type: 'email', placeholder: client.email || '', autoCapitalize: 'none', spellCheck: false })}</div>
          <div className="form-row"><TextArea label="Billing address" name="billing_address" defaultValue={client.billing_address || ''} placeholder={client.address || ''} maxLength={400} rows={4} hint="Leave a field empty to use the details of the company." /></div>
        </>} />
      <Part id="invoices" title="Our invoices"><Invoices client={client} /></Part>
      <Editable client={client} id="accounting-details" title="Accounting"
        facts={[['Financial year', client.year_end && `Ends in ${MONTHS[client.year_end - 1]}`], ['Method', BASES[client.basis]], ['First month we keep', monthLabel(client.books_from)], ['Months are closed by', `Day ${client.books_due_day} of the next month`]]}
        form={<>
          <div className="form-row">{choice('year_end', 'Financial year ends in', [['', 'Not set'], ...MONTHS.map((name, index) => [index + 1, name])])}{choice('basis', 'Method', [['', 'Not set'], ...Object.entries(BASES)])}</div>
          <div className="form-row">{choice('books_from', 'First month we keep', firstMonths(client.books_from), { hint: 'Months before are not listed.' })}
            {choice('books_due_day', 'Close each month by', Array.from({ length: 28 }, (_, index) => [index + 1, `Day ${index + 1} of the next month`]), { hint: 'Later than that, it is overdue.' })}</div>
        </>} />
      <Access client={client} />
      <Part id="connection" title="QuickBooks"><ConnectionCard client={client} books={books} /></Part>
      <Archive client={client} />
    </div>
  );
}

/** The months that can be the first one we keep: from two years back to next month, and the one that is chosen now. */
function firstMonths(chosen) {
  const now = new Date();
  const months = Array.from({ length: 26 }, (_, index) => new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1 - index, 1)).toISOString().slice(0, 10));
  return [...new Set([...months, chosen])].sort().reverse().map((month) => [month, monthLabel(month)]);
}

// ---------- Services: what was agreed, what it costs and how often it is billed ----------
const USUAL = { annual: 'year', setup: 'once', migration: 'once', cleanup: 'once' }; // how often a service is billed unless something else was agreed
const plain = (fee) => String(fee || '').replace(/\.00$/, '');

function Services({ client }) {
  const [keys, setKeys] = useState(client.services); // the services in the form
  const currency = CURRENCIES[client.country];
  const terms = client.service_terms;
  const left = Object.keys(SERVICES).filter((key) => !keys.includes(key));
  const read = (fields) => ({ services: keys, service_terms: Object.fromEntries(keys.map((key) => [key, { fee: fields[`${key}-fee`], every: fields[`${key}-every`], since: fields[`${key}-since`] }])) });
  return (
    <Editable client={client} id="services" title="Services and fees" read={read} onEdit={() => setKeys(client.services)} form={(
      <>
        {keys.length > 0 && (
          <div className="services">
            <div className="services-head" aria-hidden="true"><span>Service</span><span>Fee in {currency}</span><span>Billed</span><span>Valid from</span></div>
            {keys.map((key) => (
              <div className="services-row" key={key}>
                <strong>{SERVICES[key]}</strong>
                <input className="input" name={`${key}-fee`} inputMode="decimal" placeholder="0" aria-label={`${SERVICES[key]}: fee`} defaultValue={plain(terms[key]?.fee)} />
                <select className="input" name={`${key}-every`} aria-label={`${SERVICES[key]}: billed`} defaultValue={terms[key]?.every || USUAL[key] || 'month'}>{Object.entries(EVERY).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                <input className="input" name={`${key}-since`} type="date" aria-label={`${SERVICES[key]}: valid from`} defaultValue={terms[key]?.since || ''} />
                <button className="icon-plain" type="button" aria-label={`Remove ${SERVICES[key]}`} title="Remove" onClick={() => setKeys(keys.filter((other) => other !== key))}><Icon name="close" /></button>
              </div>
            ))}
          </div>
        )}
        {left.length > 0 && (
          <select className="input input-short" aria-label="Add a service" value="" onChange={(event) => setKeys([...keys, event.target.value])}>
            <option value="">Add a service…</option>
            {left.map((key) => <option key={key} value={key}>{SERVICES[key]}</option>)}
          </select>
        )}
        {keys.length > 0 && <p className="field-hint">When a fee goes up or down, enter the new fee and the day it starts. The months before keep the old one in the overview.</p>}
      </>
    )}>
      {client.services.length ? (
        <table className="table services-table">
          <thead><tr><th scope="col">Service</th><th scope="col">Billed</th><th scope="col">Valid from</th><th scope="col" className="num">Fee</th></tr></thead>
          <tbody>
            {client.services.map((key) => (
              <tr key={key}><th scope="row">{SERVICES[key]}</th><td data-label="Billed">{EVERY[terms[key]?.every || USUAL[key] || 'month']}</td><td data-label="Valid from">{terms[key]?.since ? dateText(terms[key].since) : '–'}</td>
                <td data-label="Fee" className="num">{terms[key]?.fee ? exact(terms[key].fee, currency) : 'No fee yet'}
                  {terms[key]?.earlier && <span className="row-meta">{terms[key].earlier.map((old) => `${exact(old.fee, currency)} until ${dateText(old.until)}`).join(', ')}</span>}</td></tr>
            ))}
          </tbody>
          {client.monthly_fee && <tfoot><tr><th scope="row" colSpan={3}>Every month</th><td className="num">{exact(client.monthly_fee, currency)}</td></tr></tfoot>}
        </table>
      ) : <Empty>No service agreed yet.</Empty>}
    </Editable>
  );
}

// ---------- Portal access ----------
function Access({ client }) {
  const path = `/clients/${client.id}`;
  const archived = Boolean(client.archived_at);
  const [link, setLink] = useState(null);
  const [open, setOpen] = useState(false);
  const add = useAction((fields) => post(`${path}/people`, fields), { onDone: (result) => { setLink(result.link); setOpen(false); } });
  return (
    <Part id="access" title="Portal access" action={!open && !archived && <button className="btn-text" type="button" onClick={() => setOpen(true)}>Add person</button>}>
      {link && <LinkPanel key={link.url} link={link} />}
      {open && (
        <form className="form" onSubmit={onSubmit(add.run)}>
          <div className="form-row"><Field label="Name" name="name" required maxLength={120} /><EmailField /></div>
          {add.error && <Notice inline>{add.error}</Notice>}
          <div className="form-actions"><button className="btn btn-ink" type="submit" disabled={add.busy}>Add and create link</button><button className="btn btn-line" type="button" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      )}
      {client.people.length ? <People people={client.people} path={`${path}/people`} onLink={setLink} protectedLink={() => archived} /> : !open && <Empty>Nobody of this company can sign in yet.</Empty>}
    </Part>
  );
}

function Archive({ client }) {
  const archive = useAction((archived) => post(`/clients/${client.id}/archive`, { archived }));
  return (
    <Part title="Archive">
      {archive.error && <Notice inline>{archive.error}</Notice>}
      <p>{client.archived_at ? <button className="btn btn-line" type="button" disabled={archive.busy} onClick={() => archive.run(false)}>Restore client</button> : (
        <ConfirmButton className="btn btn-line" question={`Archive ${client.name}? Its people are signed out and cannot sign in any more. Books and messages stay, and you can restore the client at any time.`}
          confirm="Archive client" onConfirm={() => archive.run(true)}>Archive client</ConfirmButton>
      )}</p>
    </Part>
  );
}
