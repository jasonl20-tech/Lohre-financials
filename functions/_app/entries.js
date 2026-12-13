// What we change in the books of a QuickBooks Online company: the category of a transaction, a new entry, and the
// transactions a file belongs to. books are read and write of companyAt in intuit.js, or those of sample.js.
import { IntuitError } from './intuit.js';
import { fileOf, round, totalOf } from './ledger.js';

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

/** The lines of a transaction that does nothing but put money on accounts: [{ account, tax, amount }], otherwise null. rateOf(code, account): its tax in percent. */
export function linesIn(found, rateOf) {
  const own = found.Line || [];
  if (!own.length || own.some((line) => !line[line.DetailType]?.AccountRef || line.LinkedTxn?.length)) return null;
  if (own.length === 1) return [{ account: own[0][own[0].DetailType].AccountRef.value, tax: own[0][own[0].DetailType].TaxCodeRef?.value || null, amount: Number(found.TotalAmt) }];
  return own.map((line) => { const { AccountRef: account, TaxCodeRef: tax } = line[line.DetailType]; return { account: account.value, tax: tax?.value || null, amount: round(Number(line.Amount) * (1 + (rateOf(tax?.value, account.value) || 0) / 100)) }; });
}

/**
 * Puts a whole transaction on other accounts. linesOf(transaction) returns the new lines, [{ account, tax, side, amount }]
 * with amounts without tax, and may refuse. vat: the tax is then worked out anew from the codes of the lines. set: what else
 * changes on the transaction, such as its number.
 */
export const assign = (books, { entity, id, vat, set }, linesOf) => change(books, entity, id, (found) => {
  const lines = linesOf(found);
  const [first] = found.Line;
  const type = first.DetailType;
  const Line = lines.map((line, index) => {
    const known = found.Line[index] || { Description: first.Description, DetailType: type, [type]: first[type] };
    // QuickBooks keeps the side of the tax on the line of a deposit for good. On the other side it has to be a new line.
    const isOther = vat && type === 'DepositLineDetail' && line.tax && known[type].TaxApplicableOn !== appliesTo(line.side);
    const old = isOther ? { ...known, Id: undefined, LineNum: undefined } : known;
    // The amounts of the old tax would contradict the new one
    return { ...old, Amount: line.amount, [type]: { ...old[type], AccountRef: ref(line.account), ...(vat && { TaxCodeRef: line.tax ? ref(line.tax) : undefined, TaxInclusiveAmt: undefined, TaxAmount: undefined, ...(type === 'DepositLineDetail' && { TaxApplicableOn: line.tax ? appliesTo(line.side) : undefined }) }) } };
  });
  return { ...found, ...set, Line, ...(vat && { GlobalTaxCalculation: lines.some((line) => line.tax) ? 'TaxExcluded' : 'NotApplicable', TxnTaxDetail: undefined }) };
});

// Without this QuickBooks takes the tax on a deposit for one on purchases, and it lands in the wrong box of the VAT return
const appliesTo = (side) => (side === 'purchases' ? 'Purchase' : 'Sales');

/**
 * Makes a transaction come to the amount that was really paid. QuickBooks rounds the tax itself, and an amount such as
 * 33.33 with 20% in it cannot be met that way: the missing cent goes on the tax. Returns the transaction.
 */
export async function even(books, entity, made, gross) {
  const off = round(gross - Number(made.TotalAmt));
  if (!off || Math.abs(off) > 0.05 || !made.TxnTaxDetail?.TotalTax) return made;
  return change(books, entity, made.Id, (found) => {
    const { TxnTaxDetail: tax } = found;
    const lines = tax.TaxLine || [];
    // Not on one of the two that make up a reverse charge, they must stay the same
    const [largest] = lines.filter((line) => line.Amount && !lines.some((other) => Number(other.Amount) === -Number(line.Amount))).sort((a, b) => b.Amount - a.Amount);
    return { ...found, TxnTaxDetail: { ...tax, TotalTax: round(Number(tax.TotalTax) + off), ...(tax.TaxLine && { TaxLine: lines.map((line) => (line === largest ? { ...line, Amount: round(Number(line.Amount) + off) } : line)) }) } };
  });
}

/** Gives a transaction another text, and nothing else. check(transaction) may refuse. */
export const annotate = (books, { entity, id, text }, check) => change(books, entity, id, (found) => { check(found); return { ...found, PrivateNote: text || undefined }; });

/** An amount over open invoices or bills in their order, as the lines of a payment: on each of them up to what is open. */
function settling(amount, open, type) {
  let rest = Number(amount);
  return open.map((document) => {
    const part = Math.min(rest, Number(document.Balance));
    rest = round(rest - part);
    return { Amount: round(part), LinkedTxn: [{ TxnId: String(document.Id), TxnType: type }] };
  }).filter((line) => line.Amount > 0);
}
/** A line of the bank and the open invoices or bills it shall pay. */
async function withOpen({ read }, entity, id, type, numbers) {
  const [money, ...open] = await Promise.all([[entity, id], ...numbers.map((number) => [type, number])].map(async ([kind, number]) => (await read(`${kind.toLowerCase()}/${number}`))[kind]));
  if (!money || open.some((document) => !document)) throw new IntuitError('missing', `${entity} ${id} or ${type} ${numbers.join(', ')} came back empty`);
  return [money, open];
}

/**
 * Takes a deposit as the payment of invoices of one customer: the customer's payment is recorded and the deposit consists
 * of it, so the deposit stays the line of the bank. invoices: their numbers, the first is paid first. Returns the number
 * of the payment.
 */
export async function payWith(books, { deposit, invoices }, request, check) {
  const { write } = books;
  const [money, open] = await withOpen(books, 'Deposit', deposit, 'Invoice', invoices);
  check(money, open);
  const text = money.PrivateNote || money.Line[0].Description;
  // Without an account QuickBooks keeps the payment among those that are still to be deposited
  const { Payment: paid } = await write('Payment', {
    TxnDate: money.TxnDate, CustomerRef: ref(open[0].CustomerRef.value), TotalAmt: money.TotalAmt, ...(open[0].CurrencyRef && { CurrencyRef: ref(open[0].CurrencyRef.value) }), ...(text && { PrivateNote: text }),
    Line: settling(money.TotalAmt, open, 'Invoice'),
  }, { request });
  try {
    await change(books, 'Deposit', deposit, (found) => ({
      ...found, ...(text && { PrivateNote: text }), TxnTaxDetail: undefined, Line: [{ Amount: money.TotalAmt, LinkedTxn: [{ TxnId: String(paid.Id), TxnType: 'Payment', TxnLineId: '0' }] }],
    }));
  } catch (error) {
    await unrecord(books, 'Payment', paid.Id).catch((problem) => console.error(`payment ${paid.Id} is left over: ${problem.message}`));
    throw error;
  }
  return String(paid.Id);
}

/** Takes payWith back: the deposit is on the account again, and the invoice is open. */
export async function unpayWith(books, { deposit, payment, account }, check) {
  await change(books, 'Deposit', deposit, (found) => {
    check(found);
    if (found.Line?.length !== 1 || found.Line[0].LinkedTxn?.[0]?.TxnId !== String(payment)) throw new IntuitError('stale', `Deposit ${deposit} does not consist of payment ${payment}`);
    return { ...found, Line: [{ Amount: found.TotalAmt, ...(found.PrivateNote && { Description: found.PrivateNote }), DetailType: 'DepositLineDetail', DepositLineDetail: { AccountRef: ref(account) } }] };
  });
  await unrecord(books, 'Payment', payment);
}

// The number a payment to a supplier gets from us. It says which line of the bank it belongs to.
const LINE_OF = 'Bank line ';
/** The number of the expense from the bank that a payment to a supplier belongs to, or null. */
export const lineOfPayment = (payment) => (payment.DocNumber?.startsWith(LINE_OF) ? payment.DocNumber.slice(LINE_OF.length) : null);
/** An expense with all of its money on one account and without VAT. */
const allOn = (found, account, vat) => ({
  ...found, ...(vat && { GlobalTaxCalculation: 'NotApplicable' }), TxnTaxDetail: undefined,
  Line: [{ Amount: found.TotalAmt, ...(found.Line[0].Description && { Description: found.Line[0].Description }), DetailType: 'AccountBasedExpenseLineDetail', AccountBasedExpenseLineDetail: { AccountRef: ref(account) } }],
});

/**
 * Takes an expense from the bank as the payment of bills of one supplier: it goes to the account transit, and the bills
 * are paid from there, so the expense stays the line of the bank. bills: their numbers, the first is paid first. Returns
 * the number of the payment.
 */
export async function payBills(books, { purchase, bills, transit, vat }, request, check) {
  const { write } = books;
  const [money, open] = await withOpen(books, 'Purchase', purchase, 'Bill', bills);
  check(money, open);
  const text = money.PrivateNote || money.Line[0].Description;
  const { BillPayment: paid } = await write('BillPayment', {
    TxnDate: money.TxnDate, DocNumber: `${LINE_OF}${purchase}`, VendorRef: ref(open[0].VendorRef.value), ...(open[0].APAccountRef && { APAccountRef: ref(open[0].APAccountRef.value) }), TotalAmt: money.TotalAmt,
    ...(open[0].CurrencyRef && { CurrencyRef: ref(open[0].CurrencyRef.value) }), ...(text && { PrivateNote: text }), PayType: 'Check', CheckPayment: { BankAccountRef: ref(transit) }, Line: settling(money.TotalAmt, open, 'Bill'),
  }, { request });
  try {
    await change(books, 'Purchase', purchase, (found) => allOn(found, transit, vat));
  } catch (error) {
    await unrecord(books, 'BillPayment', paid.Id).catch((problem) => console.error(`payment ${paid.Id} is left over: ${problem.message}`));
    throw error;
  }
  return String(paid.Id);
}

/** Takes payBills back: the expense is on the account again, and the bills are open. */
export async function unpayBills(books, { purchase, payment, account, vat }, check) {
  const { BillPayment: paid } = await books.read(`billpayment/${payment}`);
  if (!paid || lineOfPayment(paid) !== String(purchase)) throw new IntuitError('stale', `Payment ${payment} does not belong to expense ${purchase}`);
  await change(books, 'Purchase', purchase, (found) => { check(found); return allOn(found, account, vat); });
  await unrecord(books, 'BillPayment', payment);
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
export function netOf(gross, rate) {
  const net = round(gross / (1 + (rate || 0) / 100));
  // QuickBooks rounds the tax itself. Where that misses the amount by a cent, the part without tax takes it up if it can.
  return [net, round(net - 0.01), round(net + 0.01)].find((part) => round(part + round((part * (rate || 0)) / 100)) === gross) ?? net;
}

/**
 * The kinds of entries that can be recorded, as Intuit wants them: kind(entry) is [entity, object].
 * entry: { date, due, number, memo, currency (only with several currencies), account, to, name: { id }, lines, paid }
 *   account: where the money comes from or goes to, { id, type }; to: the other account of a transfer
 *   lines: [{ account, item, amount (without tax), text, tax (a VAT code), side ('debit' or 'credit', for a deposit 'sales' or 'purchases'), name }]
 *   paid: what a payment is for, { id, amount }
 */
const KINDS = {
  expense: (entry) => ['Purchase', {
    PaymentType: entry.account.type === 'Credit Card' ? 'CreditCard' : 'Cash', AccountRef: ref(entry.account.id),
    ...(entry.name && { EntityRef: { ...ref(entry.name.id), type: 'Vendor' } }), ...costs(entry),
  }],
  bill: (entry) => ['Bill', { VendorRef: ref(entry.name.id), ...(entry.due && { DueDate: entry.due }), ...costs(entry) }],
  invoice: (entry) => ['Invoice', {
    CustomerRef: ref(entry.name.id), ...(entry.due && { DueDate: entry.due }), ...sold(entry),
  }],
  // What a customer gets back, and what a supplier gives back
  credit: (entry) => ['CreditMemo', { CustomerRef: ref(entry.name.id), ...sold(entry) }],
  refund: (entry) => ['VendorCredit', { VendorRef: ref(entry.name.id), ...costs(entry) }],
  deposit: (entry) => ['Deposit', {
    DepositToAccountRef: ref(entry.account.id),
    ...linesOf(entry, 'DepositLineDetail', (line) => ({
      AccountRef: ref(line.account), ...(entry.name && { Entity: { ...ref(entry.name.id), type: 'CUSTOMER' } }), ...(line.tax && { TaxCodeRef: ref(line.tax), TaxApplicableOn: appliesTo(line.side) }),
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
const sold = (entry) => linesOf(entry, 'SalesItemLineDetail', (line) => ({ ItemRef: ref(line.item), ...(line.tax && { TaxCodeRef: ref(line.tax) }) }));
const costs = (entry) => linesOf(entry, 'AccountBasedExpenseLineDetail', (line) => ({ AccountRef: ref(line.account), ...(line.tax && { TaxCodeRef: ref(line.tax) }) }));

/**
 * Records a new entry. request: a number of our own, with which the same entry is never recorded twice.
 * gross: what it should come to with the tax. Returns { entity, id, total }, total being the amount QuickBooks has it with.
 */
export async function record(books, kind, entry, request, gross) {
  const [entity, object] = KINDS[kind](entry);
  let { [entity]: made } = await books.write(entity, {
    TxnDate: entry.date, ...(entry.number && { DocNumber: entry.number }), ...(entry.memo && { PrivateNote: entry.memo }), ...(entry.currency && { CurrencyRef: ref(entry.currency) }), ...object,
  }, { request });
  if (!made?.Id) throw new IntuitError('failed', `${entity} was not returned`);
  // It is recorded already, so a cent that cannot be put right is only told
  if (gross) made = await even(books, entity, made, gross).catch((error) => { console.error(`even ${entity}/${made.Id}: ${error.message}`); return made; });
  return { entity, id: String(made.Id), total: totalOf(made) };
}

/** Deletes an entry. */
export async function unrecord({ read, write }, entity, id) {
  const { [entity]: found } = await read(`${entity.toLowerCase()}/${id}`);
  if (!found) throw new IntuitError('missing', `${entity} ${id} came back empty`);
  await write(entity, { Id: found.Id, SyncToken: found.SyncToken }, { operation: 'delete' });
  return found;
}

/** A new account in the chart of accounts. detail: its detail type. Without one QuickBooks takes the first that comes, such as "Travel" for any cost. */
export async function addAccount({ write }, { name, number, type, detail }, request) {
  const { Account: made } = await write('Account', { Name: name, AccountType: type, AccountSubType: detail, ...(number && { AcctNum: number }) }, { request });
  if (!made?.Id) throw new IntuitError('failed', 'Account was not returned');
  return { id: String(made.Id), number: made.AcctNum || null, name: made.FullyQualifiedName || made.Name, type: made.AccountType };
}

/** A new supplier ('Vendor') or customer ('Customer') with nothing but a name. */
export async function addName({ write }, entity, name, currency, request) {
  const { [entity]: made } = await write(entity, { DisplayName: name, ...(currency && { CurrencyRef: ref(currency) }) }, { request });
  return { id: String(made.Id), name: made.DisplayName };
}
