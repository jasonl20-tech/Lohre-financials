// What we change in the books of a QuickBooks Online company: the category of a transaction, a new entry, and the
// transactions a file belongs to. books are read and write of companyAt in intuit.js, or those of sample.js.
import { IntuitError } from './intuit.js';
import { fileOf, round } from './ledger.js';

const ref = (value) => ({ value: String(value) });

/** Reads something, changes it and writes it back. If somebody else was faster, it is looked at once more. */
async function change({ read, write }, entity, id, work) {
  for (let attempt = 1; ; attempt += 1) {
    const { [entity]: found } = await read(`${entity.toLowerCase()}/${id}`);
    if (!found) throw new IntuitError('missing', `${entity} ${id} came back empty`);
    const changed = work(found);
    try {
      return (await write(entity, changed))[entity];
    } catch (error) {
      if (error.code !== 'stale' || attempt > 1) throw error;
    }
  }
}

/**
 * Moves the lines of a transaction from one account to another: the category of a transaction is the account of its
 * lines. lines: only these, otherwise all that are on the account. check(transaction) may refuse.
 * Returns the transaction and the numbers of the lines that were moved.
 */
export async function recategorize(books, { entity, id, from, to, lines = null }, check) {
  let moved = [];
  const transaction = await change(books, entity, id, (found) => {
    check(found);
    moved = [];
    const Line = (found.Line || []).map((line) => {
      const detail = line[line.DetailType];
      if (detail?.AccountRef?.value !== from || (lines && !lines.includes(line.Id))) return line;
      moved.push(line.Id);
      return { ...line, [line.DetailType]: { ...detail, AccountRef: ref(to) } };
    });
    if (!moved.length) throw new IntuitError('stale', `${entity} ${id} has no line on account ${from}`);
    // Intuit wants the whole transaction back: what is left out would be emptied
    return { ...found, Line };
  });
  return { transaction, lines: moved };
}

/** Attaches a file to a transaction, or takes it off again. Returns the file as fileOf describes it. */
export async function attach(books, file, { entity, id }, on = true) {
  const changed = await change(books, 'Attachable', file, (found) => {
    const others = (found.AttachableRef || []).filter(({ EntityRef: to }) => !(String(to?.value) === String(id) && to?.type?.toLowerCase() === entity.toLowerCase()));
    return {
      Id: found.Id, SyncToken: found.SyncToken, FileName: found.FileName, ContentType: found.ContentType, ...(found.Note && { Note: found.Note }),
      AttachableRef: on ? [...others, { EntityRef: { type: entity, value: String(id) } }] : others,
    };
  });
  return fileOf(changed);
}

// ---------- New entries ----------
/** The part of an amount without tax: what QuickBooks wants on a line, and from which it works out the tax itself. */
export const netOf = (gross, rate) => round(gross / (1 + (rate || 0) / 100));

/**
 * The kinds of entries that can be recorded, as Intuit wants them: kind(entry) is [entity, object].
 * entry: { date, due, number, memo, currency (only with several currencies), account, to, name: { id }, lines, paid }
 *   account: where the money comes from or goes to, { id, type }; to: the other account of a transfer
 *   lines: [{ account, item, amount (without tax), text, tax (a VAT code), side ('debit' or 'credit'), name }]
 *   paid: what a payment is for, { id, amount }
 */
const KINDS = {
  expense: (entry) => ['Purchase', {
    PaymentType: entry.account.type === 'Credit Card' ? 'CreditCard' : 'Cash', AccountRef: ref(entry.account.id),
    ...(entry.name && { EntityRef: { ...ref(entry.name.id), type: 'Vendor' } }), ...costs(entry),
  }],
  bill: (entry) => ['Bill', { VendorRef: ref(entry.name.id), ...(entry.due && { DueDate: entry.due }), ...costs(entry) }],
  invoice: (entry) => ['Invoice', {
    CustomerRef: ref(entry.name.id), ...(entry.due && { DueDate: entry.due }),
    ...linesOf(entry, 'SalesItemLineDetail', (line) => ({ ItemRef: ref(line.item), ...(line.tax && { TaxCodeRef: ref(line.tax) }) })),
  }],
  deposit: (entry) => ['Deposit', {
    DepositToAccountRef: ref(entry.account.id),
    ...linesOf(entry, 'DepositLineDetail', (line) => ({
      AccountRef: ref(line.account), ...(entry.name && { Entity: { ...ref(entry.name.id), type: 'CUSTOMER' } }), ...(line.tax && { TaxCodeRef: ref(line.tax), TaxApplicableOn: 'Sales' }),
    })),
  }],
  transfer: (entry) => ['Transfer', { FromAccountRef: ref(entry.account.id), ToAccountRef: ref(entry.to.id), Amount: entry.lines[0].amount }],
  journal: (entry) => ['JournalEntry', linesOf(entry, 'JournalEntryLineDetail', (line) => ({
    PostingType: line.side === 'credit' ? 'Credit' : 'Debit', AccountRef: ref(line.account), ...(line.name && { Entity: { Type: line.name.type, EntityRef: ref(line.name.id) } }),
  }))],
  // The payment of an invoice by a customer, and of a bill to a supplier
  received: (entry) => ['Payment', {
    CustomerRef: ref(entry.name.id), DepositToAccountRef: ref(entry.account.id), TotalAmt: entry.paid.amount,
    Line: [{ Amount: entry.paid.amount, LinkedTxn: [{ TxnId: String(entry.paid.id), TxnType: 'Invoice' }] }],
  }],
  paid: (entry) => ['BillPayment', {
    VendorRef: ref(entry.name.id), TotalAmt: entry.paid.amount,
    ...(entry.account.type === 'Credit Card' ? { PayType: 'CreditCard', CreditCardPayment: { CCAccountRef: ref(entry.account.id) } } : { PayType: 'Check', CheckPayment: { BankAccountRef: ref(entry.account.id) } }),
    Line: [{ Amount: entry.paid.amount, LinkedTxn: [{ TxnId: String(entry.paid.id), TxnType: 'Bill' }] }],
  }],
};
export const ENTRY_KINDS = Object.keys(KINDS);

const linesOf = (entry, type, detailOf) => ({
  ...(entry.lines.some((line) => line.tax) && { GlobalTaxCalculation: 'TaxExcluded' }),
  Line: entry.lines.map((line) => ({ Amount: line.amount, ...(line.text && { Description: line.text }), DetailType: type, [type]: detailOf(line) })),
});
const costs = (entry) => linesOf(entry, 'AccountBasedExpenseLineDetail', (line) => ({ AccountRef: ref(line.account), ...(line.tax && { TaxCodeRef: ref(line.tax) }) }));

/**
 * Records a new entry. request: a number of our own, with which the same entry is never recorded twice.
 * Returns { entity, id, total }, total being the amount as QuickBooks worked it out.
 */
export async function record({ write }, kind, entry, request) {
  const [entity, object] = KINDS[kind](entry);
  const { [entity]: made } = await write(entity, {
    TxnDate: entry.date, ...(entry.number && { DocNumber: entry.number }), ...(entry.memo && { PrivateNote: entry.memo }), ...(entry.currency && { CurrencyRef: ref(entry.currency) }), ...object,
  }, { request });
  if (!made?.Id) throw new IntuitError('failed', `${entity} was not returned`);
  return { entity, id: String(made.Id), total: Number(made.TotalAmt ?? made.Amount) || 0 };
}

/** Deletes an entry. */
export async function unrecord({ read, write }, entity, id) {
  const { [entity]: found } = await read(`${entity.toLowerCase()}/${id}`);
  if (!found) throw new IntuitError('missing', `${entity} ${id} came back empty`);
  await write(entity, { Id: found.Id, SyncToken: found.SyncToken }, { operation: 'delete' });
  return found;
}

/** A new supplier ('Vendor') or customer ('Customer') with nothing but a name. */
export async function addName({ write }, entity, name, currency, request) {
  const { [entity]: made } = await write(entity, { DisplayName: name, ...(currency && { CurrencyRef: ref(currency) }) }, { request });
  return { id: String(made.Id), name: made.DisplayName };
}
