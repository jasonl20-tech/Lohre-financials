// API for posting the bank: every line of a bank or card account gets the account on its other side. Intuit gives nobody
// the list "For review", so bank rules in QuickBooks put each new line on the account "Unposted". What lies there, or was
// left without a category, is listed here to be posted. Posting writes it into QuickBooks at once.
import { NOT_A_CATEGORY, accountAdded, filesOf, monthIn, sorted, txnOf } from './accounting.js';
import { auditEntry } from './auth.js';
import { endOf, monthOf, shiftMonth, statesOf, today } from './books.js';
import { refuse } from './clients.js';
import { addAccount, annotate, assign, even, lineOfPayment, linesIn, netOf, payBills, payWith, unpayBills, unpayWith } from './entries.js';
import { HttpError, UUID, line, readJson } from './http.js';
import { TRANSIT, isParked, isTransit, readLedger, readMoves, readPrimanota, readTaxes, readUnpaid, round, taxSideOf } from './ledger.js';
import { kept, withBooks } from './quickbooks.js';

const isMoney = (account) => ['Bank', 'Credit Card'].includes(account?.type) && !isTransit(account);
const isPostable = (account) => !NOT_A_CATEGORY.includes(account.type) || isTransit(account);
// What can be posted and corrected here. Everything else on a bank account, such as the payment of an invoice, has its own form.
const POSTABLE = ['Purchase', 'Deposit'];
// What can be given another text here
const NOTED = [...POSTABLE, 'Payment', 'BillPayment', 'Transfer', 'SalesReceipt', 'RefundReceipt', 'JournalEntry'];
const noteIn = (form) => (typeof form.text === 'string' ? line(form.text).slice(0, 1000) : null);

// ---------- What lines of before say about a new one ----------
const plain = (text) => ` ${String(text || '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim()} `;
/** What a transaction is recognised by: the name, or the words at the start of the bank's text. */
const keyOf = (item) => (item.name ? plain(item.name) : ` ${plain((item.bank || item.memo || '').replace(/\d+/g, ' ')).trim().split(' ').slice(0, 2).join(' ')} `);
const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000;
const mostOf = (counts) => Object.entries(counts || {}).sort((a, b) => b[1] - a[1])[0];
const count = (counts, key) => { counts[key] = (counts[key] || 0) + 1; };

/** suggest(item): the account that similar lines were posted to in the last six months, { account, count }. */
function learn(earlier, chart) {
  const usable = new Set(chart.filter((account) => !account.inactive && !account.tax && !isParked(account) && isPostable(account)).map((account) => account.id));
  const used = new Map();
  for (const item of earlier) {
    const key = keyOf(item);
    if (key.trim().length < 3 || !usable.has(item.category_id)) continue;
    if (!used.has(key)) used.set(key, {});
    count(used.get(key), item.category_id);
  }
  const keys = [...used.keys()].sort((a, b) => b.length - a.length);
  return (item) => {
    const words = plain(`${item.name || ''} ${item.bank || item.memo || ''}`);
    const best = mostOf(used.get(keyOf(item)) || used.get(keys.find((key) => words.includes(key))));
    return best ? { account: best[0], count: best[1] } : null;
  };
}

/** The payments and deposits between two days as Intuit keeps them, the latest first. */
const entriesIn = async (read, from, to) => (await Promise.all(POSTABLE.map(async (entity) => {
  const rows = (await read('query', { query: `select * from ${entity} where TxnDate >= '${from}' and TxnDate <= '${to}' orderby TxnDate desc maxresults 1000` })).QueryResponse?.[entity] || [];
  return rows.map((row) => ({ ...row, txn: `${entity}/${row.Id}` }));
}))).flat();

/** The lines that were posted here as the payment of an invoice or a bill: Map(transaction: its number). */
const settledBy = async (ctx, txn = '%') => new Map((await ctx.db.query(
  `SELECT DISTINCT ON (detail->>'txn') detail->>'txn' AS txn, detail->>'to' AS posted FROM portal.audit_log
   WHERE client_id = $1 AND action = 'category_set' AND detail->>'txn' LIKE $2 ORDER BY detail->>'txn', at DESC`, [ctx.params.id, txn],
)).filter((row) => /^(Invoice|Bill) /.test(row.posted)).map((row) => [row.txn, row.posted.slice(row.posted.indexOf(' ') + 1)]));

// ---------- The page ----------
/** All lines of the bank and card accounts in a month, by account and date, those to be posted (open) and those that are, and all that can be chosen for them. */
export async function bank(ctx) {
  const data = await kept(ctx, `bank ${monthIn(ctx)}`, () => readBank(ctx));
  return { ...data, files: await filesOf(ctx, data.items) };
}
const readBank = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, multicurrency, vat }) => {
  const month = monthIn(ctx);
  const ids = chart.filter((entry) => isMoney(entry) && !entry.inactive).map((entry) => entry.id);
  const since = shiftMonth(monthOf(today()), -6);
  const [ledger, earlier, taxes, entries, received, sent, settled] = await Promise.all([
    readLedger(read, { accounts: chart, ids, from: month, to: endOf(month), multicurrency }),
    readMoves(read, chart, since, today(), multicurrency),
    vat ? readTaxes(read) : [], entriesIn(read, [since, month].sort()[0], [today(), endOf(month)].sort()[1]),
    read('query', { query: `select * from Payment where TxnDate >= '${month}' and TxnDate <= '${endOf(month)}' maxresults 1000` }),
    read('query', { query: `select * from BillPayment where TxnDate >= '${[since, month].sort()[0]}' and TxnDate <= '${[today(), endOf(month)].sort()[1]}' orderby TxnDate desc maxresults 1000` }),
    settledBy(ctx),
  ]);
  // Bank rules put the text of the bank on the line, not on the transaction, so the list of transactions is without it
  const texts = new Map(entries.map((row) => [row.txn, row.Line?.find((part) => part.Description)?.Description?.replace(/&amp;/gi, '&')]));
  const withText = (item) => { const bank = texts.get(txnOf(item)) || null; return { ...item, bank, memo: item.memo || bank }; };
  // A deposit that consists of the payment of an invoice belongs to what customers owe
  const receivable = chart.find((entry) => entry.type === 'Accounts Receivable' && !entry.inactive);
  // An expense that pays a bill lies on the account for money in transit. It belongs to what is owed to suppliers
  const payable = chart.find((entry) => entry.type === 'Accounts Payable' && !entry.inactive);
  const billsOf = new Map((sent.QueryResponse?.BillPayment || []).filter(lineOfPayment).map((row) => [`Purchase/${lineOfPayment(row)}`, row]));
  const linked = (wanted) => new Set(entries.filter((row) => row.Line?.length && row.Line.every((part) => wanted.includes(part.LinkedTxn?.[0]?.TxnType))).map((row) => row.txn));
  const payments = linked(['Payment']);
  const sales = linked(['SalesReceipt', 'Payment']); // its income stands on the receipts
  const withPayment = (item) => (receivable && payments.has(txnOf(item)) ? { ...item, category: receivable.name, category_id: receivable.id, categories: undefined } : payable && billsOf.has(txnOf(item)) ? { ...item, category: payable.name, category_id: payable.id, categories: undefined } : sales.has(txnOf(item)) ? { ...item, category: 'Sales receipts', category_id: null, categories: undefined } : item);
  const all = ledger.items.map(withText).map(withPayment);
  // With all accounts in one list, a transfer between two of them stands there once, as money that went out
  const items = all.filter((item) => !(item.amount > 0 && ids.includes(item.category_id) && all.some((other) => txnOf(other) === txnOf(item) && other.account_id === item.category_id)));
  const suggest = learn(earlier.filter((item) => !billsOf.has(txnOf(item))).map(withText), chart);
  const parked = new Map(chart.filter(isParked).map((entry) => [entry.id, entry.name]));
  const isOpen = (item) => parked.has(item.category_id) || item.categories?.some((name) => [...parked.values()].includes(name));
  // A bank rule does not look whether the same payment was entered by hand before. Those entries never came from the bank.
  const byHand = items.filter((item) => !isOpen(item) && !item.cleared);
  const twinOf = (item) => {
    const at = item.cleared ? byHand.findIndex((other) => other.account_id === item.account_id && other.amount === item.amount && days(other.date, item.date) <= 7) : -1;
    if (at < 0) return null;
    const [{ entity, name, number, date, category, categories }] = byHand.splice(at, 1);
    return { entity, name, number, date, category, categories };
  };
  const codes = new Map(entries.map((row) => [row.txn, [...new Set((row.Line || []).map((part) => part[part.DetailType]?.TaxCodeRef?.value))]]));
  // Who paid or was paid, and which invoices. Only what was posted here is taken off its invoice again here.
  const paidBy = new Map((received.QueryResponse?.Payment || []).map((row) => [String(row.Id), row]));
  const links = new Map(entries.filter((row) => payments.has(row.txn) && row.Line.length === 1).map((row) => [row.txn, paidBy.get(String(row.Line[0].LinkedTxn[0].TxnId))]));
  const paidWith = (txn) => {
    const payment = links.get(txn) || billsOf.get(txn);
    const isOurs = (settled.has(txn) || billsOf.has(txn)) && payment?.Line?.length && payment.Line.every((part) => ['Invoice', 'Bill'].includes(part.LinkedTxn?.[0]?.TxnType));
    const invoices = isOurs ? payment.Line.map((part) => ({ id: String(part.LinkedTxn[0].TxnId), amount: Number(part.Amount) })) : null;
    return payment && { name: (payment.CustomerRef || payment.VendorRef)?.name || null, payment: String(payment.Id), invoices, number: settled.get(txn) || null };
  };
  const place = new Map(chart.filter(isMoney).sort((a, b) => (a.type === 'Credit Card') - (b.type === 'Credit Card') || (a.number || '').localeCompare(b.number || '', 'en', { numeric: true }) || a.name.localeCompare(b.name, 'en')).map((entry, index) => [entry.id, index]));
  const list = items.map((item) => {
    const open = Boolean(isOpen(item));
    const used = codes.get(txnOf(item));
    const paid = !open && paidWith(txnOf(item));
    return {
      ...item, open, postable: POSTABLE.includes(item.entity) && (open ? parked.has(item.category_id) : Boolean(item.category_id)),
      ...(open ? { suggestion: suggest(item), twin: twinOf(item) } : { tax: used?.length === 1 ? used[0] : null, ...(paid && { paid }) }),
    };
  }).sort((a, b) => place.get(a.account_id) - place.get(b.account_id) || a.date.localeCompare(b.date));
  const unpaid = async (type, entity) => (list.some((item) => item.entity === entity && item.postable) ? (await readUnpaid(read, type, today())).items : []);
  const [invoices, bills] = await Promise.all([unpaid('Invoice', 'Deposit'), unpaid('Bill', 'Purchase')]);
  return {
    currency, accounts: chart, vat, taxes, items: list, invoices, bills,
  };
});

/** Everything that is posted in a month, not only on the bank: { records, files }. */
export async function primanota(ctx) {
  const month = monthIn(ctx);
  const records = await kept(ctx, `primanota ${month}`, () => withBooks(ctx, async ({ read, accounts, multicurrency, vat }) => readPrimanota(read, accounts, month, endOf(month), { taxes: vat ? await readTaxes(read) : [], multicurrency })));
  return { records, files: await filesOf(ctx, records) };
}

// ---------- Posting ----------
/**
 * Posts a transaction, or posts it anew with other accounts. form: { entity, id, number, text, lines: [{ account, tax,
 * amount }] } with the tax in the amounts; number is that of the document and text our own, only where they change.
 * With text alone nothing else is changed. Returns the lines of
 * before as well, with which it can be taken back. A deposit can also be the payment of an invoice: { request, entity, id, invoice }, taken back with { entity, id, payment, account };
 * without an account it goes back to the one for what is to be posted.
 */
export async function post(ctx) {
  const form = await readJson(ctx.request);
  const id = String(form.id);
  const text = noteIn(form);
  if (text !== null && !form.lines && NOTED.includes(form.entity) && /^\d{1,20}$/.test(id)) return setText(ctx, form.entity, id, text);
  if (!POSTABLE.includes(form.entity) || !/^\d{1,20}$/.test(id)) refuse('This kind of transaction can only be changed in QuickBooks itself.');
  if (form.invoices || form.payment) return payOpen(ctx, form, id);
  const given = Array.isArray(form.lines) ? form.lines.slice(0, 50) : [];
  const hasNumber = typeof form.number === 'string' && form.entity === 'Purchase'; // deposits have none
  const set = { ...(hasNumber && { DocNumber: line(form.number).slice(0, 21) || undefined }), ...(text !== null && { PrivateNote: text || undefined }) };
  return withBooks(ctx, async ({ read, write, accounts: chart, currency, vat }) => {
    const [taxes, [client]] = await Promise.all([vat ? readTaxes(read) : [], statesOf(ctx.db, ctx.params.id)]);
    // "transit" stands for the account for money in transit, which may not be there yet
    if (given.some((part) => part.account === 'transit')) {
      const transit = await transitIn(ctx, { read, write }, chart);
      if (!chart.includes(transit)) chart.push(transit);
      for (const part of given) if (part.account === 'transit') part.account = transit.id;
    }
    const sideOf = (account) => taxSideOf(form.entity, chart.find((entry) => entry.id === String(account)));
    const rateOf = (code, account) => taxes.find((tax) => tax.id === String(code))?.[sideOf(account)];
    const nameOf = (lines) => [...new Set(lines.map((part) => chart.find((account) => account.id === part.account)?.name))].join(', ');
    let before;
    let transaction = await assign({ read, write }, { entity: form.entity, id, vat, set }, (found) => {
      if (client.months.find((month) => month.month === monthOf(found.TxnDate))?.state === 'closed') refuse('The month of this transaction is closed. Open it again first.');
      before = { total: Number(found.TotalAmt), number: found.DocNumber || '', text: found.PrivateNote || '', lines: linesIn(found, rateOf) || refuse('This transaction has products or payments on it and can only be changed in QuickBooks itself.') };
      const lines = given.map((part) => {
        const account = chart.find((entry) => entry.id === String(part.account) && !entry.inactive && isPostable(entry)) || refuse('Please choose the contra account from the list.');
        if (account.tax) refuse('QuickBooks keeps the accounts of the sales tax itself. Record this payment there under Taxes.');
        // Only taking a posting back may leave the code empty, where there was none before
        const isOwn = isTransit(account); // nothing was bought or sold, so there is no VAT
        if (vat && !taxes.some((tax) => tax.id === String(part.tax)) && !isParked(account) && !isOwn) refuse('Please choose the VAT code.');
        if (vat && isOwn && given.length > 1) refuse('Money in transit cannot be one of several parts.');
        const amount = Number(part.amount);
        if (!amount || round(amount) !== amount) refuse('Please enter every amount as a plain number, for example 84.20.');
        return { account: account.id, tax: taxes.some((tax) => tax.id === String(part.tax)) && !isOwn ? part.tax : null, side: sideOf(account.id), amount: netOf(amount, rateOf(part.tax, account.id)) };
      });
      if (!lines.length || Math.abs(round(given.reduce((sum, part) => sum + Number(part.amount), 0) - before.total)) > (given.length > 1 && vat ? 0.02 : 0)) refuse(`The parts must add up to ${before.total.toFixed(2)}.`);
      return lines;
    });
    if (vat) transaction = await even({ read, write }, form.entity, transaction, before.total);
    // A code that QuickBooks works out in another way than we do would change what was paid. Then it is as it was before.
    if (vat && round(Number(transaction.TotalAmt) - before.total)) {
      await assign({ read, write }, { entity: form.entity, id, vat, set: { ...(hasNumber && { DocNumber: before.number || undefined }), ...(text !== null && { PrivateNote: before.text || undefined }) } }, () => before.lines.map((part) => ({ ...part, side: sideOf(part.account), amount: netOf(part.amount, rateOf(part.tax, part.account)) }))).then((back) => even({ read, write }, form.entity, back, before.total));
      refuse(`With this VAT code QuickBooks comes to ${Number(transaction.TotalAmt).toFixed(2)} instead of ${before.total.toFixed(2)}, so nothing was changed. Please post this one in QuickBooks.`);
    }
    const name = (transaction.EntityRef || transaction.Line?.[0]?.DepositLineDetail?.Entity)?.name || transaction.PrivateNote || form.entity;
    await ctx.db.batch([
      ...[...new Set(before.lines.map((part) => part.account))].map((account) => sorted(ctx.params.id, id, account, monthOf(transaction.TxnDate))),
      ['DELETE FROM portal.txn_questions WHERE client_id = $1 AND txn = $2', [ctx.params.id, `${form.entity}/${id}`]],
      auditEntry(ctx.user.id, 'category_set', ctx.params.id, { txn: `${form.entity}/${id}`, name: String(name).slice(0, 120), date: transaction.TxnDate, currency, from: nameOf(before.lines), to: nameOf(given.map((part) => ({ account: String(part.account) }))) }),
    ]);
    return { entity: form.entity, id, total: Number(transaction.TotalAmt), expected: before.total, before: { lines: before.lines, ...(hasNumber && { number: before.number }), ...(text !== null && { text: before.text }) } };
  });
}

/** Changes only the text of a transaction. Returns the one of before. */
const setText = (ctx, entity, id, text) => withBooks(ctx, async ({ read, write }) => {
  const [client] = await statesOf(ctx.db, ctx.params.id);
  let before;
  await annotate({ read, write }, { entity, id, text }, (found) => {
    if (client.months.find((month) => month.month === monthOf(found.TxnDate))?.state === 'closed') refuse('The month of this transaction is closed. Open it again first.');
    before = found.PrivateNote || '';
  });
  await ctx.db.batch([
    ['UPDATE portal.qbo_connections SET changed_at = now() WHERE client_id = $1', [ctx.params.id]],
    auditEntry(ctx.user.id, 'text_set', ctx.params.id, { txn: `${entity}/${id}`, name: before.slice(0, 200), to: text.slice(0, 200) }),
  ]);
  return { entity, id, before: { text: before } };
});

/**
 * Posts money that came in to open invoices of a customer, or money that went out to open bills of a supplier, or takes
 * that back. form: { invoices: [numbers, the first is paid first], request, from: the account it is posted to so far, if
 * it is }, or { payment, account }. See post().
 */
async function payOpen(ctx, form, id) {
  const isBill = form.entity === 'Purchase';
  const type = isBill ? 'Bill' : 'Invoice';
  const wanted = form.payment ? [] : [...new Set(Array.isArray(form.invoices) ? form.invoices.map(String) : [])];
  if (!(form.payment ? [String(form.payment)] : wanted).every((number) => /^\d{1,20}$/.test(number)) || (!form.payment && (!wanted.length || wanted.length > 50 || !UUID.test(form.request)))) throw new HttpError(400);
  return withBooks(ctx, async ({ read, write, accounts: chart, currency, vat }) => {
    const [client] = await statesOf(ctx.db, ctx.params.id);
    const isParkedOn = (account) => chart.some((entry) => entry.id === String(account) && isParked(entry));
    const parked = chart.filter((entry) => isParked(entry) && !entry.inactive);
    let money; let account = String(form.account || (parked.find((entry) => /unposted/i.test(entry.name)) || parked.find((entry) => (isBill ? /expense/i : /income/i).test(entry.name)) || parked[0])?.id); let payment = String(form.payment); let to;
    const check = (found) => {
      money = found;
      if (client.months.find((month) => month.month === monthOf(found.TxnDate))?.state === 'closed') refuse('The month of this transaction is closed. Open it again first.');
    };
    if (!form.payment) {
      const transit = isBill && (await transitIn(ctx, { read, write }, chart)).id;
      const fits = (found, open) => {
        check(found);
        const now = found.Line?.length === 1 ? found.Line[0][found.Line[0].DetailType]?.AccountRef?.value : null;
        if (isParkedOn(now)) account = now;
        else if (!now || now !== form.from) refuse('This line is posted already.');
        if (found.Credit) refuse('Money that came back cannot pay a bill.');
        if (new Set(open.map((document) => (document.CustomerRef || document.VendorRef).value)).size > 1) throw new HttpError(400);
        if (open.some((document) => (found.CurrencyRef?.value || currency) !== (document.CurrencyRef?.value || currency))) refuse(`This ${type.toLowerCase()} is in another currency.`);
        const sum = round(open.reduce((all, document) => all + Number(document.Balance), 0));
        if (Number(found.TotalAmt) > sum) refuse(`Only ${sum.toFixed(2)} ${open.length > 1 ? 'of these' : `of this ${type.toLowerCase()}`} is open.`);
        to = `${type} ${open.map((document) => document.DocNumber || `of ${document.TxnDate}`).join(', ')}`;
      };
      payment = isBill ? await payBills({ read, write }, { purchase: id, bills: wanted, transit, vat }, form.request, fits) : await payWith({ read, write }, { deposit: id, invoices: wanted }, form.request, fits);
    } else {
      if (!isParkedOn(account)) throw new HttpError(400);
      if (isBill) await unpayBills({ read, write }, { purchase: id, payment, account, vat }, check);
      else {
        if (!(await settledBy(ctx, `Deposit/${id}`)).size) refuse('This payment was entered in QuickBooks and can only be changed there.');
        await unpayWith({ read, write }, { deposit: id, payment, account }, check);
      }
    }
    const txn = `${form.entity}/${id}`;
    await ctx.db.batch([
      sorted(ctx.params.id, id, account, monthOf(money.TxnDate)),
      ...(form.payment ? [] : [['DELETE FROM portal.txn_questions WHERE client_id = $1 AND txn = $2', [ctx.params.id, txn]]]),
      auditEntry(ctx.user.id, 'category_set', ctx.params.id, { txn, name: String(money.PrivateNote || money.Line?.[0]?.Description || form.entity).slice(0, 120), date: money.TxnDate, currency, ...(form.payment ? { from: type } : { to: to.slice(0, 200) }) }),
    ]);
    return { entity: form.entity, id, total: Number(money.TotalAmt), expected: Number(money.TotalAmt), back: { payment, account } };
  });
}

/** The account for money in transit. It is made when it is needed for the first time. */
async function transitIn(ctx, { read, write }, chart) {
  const known = chart.find((entry) => isTransit(entry) && !entry.inactive);
  if (known) return known;
  const there = ((await read('query', { query: `select * from Account where Name = '${TRANSIT}'` })).QueryResponse?.Account || []).map((account) => ({ id: String(account.Id), number: account.AcctNum || null, name: account.FullyQualifiedName || account.Name, type: account.AccountType })).find(isTransit);
  const made = there || await addAccount({ write }, { name: TRANSIT, type: 'Bank', detail: 'CashOnHand' }, crypto.randomUUID());
  await ctx.db.batch(accountAdded(ctx, made));
  return made;
}
