// What stands in the books of a QuickBooks Online company, made from Intuit's answers into what our pages show: the
// company, its months, its accounts and their ledger, transactions, files and reports. read is that of companyAt in
// intuit.js, or that of the test books in sample.js. Nothing is changed here (see entries.js).
import { IntuitError } from './intuit.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const text = (value, max) => String(value ?? '').trim().slice(0, max) || null;
export const round = (value) => Math.round(value * 100) / 100 || 0;
const numberOf = (cell) => Number(String(cell?.value ?? '').replace(/,/g, '')) || 0;

function website(value) {
  const address = text(value, 190);
  const full = address && (/^https?:\/\//i.test(address) ? address : `https://${address}`);
  return full && /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(full) ? full : null;
}

/** Name, contact details and accounting settings of the company. */
export async function readCompany(read, realmId) {
  const { CompanyInfo: info = {} } = await read(`companyinfo/${realmId}`);
  const { Preferences: preferences = {} } = await read('preferences').catch((error) => { if (error.code === 'reconnect') throw error; return {}; });
  const place = info.CompanyAddr || info.LegalAddr || {};
  const start = MONTHS.indexOf(info.FiscalYearStartMonth);
  const country = text(info.Country, 2)?.toUpperCase() || null;
  return {
    name: text(info.CompanyName, 160),
    legal_name: text(info.LegalName, 160),
    country,
    email: text(info.Email?.Address, 254),
    phone: text(info.PrimaryPhone?.FreeFormNumber, 40),
    website: website(info.WebAddr?.URI),
    industry: text((info.NameValue || []).find((entry) => entry.Name === 'IndustryType')?.Value, 80),
    location: text(place.City, 120),
    address: text([place.Line1, place.Line2, [place.City, place.CountrySubDivisionCode, place.PostalCode].filter(Boolean).join(' ')].filter(Boolean).join('\n'), 400),
    currency: text(preferences.CurrencyPrefs?.HomeCurrency?.value, 3),
    // Such a company calls the amounts in its ledger differently
    multicurrency: preferences.CurrencyPrefs?.MultiCurrencyEnabled === true,
    // Outside the United States every line of a purchase or a sale then carries a VAT code
    vat: preferences.TaxPrefs?.UsingSalesTax === true && country !== 'US',
    basis: { Accrual: 'accrual', Cash: 'cash' }[preferences.ReportPrefs?.ReportBasis] || null,
    // The financial year ends in the month before the one it starts in
    year_end: start < 0 ? null : start || 12,
    // Books up to this day are locked ("Close the books"). It can only be set in QuickBooks itself.
    closed_through: text(preferences.AccountingInfoPrefs?.BookCloseDate, 10),
  };
}

// ---------- Months ----------
/** The twelve months up to a day, in two halves: Intuit advises at most six months per report. */
export function reportRanges(until) {
  const [year, month] = until.split('-').map(Number);
  const months = Array.from({ length: 12 }, (_, index) => new Date(Date.UTC(year, month - 12 + index, 1)).toISOString().slice(0, 10));
  const dayBefore = (date) => new Date(Date.parse(date) - 86_400_000).toISOString().slice(0, 10);
  return [{ months: months.slice(0, 6), end: dayBefore(months[6]) }, { months: months.slice(6), end: until }];
}

// The sections of a profit and loss statement. Intuit names them the same in every country and language.
const SECTIONS = { income: 'Income', cogs: 'COGS', expenses: 'Expenses', other_income: 'OtherIncome', other_expenses: 'OtherExpenses', net_income: 'NetIncome' };

function section(rows, group) {
  for (const row of rows?.Row || []) {
    const found = row.group === group ? row : section(row.Rows, group);
    if (found) return found;
  }
  return null;
}

/** In which column of a report with one column per month each of these months stands. 0: the report has no figures. */
function columnsOf(report, months) {
  const columns = report.Columns?.Column || [];
  const hasData = !(report.Header?.Option || []).some((option) => option.Name === 'NoReportData' && String(option.Value) === 'true');
  const startOf = (column) => (column.MetaData || []).find((entry) => entry.Name === 'StartDate')?.Value?.slice(0, 7);
  return months.map((month, index) => {
    // The column says which month it is; without that, the columns follow the account names in order
    let at = columns.findIndex((column) => startOf(column) === month.slice(0, 7));
    if (at < 1 && !columns.some(startOf) && columns.length > months.length) at = index + 1;
    if (at < 1 && hasData) throw new IntuitError('failed', `${report.Header?.ReportName} without a column for ${month}`);
    return Math.max(at, 0);
  });
}

/** One entry per month from a profit and loss report with a column for every month. */
export function monthsOf(report, months) {
  const places = columnsOf(report, months);
  return months.map((month, index) => {
    const entry = { month };
    for (const [name, group] of Object.entries(SECTIONS)) entry[name] = places[index] ? numberOf(section(report.Rows, group)?.Summary?.ColData?.[places[index]]) : 0;
    return entry;
  });
}

const byMonth = (read, name, { months, end }) => read(`reports/${name}`, { start_date: months[0], end_date: end, summarize_column_by: 'Month' });

/** The last twelve months, and from the same reports what came together on each income and cost account: { months, totals: { [account]: amount } }. */
export async function readMonths(read, today) {
  const halves = reportRanges(today);
  const reports = await Promise.all(halves.map((half) => byMonth(read, 'ProfitAndLoss', half)));
  const totals = {};
  reports.forEach((report, index) => {
    for (const [id, values] of Object.entries(valuesOf(report, halves[index].months))) totals[id] = round(values.reduce((sum, value) => sum + value, totals[id] || 0));
  });
  return { months: reports.flatMap((report, index) => monthsOf(report, halves[index].months)), totals };
}

/** The largest income and cost accounts of a year, from the totals of readMonths: { income: [{ id, name, amount }], costs: […] }. */
export function largest(accounts, totals) {
  const of = (types) => accounts.filter((account) => types.includes(account.type) && totals[account.id] > 0)
    .map(({ id, name }) => ({ id, name, amount: totals[id] })).sort((a, b) => b.amount - a.amount).slice(0, 8);
  return { income: of(['Income', 'Other Income']), costs: of(['Cost of Goods Sold', 'Expense', 'Other Expense']) };
}

/** The amount of every account in each month of a report with one column per month: { [account]: [amount, …] }. */
function valuesOf(report, months) {
  const places = columnsOf(report, months);
  const values = {};
  const take = (cells) => { if (cells?.[0]?.id) values[cells[0].id] = places.map((at) => (at ? numberOf(cells[at]) : 0)); };
  // An account with accounts below it stands in the header of its section
  const walk = (rows) => { for (const row of rows?.Row || []) { take(row.Header?.ColData); take(row.ColData); walk(row.Rows); } };
  walk(report.Rows);
  return values;
}

/**
 * All accounts over the twelve months up to a day: { months, values: { [account]: [amount, …] } }. For income and costs
 * the amount is what came together in the month, for every other account what stood on it at the end of the month.
 */
export async function readAccountMonths(read, until) {
  const halves = reportRanges(until);
  const parts = await Promise.all(halves.map(async (half) => {
    const [profit, balance] = await Promise.all(['ProfitAndLoss', 'BalanceSheet'].map((name) => byMonth(read, name, half)));
    return { ...valuesOf(balance, half.months), ...valuesOf(profit, half.months) };
  }));
  const months = halves.flatMap((half) => half.months);
  const values = {};
  for (const id of new Set(parts.flatMap(Object.keys))) values[id] = parts.flatMap((part, index) => part[id] || halves[index].months.map(() => 0));
  return { months, values };
}

// ---------- The ledger ----------
/** Accounts that grow on the debit side. All others grow on the credit side. */
const DEBIT = ['Bank', 'Accounts Receivable', 'Other Current Asset', 'Fixed Asset', 'Other Asset', 'Expense', 'Other Expense', 'Cost of Goods Sold'];
export const growsByDebit = (type) => DEBIT.includes(type);
/** Accounts that start every financial year at zero. */
export const isYearly = (type) => ['Income', 'Other Income', 'Cost of Goods Sold', 'Expense', 'Other Expense'].includes(type);

// What the amounts are called in a ledger report. A company with several currencies has them in its home currency.
const AMOUNTS = { debit: 'debt_amt', credit: 'credit_amt', amount: 'subt_nat_amount', balance: 'rbal_nat_amount' };
const HOME_AMOUNTS = { debit: 'debt_home_amt', credit: 'credit_home_amt', amount: 'subt_nat_home_amount', balance: 'rbal_nat_home_amount' };

// The kinds of transactions: what they are called in the API, and by what names reports know them
const KINDS = {
  Purchase: ['Expense', 'Cash Expense', 'Credit Card Expense', 'Credit Card Credit', 'Expenditure', 'Check', 'Cheque'],
  Bill: ['Bill'], BillPayment: ['Bill Payment', 'Bill Payment (Check)', 'Bill Payment (Cheque)', 'Bill Payment (Credit Card)'], VendorCredit: ['Vendor Credit', 'Supplier Credit'],
  Invoice: ['Invoice'], Payment: ['Payment'], SalesReceipt: ['Sales Receipt'], CreditMemo: ['Credit Memo', 'Credit Note'], RefundReceipt: ['Refund', 'Refund Receipt'],
  Deposit: ['Deposit'], Transfer: ['Transfer'], JournalEntry: ['Journal Entry', 'Journal'],
};
const ENTITIES = Object.fromEntries(Object.entries(KINDS).flatMap(([entity, names]) => names.map((name) => [name, entity])));
export const entityOf = (type) => ENTITIES[type] || null;
/** Any spelling of a kind as we write it, or null: "invoice" becomes "Invoice". */
export const entityNamed = (name) => Object.keys(KINDS).find((entity) => entity.toLowerCase() === String(name).toLowerCase()) || null;
/** What a transaction is about in all. QuickBooks gives 0 for a journal entry, so its debits are added up. */
export const totalOf = (entry) => Number(entry.TotalAmt) || Number(entry.Amount) || round((entry.Line || []).reduce((sum, line) => sum + (line.JournalEntryLineDetail?.PostingType === 'Debit' ? Number(line.Amount) : 0), 0));

/** Whose lines lie on accounts we can change. The others, such as invoices, take theirs from a product. */
export const isChangeable = (entity) => ['Purchase', 'Bill', 'VendorCredit', 'Deposit', 'JournalEntry'].includes(entity);

// What the ledger writes when an entry has more than one account on its other side. With VAT that is nearly always so.
const SPLIT = '-Split-';

/** Finds out from the transactions themselves which accounts stand behind "-Split-". The tax does not count as one. */
async function nameSplits(read, accounts, items, from, to) {
  const open = items.filter((item) => item.category === SPLIT);
  const found = new Map();
  await Promise.all([...new Set(open.filter((item) => item.changeable).map((item) => item.entity))].map(async (entity) => {
    const { QueryResponse: answer } = await read('query', { query: `select * from ${entity} where TxnDate >= '${from}' and TxnDate <= '${to}' maxresults 1000` });
    for (const entry of answer?.[entity] || []) found.set(`${entity}/${entry.Id}`, [...new Set((entry.Line || []).map((line) => line[line.DetailType]?.AccountRef?.value))]);
  }));
  for (const item of open) {
    const others = accounts.filter((account) => account.id !== item.account_id && found.get(`${item.entity}/${item.id}`)?.includes(account.id));
    item.category = others.length === 1 ? others[0].name : null;
    item.category_id = others.length === 1 ? others[0].id : null;
    if (others.length !== 1) item.categories = others.map((account) => account.name);
  }
}

/**
 * The ledger of some accounts between two days, the oldest entry first: { items, opening }. ids: null for all accounts.
 * items: category is the other side of the entry. An entry over several accounts has none, but categories with their names.
 *        amount is positive when money came in and negative when it went out, whatever kind the account is of.
 * opening: { [account]: what stood on it before the first day }. Income and cost accounts have none.
 */
export async function readLedger(read, { accounts, ids, from, to, multicurrency = false, splits = true }) {
  if (ids && !ids.length) return { items: [], opening: {} };
  const names = multicurrency ? HOME_AMOUNTS : AMOUNTS;
  const report = await read('reports/GeneralLedger', {
    start_date: from, end_date: to, ...(ids && { account: ids.join(',') }), columns: ['tx_date', 'txn_type', 'doc_num', 'name', 'memo', 'split_acc', 'is_cleared', ...Object.values(names)].join(','),
  });
  const keys = (report.Columns?.Column || []).map((column) => (column.MetaData || []).find((entry) => entry.Name === 'ColKey')?.Value || column.ColType);
  const types = new Map(accounts.map((account) => [account.id, account.type]));
  const items = [];
  const opening = {};
  const walk = (rows, account) => {
    for (const row of rows?.Row || []) {
      const cell = (key) => row.ColData?.[keys.indexOf(key)];
      const type = text(cell('txn_type')?.value, 40);
      if (type) {
        const grown = numberOf(cell(names.amount));
        const kind = types.get(account.id);
        const value = growsByDebit(kind) ? grown : -grown; // as a debit
        const debit = numberOf(cell(names.debit));
        const credit = numberOf(cell(names.credit));
        const split = cell('split_acc');
        const entity = entityOf(type);
        items.push({
          id: text(cell('txn_type').id, 40), type, entity, changeable: isChangeable(entity), date: text(cell('tx_date')?.value, 10), number: text(cell('doc_num')?.value, 40),
          name: text(cell('name')?.value, 120), memo: text(cell('memo')?.value, 200),
          ...(debit || credit ? { debit, credit } : { debit: Math.max(value, 0), credit: Math.max(-value, 0) }),
          // More on a bank or income account is money in, more on a cost or card account is money out
          amount: (['Bank', 'Income', 'Other Income'].includes(kind) ? grown : -grown) || 0,
          account: account.name, account_id: account.id, category: text(split?.value, 100), category_id: text(split?.id, 40),
          reconciled: /^r/i.test(cell('is_cleared')?.value || ''),
          cleared: /^[cr]/i.test(cell('is_cleared')?.value || ''), // came from the bank, or was matched with it
        });
      } else if (row.ColData && account.id) opening[account.id] = numberOf(cell(names.balance)); // the row "Beginning Balance"
      const head = row.Header?.ColData?.[0];
      walk(row.Rows, head?.value ? { id: text(head.id, 40), name: text(head.value, 100) } : account);
    }
  };
  walk(report.Rows, {});
  if (splits) await nameSplits(read, accounts, items, from, to);
  return { items: items.sort((a, b) => String(a.date).localeCompare(String(b.date))), opening };
}

/** Every transaction between two days once, the latest first. It stands under its bank, card, customer or supplier account if it has one. */
export async function readJournal(read, accounts, from, to, multicurrency) {
  const { items } = await readLedger(read, { accounts, ids: null, from, to, multicurrency });
  const order = ['Bank', 'Credit Card', 'Accounts Receivable', 'Accounts Payable'];
  const types = new Map(accounts.map((account) => [account.id, account.type]));
  const rankOf = (item) => { const at = order.indexOf(types.get(item.account_id)); return at < 0 ? order.length : at; };
  const found = new Map();
  for (const item of items.reverse()) {
    const txn = `${item.entity || item.type}/${item.id}`;
    if (!found.has(txn) || rankOf(item) < rankOf(found.get(txn))) found.set(txn, item);
  }
  return [...found.values()];
}

// What counts as a sale and what as a purchase for the tax, and whether it adds to it or takes away from it
const TAXED = { sales: { Invoice: 1, SalesReceipt: 1, CreditMemo: -1, RefundReceipt: -1, Deposit: 1 }, purchases: { Bill: 1, Purchase: 1, VendorCredit: -1 } };
/** Whose tax it is, 'sales' or 'purchases'. Money that comes back on an account of costs takes away from the tax on purchases. */
export const taxSideOf = (entity, account) => (entity in TAXED.sales && !(entity === 'Deposit' && /expense|cost of goods/i.test(account?.type)) ? 'sales' : 'purchases');
const rowsOf = async (read, entity, from, to) => (await read('query', { query: `select * from ${entity} where TxnDate >= '${from}' and TxnDate <= '${to}' orderby TxnDate desc maxresults 1000` })).QueryResponse?.[entity] || [];

/** The VAT codes on the lines of transactions between two days: Map(transaction: [{ account, amount, code }]). */
async function readCodes(read, entities, from, to) {
  const found = new Map();
  await Promise.all(entities.map(async (entity) => {
    for (const row of await rowsOf(read, entity, from, to)) {
      found.set(`${entity}/${row.Id}`, (row.Line || []).flatMap((line) => {
        const detail = line[line.DetailType];
        return detail?.TaxCodeRef ? [{ account: (detail.AccountRef || detail.ItemAccountRef)?.value, amount: Math.abs(Number(line.Amount)), code: String(detail.TaxCodeRef.value) }] : [];
      }));
    }
  }));
  return found;
}

/**
 * The transactions between two days as a primanota: one record for each contra account, so a transaction over three
 * accounts makes two of them. amount: positive where the account is debited, with the VAT in it as with a tax key in
 * DATEV; tax: the VAT code on it in QuickBooks. Where the code does not come to the VAT, the VAT makes a record of its own.
 */
export async function readPrimanota(read, accounts, from, to, { taxes, multicurrency }) {
  const { items } = await readLedger(read, { accounts, ids: null, from, to, multicurrency, splits: false });
  const known = new Map(accounts.map((account) => [account.id, account]));
  const rankOf = (item) => { const at = [['Bank', 'Credit Card'], ['Accounts Receivable'], ['Accounts Payable']].findIndex((types) => types.includes(known.get(item.account_id)?.type)); return at < 0 ? 3 : at; };
  const debit = (item) => round(item.debit - item.credit);
  const isTax = (item) => known.get(item.account_id)?.tax;
  const sum = (list) => round(list.reduce((total, item) => total + debit(item), 0));
  const transactions = new Map();
  for (const item of items.filter(debit)) { const txn = `${item.entity || item.type}/${item.id}`; transactions.set(txn, [...(transactions.get(txn) || []), item]); }
  const used = taxes.length ? await readCodes(read, Object.values(TAXED).flatMap(Object.keys).filter((entity) => items.some((item) => item.entity === entity)), from, to) : new Map();
  return [...transactions].flatMap(([txn, lines]) => {
    // Of two bank accounts it is the one the money left, otherwise the one with the largest amount
    const left = (item) => Number(!rankOf(item) && debit(item) < 0);
    const [own] = [...lines].sort((a, b) => rankOf(a) - rankOf(b) || left(b) - left(a) || Math.abs(debit(b)) - Math.abs(debit(a)));
    const elsewhere = lines.filter((item) => item.account_id !== own.account_id);
    let others = elsewhere.length ? elsewhere : lines.filter((item) => item !== own);
    const nets = others.filter((item) => !isTax(item));
    const coded = used.get(txn) || [];
    const codeOf = (item) => {
      const here = coded.filter((line) => line.account === item.account_id);
      const line = here.find((entry) => entry.amount === Math.abs(debit(item))) || here[0] || (coded.every((entry) => entry.code === coded[0].code) && coded[0]);
      return taxes.find((entry) => entry.id === line?.code);
    };
    const parts = nets.map((item) => {
      const code = codeOf(item);
      const rate = code?.[taxSideOf(own.entity, known.get(item.account_id))] || 0;
      return { ...item, code: code?.id, rate, debit: round(debit(item) * (1 + rate / 100)), credit: 0 };
    });
    // A reverse charge comes to nothing on the VAT account and needs no record
    const off = round(sum(nets) + sum(others.filter(isTax)) - sum(parts));
    if (nets.length && (!off || (Math.abs(off) <= 0.02 * parts.length && parts.some((part) => part.rate)))) {
      const largest = parts.filter((part) => part.rate).sort((x, y) => Math.abs(y.debit) - Math.abs(x.debit))[0];
      if (off) largest.debit = round(largest.debit + off);
      others = parts;
    }
    return others.map((item) => ({
      id: own.id, type: own.type, entity: own.entity, date: own.date, number: own.number, name: own.name || item.name, memo: item.memo || own.memo, amount: -debit(item),
      account: own.account, account_id: own.account_id, contra: item.account, contra_id: item.account_id, tax: item.code || null,
    }));
  });
}

// The accounts on which QuickBooks and its users park what nobody has assigned yet. "Unposted" is ours: bank rules in
// QuickBooks put new bank lines there (see Feed.jsx)
const UNSORTED = /^(uncategori[sz]ed (income|expenses?|assets?)|ask my accountant|unposted)$/i;
export const isParked = (account) => UNSORTED.test(account.name.split(':').at(-1));

/** Transactions between two days that still need a category, the latest first, with how many there are in each month. */
export async function readUnsorted(read, accounts, from, to, multicurrency) {
  const { items } = await readLedger(read, { accounts, ids: accounts.filter(isParked).map((account) => account.id), from, to, multicurrency });
  const months = {};
  for (const item of items) months[`${item.date?.slice(0, 7)}-01`] = (months[`${item.date?.slice(0, 7)}-01`] || 0) + 1;
  return { count: items.length, months, items: items.reverse() };
}

/**
 * An account of our own in the books, as "Geldtransit" in DATEV: what goes from one own account to another, and what a
 * supplier is paid on the way from the bank to the bill. QuickBooks puts no line of a bank on a bill, but it pays a bill
 * from an account of the kind "Bank". It always has to come back to nothing.
 */
export const TRANSIT = 'Money in transit';
export const isTransit = (account) => account?.type === 'Bank' && account.name.toLowerCase() === TRANSIT.toLowerCase();

/** Everything that moved on the bank and card accounts between two days, the latest first. */
export const readMoves = async (read, accounts, from, to, multicurrency) => (await readLedger(read, {
  accounts, ids: accounts.filter((account) => ['Bank', 'Credit Card'].includes(account.type) && !isTransit(account)).map((account) => account.id), from, to, multicurrency,
})).items.reverse();

// ---------- What the books look like today ----------
const BALANCES = { Bank: 'bank', 'Credit Card': 'cards', 'Accounts Receivable': 'receivables', 'Accounts Payable': 'payables' };
const ASKED = 200; // entries read per list
const KEPT = 50; // entries kept per list in our copy; the counts cover all that were read

/** One part of the books that may be missing without losing the rest. */
const optional = (part, promise) => promise.catch((error) => {
  if (error.code !== 'failed') throw error;
  console.error(`quickbooks ${part}: ${error.message}`);
  return null;
});

/** Unpaid invoices ('Invoice') or bills ('Bill'), the longest due first. */
export async function readUnpaid(read, entity, today, kept = ASKED) {
  const rows = (await read('query', { query: `select * from ${entity} where Balance > '0' orderby DueDate maxresults ${ASKED}` })).QueryResponse?.[entity] || [];
  return {
    count: rows.length, more: rows.length === ASKED, overdue: rows.filter((row) => row.DueDate && row.DueDate < today).length,
    items: rows.slice(0, kept).map((row) => ({
      id: String(row.Id), number: text(row.DocNumber, 40), name: text((row.CustomerRef || row.VendorRef)?.name, 120),
      date: text(row.TxnDate, 10), due: text(row.DueDate, 10), amount: Number(row.Balance) || 0, currency: text(row.CurrencyRef?.value, 3),
    })),
  };
}

// What a company sells and what it buys: the transactions of each side, and the people on it
const SIDES = { sales: { entities: ['Invoice', 'SalesReceipt'], people: 'Customer' }, purchases: { entities: ['Bill', 'Purchase'], people: 'Vendor' } };

/**
 * One side of the trade since a day: { items, people, more }, the latest first. Invoices and bills that are still open
 * are in it whatever their age. rate: turns an amount into the currency of the company. more: there are more than we ask for.
 */
export async function readTrade(read, accounts, side, from, to) {
  const { entities, people } = SIDES[side];
  // Paying off a card is kept as an expense too, but nothing was bought
  const money = new Set(accounts.filter((account) => ['Bank', 'Credit Card'].includes(account.type)).map((account) => account.id));
  const onlyMoves = (row) => { const booked = (row.Line || []).map((line) => line[line.DetailType]?.AccountRef?.value).filter(Boolean); return booked.length > 0 && booked.every((id) => money.has(id)); };
  const [document] = entities;
  const ask = async (entity, where) => (await read('query', { query: `select * from ${entity} where ${where} maxresults 1000` })).QueryResponse?.[entity] || [];
  const [persons, open, ...lists] = await Promise.all([
    ask(people, 'Active = true'), ask(document, "Balance > '0'"),
    ...entities.map((entity) => ask(entity, `TxnDate >= '${from}' and TxnDate <= '${to}' orderby TxnDate desc`)),
  ]);
  const items = new Map();
  [...lists, open].forEach((list, index) => {
    const entity = entities[index] || document;
    for (const row of list) {
      if (entity === 'Purchase' && onlyMoves(row)) continue;
      const person = row.CustomerRef || row.VendorRef || row.EntityRef;
      const total = (Number(row.TotalAmt) || 0) * (row.Credit ? -1 : 1);
      items.set(`${entity}/${row.Id}`, {
        entity, id: String(row.Id), number: text(row.DocNumber, 40), person: person ? String(person.value) : null, name: text(person?.name, 120), memo: text(row.PrivateNote, 200),
        date: text(row.TxnDate, 10), due: text(row.DueDate, 10), total, open: Number(row.Balance) || 0, rate: Number(row.ExchangeRate) || 1, currency: text(row.CurrencyRef?.value, 3),
      });
    }
  });
  return {
    items: [...items.values()].sort((a, b) => String(b.date).localeCompare(String(a.date))), more: lists.some((list) => list.length === 1000),
    people: persons.map((person) => ({ id: String(person.Id), name: text(person.DisplayName, 120), email: text(person.PrimaryEmailAddr?.Address, 254), phone: text(person.PrimaryPhone?.FreeFormNumber, 40) })),
  };
}

const KEPT_TAX = ['SalesTaxPayable', 'GlobalTaxPayable', 'GlobalTaxSuspense'];
/**
 * accounts: the chart of accounts. inactive: no longer used; currency: only when it is not that of the company.
 * balances: what is in the bank, what customers owe, what is owed to suppliers and on cards.
 * work: what there is to do in the books since a day. A list that could not be read is null.
 */
export async function readBooks(read, today, company, since) {
  const [answer, invoices, bills] = await Promise.all([
    // Accounts that are no longer used still have figures in earlier months
    read('query', { query: 'select * from Account where Active in (true, false) maxresults 1000' }),
    optional('invoices', readUnpaid(read, 'Invoice', today, KEPT)),
    optional('bills', readUnpaid(read, 'Bill', today, KEPT)),
  ]);
  const chart = answer.QueryResponse?.Account || [];
  const isForeign = (account) => Boolean(company.currency && account.CurrencyRef?.value && account.CurrencyRef.value !== company.currency);
  const accounts = chart.map((account) => ({
    id: String(account.Id), number: text(account.AcctNum, 20), name: text(account.FullyQualifiedName || account.Name, 200) || '', type: account.AccountType,
    ...(KEPT_TAX.includes(account.AccountSubType) && { tax: true }), // QuickBooks posts to it by itself and lets nobody else
    ...(account.Active === false && { inactive: true }), ...(isForeign(account) && { currency: account.CurrencyRef.value }),
  }));
  const balances = { bank: 0, cards: 0, receivables: 0, payables: 0, accounts: [], foreign: false };
  for (const account of chart) {
    const kind = BALANCES[account.AccountType];
    if (!kind) continue;
    // QuickBooks shows what the company owes as a negative number
    const amount = (Number(account.CurrentBalance) || 0) * (kind === 'cards' || kind === 'payables' ? -1 : 1) || 0;
    // Accounts in another currency are listed but cannot be added up with the others
    if (isForeign(account)) balances.foreign = true;
    else balances[kind] = round(balances[kind] + amount);
    const isEmptyTransit = !amount && isTransit({ type: account.AccountType, name: account.Name });
    if ((kind === 'bank' || kind === 'cards') && !isEmptyTransit) balances.accounts.push({ id: String(account.Id), name: text(account.Name, 100), kind, amount, currency: account.CurrencyRef?.value || company.currency });
  }
  const unsorted = await optional('transactions', readUnsorted(read, accounts, since, today, company.multicurrency));
  return { accounts, balances, work: { unsorted: unsorted && { ...unsorted, items: unsorted.items.slice(0, KEPT) }, invoices, bills } };
}

// ---------- Single transactions and files ----------
/** One transaction as Intuit keeps it. */
export async function readEntry(read, entity, id) {
  const { [entity]: entry } = await read(`${entity.toLowerCase()}/${id}`);
  if (!entry) throw new IntuitError('missing', `${entity} ${id} came back empty`);
  return entry;
}

/**
 * What a transaction does to the accounts: [{ line, account_id, account, text, debit, credit }]. line: only where the
 * account can be changed. taxName: what the tax is called there; the API does not say on which account it stands.
 */
export function sidesOf(entity, entry, accounts, taxName) {
  const sides = [];
  const add = (ref, amount, more) => {
    if (!round(amount)) return;
    const known = accounts.find((account) => account.id === ref?.value);
    sides.push({ account_id: known?.id || null, account: known?.name || ref?.name || 'Undeposited funds', debit: round(Math.max(amount, 0)), credit: round(Math.max(-amount, 0)), ...more });
  };
  const ofType = (type, name) => ({ value: accounts.find((account) => account.type === type)?.id, name });
  const receivable = entry.ARAccountRef || ofType('Accounts Receivable', 'Accounts receivable');
  const payable = entry.APAccountRef || ofType('Accounts Payable', 'Accounts payable');
  const total = totalOf(entry);
  /** sign: 1 when the lines stand on the debit side, as costs do. */
  const lines = (sign) => {
    for (const line of entry.Line || []) {
      const detail = line[line.DetailType];
      if (!detail || line.DetailType === 'SubTotalLineDetail') continue;
      const credit = detail.PostingType === 'Credit' || line.DetailType === 'DiscountLineDetail' ? -1 : 1;
      const own = detail.AccountRef;
      // The number of a product is not the number of an account
      add(own || detail.ItemAccountRef || detail.DiscountAccountRef || (detail.ItemRef && { name: detail.ItemRef.name }), sign * credit * Number(line.Amount),
        { text: text(line.Description, 200), line: own && isChangeable(entity) ? line.Id : null });
    }
    add({ name: taxName }, sign * Number(entry.TxnTaxDetail?.TotalTax || 0));
  };
  const refund = entry.Credit ? -1 : 1;
  ({
    Purchase: () => { lines(refund); add(entry.AccountRef, -refund * total); },
    Bill: () => { lines(1); add(payable, -total); },
    VendorCredit: () => { add(payable, total); lines(-1); },
    BillPayment: () => { add(payable, total); add(entry.CheckPayment?.BankAccountRef || entry.CreditCardPayment?.CCAccountRef, -total); },
    Invoice: () => { add(receivable, total); lines(-1); },
    CreditMemo: () => { lines(1); add(receivable, -total); },
    SalesReceipt: () => { add(entry.DepositToAccountRef, total); lines(-1); },
    RefundReceipt: () => { lines(1); add(entry.DepositToAccountRef, -total); },
    Payment: () => { add(entry.DepositToAccountRef, total); add(receivable, -total); },
    Deposit: () => { add(entry.DepositToAccountRef, total); lines(-1); },
    Transfer: () => { add(entry.ToAccountRef, total); add(entry.FromAccountRef, -total); },
    JournalEntry: () => lines(1),
  })[entity]();
  return sides;
}

/** A file among the attachments of a company, with the transactions it belongs to. */
export const fileOf = (file) => ({
  id: String(file.Id), name: text(file.FileName, 200), type: text(file.ContentType, 100), size: Number(file.Size) || 0, sent_at: file.MetaData?.CreateTime || null,
  entries: (file.AttachableRef || []).map(({ EntityRef: ref }) => ({ entity: entityNamed(ref?.type), id: String(ref?.value) })).filter((entry) => entry.entity),
});
const filesWhere = async (read, where) => ((await read('query', { query: `select * from Attachable where ${where} maxresults 1000` })).QueryResponse?.Attachable || [])
  .filter((file) => file.FileName).map(fileOf);

/** All files added since a day, the latest first. */
export const readFiles = (read, since) => filesWhere(read, `MetaData.CreateTime >= '${since}' orderby MetaData.CreateTime desc`);
/** The files of one transaction. */
export const readFilesOf = (read, entity, id) => filesWhere(read, `AttachableRef.EntityRef.Type = '${entity}' and AttachableRef.EntityRef.value = '${id}'`);

// ---------- What an entry can be made of ----------
const all = async (read, entity, where = 'where Active = true ') => (await read('query', { query: `select * from ${entity} ${where}maxresults 1000` })).QueryResponse?.[entity] || [];
const named = (list) => list.map((entry) => ({
  id: String(entry.Id), name: text(entry.DisplayName || entry.FullyQualifiedName || entry.Name, 200), ...(entry.CurrencyRef?.value && { currency: entry.CurrencyRef.value }),
})).filter((entry) => entry.name);

/** The suppliers ('Vendor') or the customers ('Customer') of a company: [{ id, name, currency }]. */
export const readNames = async (read, entity) => named(await all(read, entity));
/** One of them, or null. */
export const readName = async (read, entity, id) => named([(await read(`${entity.toLowerCase()}/${id}`))[entity]].filter(Boolean))[0] || null;
/** The products and services that can be on an invoice. Headings among them cannot. */
export const readItems = async (read) => named((await all(read, 'Item')).filter((item) => item.Type !== 'Category'));

/**
 * The VAT codes with their rates in percent: [{ id, name, purchases, sales, reverse }]. null: the code has none on that
 * side. reverse: the rate of a reverse charge. The buyer owes this VAT and reclaims it at once, so such a code consists
 * of two rates that take each other away, and nothing is added to what was paid.
 */
export async function readTaxes(read) {
  const [codes, rates] = await Promise.all([all(read, 'TaxCode'), all(read, 'TaxRate', '')]);
  const percent = new Map(rates.map((rate) => [String(rate.Id), Number(rate.RateValue) || 0]));
  const ratesOf = (list) => (list?.TaxRateDetail || []).map((entry) => percent.get(String(entry.TaxRateRef?.value)) || 0);
  const rateOf = (list) => (list?.TaxRateDetail?.length ? Math.max(0, round(ratesOf(list).reduce((sum, rate) => sum + rate, 0))) : null);
  const reverseOf = (list) => (ratesOf(list).some((rate) => rate < 0) ? Math.max(...ratesOf(list).map(Math.abs)) : null);
  return codes.map((code) => ({ id: String(code.Id), name: text(code.Name, 100), purchases: rateOf(code.PurchaseTaxRateList), sales: rateOf(code.SalesTaxRateList), reverse: reverseOf(code.PurchaseTaxRateList) }));
}

// ---------- Tax ----------
/**
 * The tax on sales and, with VAT, on purchases between two days: { sales, purchases, items, more }, each side being
 * { net, tax, rates: [{ name, net, tax }] }, in the currency of the company. items: every transaction behind it.
 * Journal entries are not in it: QuickBooks does not say to which side their tax belongs.
 */
export async function readTax(read, accounts, from, to, vat) {
  const money = new Set(accounts.filter((account) => ['Bank', 'Credit Card'].includes(account.type)).map((account) => account.id));
  const sides = vat ? ['sales', 'purchases'] : ['sales'];
  const [rateList, codeList] = await Promise.all([all(read, 'TaxRate', ''), vat ? all(read, 'TaxCode', '') : []]);
  const rates = new Map(rateList.map((rate) => [String(rate.Id), text(rate.Name, 100)]));
  // A VAT code is known by its own name. Those of its rates, such as "RCSP-20.0", stand nowhere in QuickBooks itself.
  const codesWith = (rate) => codeList.filter((code) => [code.PurchaseTaxRateList, code.SalesTaxRateList].some((list) => list?.TaxRateDetail?.some((entry) => String(entry.TaxRateRef?.value) === rate)));
  const nameOf = (rate, lines) => {
    const codes = codesWith(rate);
    return text((codes.find((code) => lines.some((line) => line[line.DetailType]?.TaxCodeRef?.value === String(code.Id))) || codes[0])?.Name, 100) || rates.get(rate);
  };
  const items = [];
  let more = false;
  await Promise.all(sides.flatMap((side) => Object.entries(TAXED[side]).map(async ([entity, direction]) => {
    const rows = await rowsOf(read, entity, from, to);
    more ||= rows.length === 1000;
    for (const row of rows) {
      const tax = Number(row.TxnTaxDetail?.TotalTax) || 0;
      const lines = (row.TxnTaxDetail?.TaxLine || []).filter((line) => line.TaxLineDetail);
      const booked = (row.Line || []).map((line) => line[line.DetailType]?.AccountRef?.value).filter(Boolean);
      // Money put on the bank is a sale only with a tax, and paying off a card is no purchase
      if ((entity === 'Deposit' && !tax && !lines.length) || (entity === 'Purchase' && booked.length && booked.every((id) => money.has(id)))) continue;
      // Money that came back from a supplier takes away from the tax on purchases
      const isBack = entity === 'Deposit' && vat && (row.Line || []).some((line) => line.DepositLineDetail?.TaxApplicableOn === 'Purchase');
      const sign = direction * (row.Credit || isBack ? -1 : 1) * (Number(row.ExchangeRate) || 1);
      const net = round((Number(row.TotalAmt) || 0) - tax);
      const parts = lines.map(({ Amount, TaxLineDetail: detail }) => ({ name: nameOf(String(detail.TaxRateRef?.value), row.Line || []) || `${detail.TaxPercent ?? 0}%`, net: Number(Amount) < 0 ? 0 : Number(detail.NetAmountTaxable) || 0, tax: Number(Amount) || 0 })); // a reverse charge has two lines for the same amount
      if (!parts.length && tax) parts.push({ name: `${net ? Math.round((tax / net) * 1000) / 10 : 0}%`, net, tax });
      // Several American taxes lie on the same amount, VAT rates each on their own
      const taxed = vat ? parts.reduce((sum, part) => sum + part.net, 0) : Math.max(0, ...parts.map((part) => part.net));
      if (Math.abs(round(net - taxed)) > 0.01 && net - taxed > 0) parts.push({ name: null, net: round(net - taxed), tax: 0 });
      const person = row.CustomerRef || row.VendorRef || row.EntityRef;
      items.push({
        side: isBack ? 'purchases' : side, entity, id: String(row.Id), date: text(row.TxnDate, 10), number: text(row.DocNumber, 40), name: text(person?.name, 120), memo: text(row.PrivateNote, 200),
        net: round(net * sign), tax: round(tax * sign), parts: parts.map((part) => ({ name: part.name, net: round(part.net * sign), tax: round(part.tax * sign) })),
      });
    }
  })));
  const sumOf = (side) => {
    const own = items.filter((item) => item.side === side);
    const byRate = new Map();
    for (const part of own.flatMap((item) => item.parts)) {
      const known = byRate.get(part.name) || { name: part.name, net: 0, tax: 0 };
      byRate.set(part.name, { ...known, net: round(known.net + part.net), tax: round(known.tax + part.tax) });
    }
    const add = (field) => round(own.reduce((sum, item) => sum + item[field], 0));
    return { net: add('net'), tax: add('tax'), rates: [...byRate.values()].sort((a, b) => b.tax - a.tax || b.net - a.net) };
  };
  return {
    sales: sumOf('sales'), purchases: vat ? sumOf('purchases') : null, more,
    items: items.map(({ parts, ...item }) => ({ ...item, rates: [...new Set(parts.map((part) => part.name).filter(Boolean))] })).sort((a, b) => String(b.date).localeCompare(String(a.date))),
  };
}

// ---------- Reports ----------
/** What stood on an account at the end of a day. */
export const readBalance = async (read, accountId, day) => (await readBalances(read, day))[accountId] || 0;
/** What stood on all accounts of the balance sheet, { [account]: amount }, as QuickBooks shows them: debts are positive. */
export async function readBalances(read, day) {
  const values = {};
  const walk = (rows) => { for (const row of rows?.Row || []) { for (const cells of [row.Header?.ColData, row.ColData]) if (cells?.[0]?.id) values[cells[0].id] = numberOf(cells.at(-1)); walk(row.Rows); } };
  walk((await read('reports/BalanceSheet', { start_date: day, end_date: day })).Rows);
  return values;
}

/** A report as a plain table: { columns, rows: [{ kind: 'head' | 'line' | 'total', level, id, cells }] }. id: the account, customer or supplier of the row. */
export function tableOf(report) {
  const rows = [];
  const add = (kind, level, data) => rows.push({ kind, level, id: data[0]?.id || null, cells: data.map((cell) => cell.value ?? '') });
  const walk = (list, level) => {
    for (const row of list?.Row || []) {
      if (row.Header?.ColData) add('head', level, row.Header.ColData);
      if (row.ColData) add('line', level, row.ColData);
      walk(row.Rows, level + 1);
      if (row.Summary?.ColData) add('total', level, row.Summary.ColData);
    }
  };
  walk(report.Rows, 0);
  return { columns: (report.Columns?.Column || []).map((column) => column.ColTitle || ''), basis: report.Header?.ReportBasis || null, currency: report.Header?.Currency || null, rows };
}
