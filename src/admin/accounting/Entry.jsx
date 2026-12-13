// A new entry in the books: an expense, a bill, an invoice, money in, a transfer or a journal entry, and the payment of
// an open invoice or bill. It is recorded in QuickBooks at once and can be taken back for a day.
import { useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { post, useAction, useApi } from '../../shared/api.js';
import { exact, figure, joined } from '../../shared/format.js';
import { Card, Empty, Field, Icon, Notice } from '../../shared/ui.jsx';
import { lastDay } from '../work.jsx';
import { AccountOptions, Reading, Screen, categoriesFor, isMoney, useClient } from './parts.jsx';

/** kind: [name, when it is used]. received and paid are opened from the lists of open invoices and bills. */
export const ENTRY_KINDS = {
  expense: ['Expense', 'Already paid by bank or card'],
  bill: ['Bill', 'From a supplier, paid later'],
  invoice: ['Invoice', 'To a customer, paid later'],
  deposit: ['Money in', 'On the bank, without an invoice'],
  transfer: ['Transfer', 'Between two own accounts'],
  journal: ['Journal entry', 'Debit and credit by hand'],
};
const PAYMENTS = { received: ['Payment of an invoice', 'invoices'], paid: ['Payment of a bill', 'bills'] };

export default function NewEntry({ item: kind }) {
  const { at, tell } = useClient();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const [count, setCount] = useState(0); // a new form after each entry
  const payment = PAYMENTS[kind];
  if (payment) {
    const list = at(`documents/${payment[1]}`);
    return (
      <Screen title={payment[0]} entry={false} back={{ to: list, label: 'Invoices and bills' }}>
        <Card className="card-narrow"><EntryForm kind={kind} target={search.get('target')} onRecorded={(...done) => { tell(...done); navigate(list); }} /></Card>
      </Screen>
    );
  }
  return (
    <Screen title="New entry" sub="It stands in QuickBooks at once." entry={false}>
      <nav className="tiles tiles-6" aria-label="Kind of entry">
        {Object.entries(ENTRY_KINDS).map(([key, [name, text]]) => (
          <Link className="tile" key={key} to={at(`new/${key}`)} aria-current={key === kind ? 'page' : undefined}><strong className="tile-title">{name}</strong><span className="tile-note">{text}</span></Link>
        ))}
      </nav>
      {ENTRY_KINDS[kind] && <Card className="card-entry"><EntryForm key={`${kind}/${count}`} kind={kind} onRecorded={(...done) => { tell(...done); setCount(count + 1); }} /></Card>}
    </Screen>
  );
}

const LINE = { account: '', item: '', amount: '', tax: '', text: '', side: 'debit', who: '' };
const amountOf = (text) => Number(String(text).replace(/[,\s]/g, '')) || 0;
const BUYS = ['expense', 'bill']; // entries with a supplier

/**
 * The form for one kind of entry. document: a file that is attached to it. target: the invoice or bill that is paid.
 * onRecorded(text, undo): called when it stands in QuickBooks.
 */
export function EntryForm({ kind, document, target, onRecorded }) {
  const { path, client, month, today } = useClient();
  const choices = useApi(`${path}/choices`);
  const unpaid = useApi(`${path}/unpaid`, { enabled: Boolean(target) });
  const [request] = useState(() => crypto.randomUUID()); // with it the same entry is never recorded twice
  const [who, setWho] = useState(null);
  const [lines, setLines] = useState(() => (kind === 'journal' ? [{ ...LINE, key: 0 }, { ...LINE, key: 1, side: 'credit' }] : [{ ...LINE, key: 0 }]));
  const save = useAction((form) => post(`${path}/entry`, form), {
    onDone: (made) => onRecorded(
      [`Recorded: ${joined(made.name, exact(made.total, made.currency)).replace(' · ', ', ')}.`, made.total !== made.expected && `QuickBooks worked out ${exact(made.total, made.currency)} instead of ${exact(made.expected, made.currency)}.`,
        made.attached === false && 'The document could not be attached to it.'].filter(Boolean).join(' '),
      () => post(`${path}/entry/undo`, { entity: made.entity, id: made.id })),
  });
  if (!choices.data) return <Reading query={choices} />;
  const { accounts, currency, vat, vendors, customers, items, taxes } = choices.data;
  const isPayment = Boolean(PAYMENTS[kind]);
  const isJournal = kind === 'journal';
  const paid = isPayment && unpaid.data?.[PAYMENTS[kind][1]].items.find((entry) => entry.id === target);
  if (isPayment && !paid) return unpaid.data ? <Empty>This is already paid.</Empty> : <Reading query={unpaid} />;

  const buys = BUYS.includes(kind);
  const names = buys ? vendors : customers;
  const known = document && names.find((entry) => `${document.name} ${document.note || ''}`.toLowerCase().includes(entry.name.toLowerCase()));
  const name = who ?? known?.name ?? '';
  const codes = vat && ['expense', 'bill', 'invoice', 'deposit'].includes(kind) ? taxes.filter((code) => (buys ? code.purchases : code.sales) !== null) : [];
  const set = (key, change) => setLines(lines.map((line) => (line.key === key ? { ...line, ...change } : line)));
  const sum = (side) => Math.round(lines.filter((line) => !side || line.side === side).reduce((total, line) => total + amountOf(line.amount), 0) * 100) / 100;
  const own = accounts.filter(isMoney);
  // The end of the month that is worked on. A document says itself when it was, and nothing is paid before it was written.
  const isClosed = client.months.some((entry) => entry.month === month && entry.state === 'closed');
  const usual = lastDay(month) < today && !isClosed ? lastDay(month) : today;
  const day = document ? '' : paid && paid.date > usual ? today : usual;

  function submit(event) {
    event.preventDefault();
    const { date, due, number, memo, account, to, amount } = Object.fromEntries(new FormData(event.currentTarget));
    save.run({
      request, kind, date, due, number, memo, account, to, amount, target, document: document?.id, name: personOf(names, name),
      lines: kind === 'transfer' ? [{ amount }] : isPayment ? undefined : lines.map(({ who: person, account: category, ...line }) => ({ ...line, account: category, name: personOf(namesOf(accounts, category, choices.data), person) })),
    });
  }
  const money = (label, field) => (
    <label className="field"><span className="field-label">{label}</span>
      <select className="input" name={field} required defaultValue={own.length === 1 ? own[0].id : ''}><option value="">Choose the account</option><AccountOptions accounts={own} /></select>
    </label>
  );
  return (
    <form className="form entry" onSubmit={submit}>
      {isPayment && <p className="form-lead">{joined(paid.name, paid.number && `No. ${paid.number}`, `${exact(paid.amount, paid.currency || currency)} open`)}</p>}
      <div className="form-row form-three">
        {kind === 'expense' && money('Paid from', 'account')}
        {(kind === 'deposit' || kind === 'received') && money('Arrived on', 'account')}
        {kind === 'paid' && money('Paid from', 'account')}
        {kind === 'transfer' && <>{money('From', 'account')}{money('To', 'to')}</>}
        {['expense', 'bill', 'invoice', 'deposit'].includes(kind) && <NameField label={buys ? 'Supplier' : 'Customer'} names={names} value={name} onChange={setWho} required={kind === 'bill' || kind === 'invoice'} />}
        <Field label="Date" name="date" type="date" required max={today} defaultValue={day} />
        {(kind === 'bill' || kind === 'invoice') && <Field label="Due" name="due" type="date" hint="Empty: by the terms in QuickBooks" />}
        {kind === 'transfer' && <Field label={`Amount in ${currency}`} name="amount" inputMode="decimal" autoComplete="off" required />}
        {isPayment && <Field label={`Amount in ${paid.currency || currency}`} name="amount" inputMode="decimal" autoComplete="off" required defaultValue={figure(paid.amount)} />}
        {!isPayment && kind !== 'transfer' && kind !== 'deposit' && <Field label="Number" name="number" maxLength={21} autoComplete="off" hint={kind === 'invoice' ? 'Empty: the next one in QuickBooks' : undefined} />}
      </div>

      {!isPayment && kind !== 'transfer' && (
        <fieldset className={`entry-lines${isJournal ? ' is-journal' : codes.length ? ' has-tax' : ''}`}>
          <legend className="sr-only">Lines</legend>
          <div className="entry-line entry-head" aria-hidden="true">
            <span>{isJournal ? 'Account' : kind === 'invoice' ? 'Product or service' : 'Category'}</span><span>Text</span>
            {codes.length > 0 && <span>VAT</span>}
            {isJournal ? <><span>Debit</span><span>Credit</span></> : <span>{codes.length ? 'Amount with VAT' : 'Amount'}</span>}<span />
          </div>
          {lines.map((line) => (
            <Line key={line.key} {...{ line, kind, accounts, items, codes }} set={(change) => set(line.key, change)} people={namesOf(accounts, line.account, choices.data)}
              onRemove={lines.length > (isJournal ? 2 : 1) ? () => setLines(lines.filter((entry) => entry.key !== line.key)) : null} />
          ))}
          <div className="entry-foot">
            <button className="btn-text" type="button" onClick={() => setLines([...lines, { ...LINE, key: lines.at(-1).key + 1, tax: lines.at(-1).tax }])}>Add a line</button>
            {isJournal ? <span className={sum('debit') === sum('credit') ? '' : 'late'}>Debit {figure(sum('debit'))}, credit {figure(sum('credit'))}</span> : <span>Total <strong>{exact(sum(), currency)}</strong></span>}
          </div>
        </fieldset>
      )}
      <Field label="Note for us" name="memo" maxLength={1000} autoComplete="off" />
      {save.error && <Notice>{save.error}</Notice>}
      <div className="form-actions"><button className="btn btn-rose" type="submit" disabled={save.busy}>{save.busy ? 'Recording…' : 'Record in QuickBooks'}</button></div>
    </form>
  );
}

function Line({ line, kind, accounts, items, codes, people, set, onRemove }) {
  const field = (key, label, more) => <input className="input" aria-label={label} autoComplete="off" value={line[key]} onChange={(event) => set({ [key]: event.target.value })} {...more} />;
  const amount = (side, label) => <input className="input num" aria-label={label} inputMode="decimal" autoComplete="off" placeholder={label} value={line.side === side ? line.amount : ''} onChange={(event) => set({ side, amount: event.target.value })} />;
  return (
    <div className="entry-line">
      {kind === 'invoice' ? (
        <select className="input" aria-label="Product or service" required value={line.item} onChange={(event) => set({ item: event.target.value })}><option value="">Choose the product or service</option>{items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
      ) : (
        <select className="input" aria-label="Category" required value={line.account} onChange={(event) => set({ account: event.target.value })}>
          <option value="">Choose the {kind === 'journal' ? 'account' : 'category'}</option><AccountOptions accounts={accounts} groups={kind === 'journal' ? undefined : categoriesFor(kind === 'deposit')} />
        </select>
      )}
      {field('text', 'Text', { maxLength: 1000, placeholder: 'What it was for' })}
      {codes.length > 0 && <select className="input" aria-label="VAT" required value={line.tax} onChange={(event) => set({ tax: event.target.value })}><option value="">VAT</option>{codes.map((code) => <option key={code.id} value={code.id}>{code.name}</option>)}</select>}
      {kind === 'journal' ? <>{amount('debit', 'Debit')}{amount('credit', 'Credit')}</> : field('amount', 'Amount', { inputMode: 'decimal', placeholder: codes.length ? 'With VAT' : 'Amount', required: true, className: 'input num' })}
      {onRemove ? <button className="entry-remove" type="button" aria-label="Remove this line" onClick={onRemove}><Icon name="close" /></button> : <span />}
      {people && <div className="entry-who"><NameField label={people.label} names={people} value={line.who} onChange={(who) => set({ who })} required /></div>}
    </div>
  );
}

/** What customers owe and what is owed to suppliers always stands under a name. */
function namesOf(accounts, accountId, { vendors, customers }) {
  const type = accounts.find((account) => account.id === accountId)?.type;
  if (type === 'Accounts Payable') return Object.assign([...vendors], { label: 'Supplier' });
  return type === 'Accounts Receivable' ? Object.assign([...customers], { label: 'Customer' }) : null;
}
const sameName = (value) => (entry) => entry.name.toLowerCase() === value.trim().toLowerCase();
/** The person behind a name for the server: one that QuickBooks knows, or a new one. */
function personOf(names, value) {
  const found = names?.find(sameName(value));
  return found ? { id: found.id } : names && value.trim() ? { new: value.trim() } : undefined;
}

function NameField({ label, names, value, onChange, required }) {
  const id = useId();
  return (
    <label className="field"><span className="field-label">{label}</span>
      <input className="input" list={id} required={required} maxLength={100} autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} />
      <datalist id={id}>{names.map((entry) => <option key={entry.id} value={entry.name} />)}</datalist>
      {value.trim() && !names.some(sameName(value)) && <span className="field-hint">New. It is added to QuickBooks too.</span>}
    </label>
  );
}
