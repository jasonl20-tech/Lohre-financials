// A new entry in the books: an expense, a bill, an invoice, money in, a transfer or a journal entry. It is recorded in QuickBooks at once and can be taken back for a day.
import { useId, useState } from 'react';
import { post, useAction, useApi } from '../../shared/api.js';
import { exact, figure, joined } from '../../shared/format.js';
import { Field, Icon, Notice } from '../../shared/ui.jsx';
import { lastDay } from '../work.jsx';
import { AccountOptions, Picks, Reading, Screen, categoriesFor, isMoney, useClient } from './parts.jsx';

/** kind: [name, when it is used]. The payment of an invoice or a bill is posted on the page of the bank. */
export const ENTRY_KINDS = {
  expense: ['Expense', 'Already paid by bank or card'],
  bill: ['Bill', 'From a supplier, paid later'],
  invoice: ['Invoice', 'To a customer, paid later'],
  credit: ['Credit note', 'A customer pays less or gets money back'],
  refund: ['Credit from a supplier', 'A supplier takes something back'],
  deposit: ['Money in', 'On the bank, without an invoice'],
  transfer: ['Transfer', 'Between two own accounts'],
  journal: ['Journal entry', 'Debit and credit by hand'],
};

export default function NewEntry({ item: kind }) {
  const { at, tell } = useClient();
  const [count, setCount] = useState(0); // a new form after each entry
  const chosen = ENTRY_KINDS[kind] ? kind : 'expense';
  return (
    <Screen title="New entry" heading="New entry" sub="It stands in QuickBooks at once. You can take it back for a day.">
      <div className="client-bar"><Picks label="Kind of entry" items={Object.entries(ENTRY_KINDS).map(([key, [name]]) => [at(`new/${key}`), name, key === chosen])} /></div>
      <p className="row-meta picks-note">{ENTRY_KINDS[chosen][1]}</p>
      <div className="screen-form"><EntryForm key={`${chosen}/${count}`} kind={chosen} onRecorded={(...done) => { tell(...done); setCount(count + 1); }} /></div>
    </Screen>
  );
}

const LINE = { account: '', item: '', amount: '', tax: '', text: '', side: 'debit', who: '' };
const amountOf = (text) => Number(String(text).replace(/[,\s]/g, '')) || 0;
const BUYS = ['expense', 'bill', 'refund']; // entries with a supplier
const SELLS = ['invoice', 'credit']; // entries with products or services on their lines
const NEEDS_NAME = ['bill', 'invoice', 'credit', 'refund'];

/**
 * The form for one kind of entry. document: a file that is attached to it.
 * onRecorded(text, undo): called when it stands in QuickBooks.
 */
export function EntryForm({ kind, document, onRecorded }) {
  const { path, client, month, today } = useClient();
  const choices = useApi(`${path}/choices`);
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
  const isJournal = kind === 'journal';

  const buys = BUYS.includes(kind);
  const names = buys ? vendors : customers;
  const known = document && names.find((entry) => `${document.name} ${document.note || ''}`.toLowerCase().includes(entry.name.toLowerCase()));
  const name = who ?? known?.name ?? '';
  const codes = vat && (buys || SELLS.includes(kind) || kind === 'deposit') ? taxes.filter((code) => (buys ? code.purchases : code.sales) !== null) : [];
  const set = (key, change) => setLines(lines.map((line) => (line.key === key ? { ...line, ...change } : line)));
  const sum = (side) => Math.round(lines.filter((line) => !side || line.side === side).reduce((total, line) => total + amountOf(line.amount), 0) * 100) / 100;
  const own = accounts.filter(isMoney);
  // The end of the month that is worked on. A document says itself when it was.
  const isClosed = client.months.some((entry) => entry.month === month && entry.state === 'closed');
  const usual = lastDay(month) < today && !isClosed ? lastDay(month) : today;
  const day = document ? '' : usual;

  function submit(event) {
    event.preventDefault();
    const { date, due, number, memo, account, to, amount } = Object.fromEntries(new FormData(event.currentTarget));
    save.run({
      request, kind, date, due, number, memo, account, to, document: document?.id, name: personOf(names, name),
      lines: kind === 'transfer' ? [{ amount }] : lines.map(({ who: person, account: category, ...line }) => ({ ...line, account: category, name: personOf(namesOf(accounts, category, choices.data), person) })),
    });
  }
  const money = (label, field) => (
    <label className="field"><span className="field-label">{label}</span>
      <select className="input" name={field} required defaultValue={own.length === 1 ? own[0].id : ''}><option value="">Choose the account</option><AccountOptions accounts={own} /></select>
    </label>
  );
  return (
    <form className="form entry" onSubmit={submit}>
      <div className="form-row form-three">
        {kind === 'expense' && money('Paid from', 'account')}
        {kind === 'deposit' && money('Arrived on', 'account')}
        {kind === 'transfer' && <>{money('From', 'account')}{money('To', 'to')}</>}
        {(buys || SELLS.includes(kind) || kind === 'deposit') && <NameField label={buys ? 'Supplier' : 'Customer'} names={names} value={name} onChange={setWho} required={NEEDS_NAME.includes(kind)} />}
        <Field label="Date" name="date" type="date" required max={today} defaultValue={day} />
        {(kind === 'bill' || kind === 'invoice') && <Field label="Due" name="due" type="date" hint="Empty: by the terms in QuickBooks" />}
        {kind === 'transfer' && <Field label={`Amount in ${currency}`} name="amount" inputMode="decimal" autoComplete="off" required />}
        {kind !== 'transfer' && kind !== 'deposit' && <Field label="Number" name="number" maxLength={21} autoComplete="off" hint={SELLS.includes(kind) ? 'Empty: the next one in QuickBooks' : undefined} />}
      </div>

      {kind !== 'transfer' && (
        <fieldset className={`entry-lines${isJournal ? ' is-journal' : codes.length ? ' has-tax' : ''}`}>
          <legend className="sr-only">Lines</legend>
          <div className="entry-line entry-head" aria-hidden="true">
            <span>{isJournal ? 'Account' : SELLS.includes(kind) ? 'Product or service' : 'Category'}</span><span>Text</span>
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
      {SELLS.includes(kind) ? (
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
