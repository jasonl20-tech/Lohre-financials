// The books of a test client. A small ledger in our own database answers here the way QuickBooks Online does, so
// every page can be tried, and entries recorded and changed, without a real company. Only connections marked
// "sample" end up here (scripts/db/sample-client.mjs creates them).
//
// ledger: { company, preferences, taxAccount, accounts: [Account], entries: [{ kind: 'Purchase', cleared: 'R', …the object
// as Intuit returns it }], vendors, customers, items, taxes: [{ Id, Name, rate }], files: [Attachable], requests }
import { IntuitError } from './intuit.js';
import { growsByDebit, isYearly } from './ledger.js';

const isDebit = (account) => growsByDebit(account.AccountType);
const round = (value) => Math.round(value * 100) / 100 || 0;
const amount = (value) => (round(value) ? round(value).toFixed(2) : '');
const dayBefore = (date) => new Date(Date.parse(date) - 86_400_000).toISOString().slice(0, 10);

const LABELS = { CreditMemo: 'Credit Memo', VendorCredit: 'Vendor Credit', BillPayment: 'Bill Payment (Check)', JournalEntry: 'Journal Entry' };
const labelOf = (entry) => (entry.kind === 'Purchase' ? { Check: 'Check', CreditCard: 'Credit Card Expense' }[entry.PaymentType] || 'Expense' : LABELS[entry.kind] || entry.kind);
const personOf = (entry) => entry.EntityRef || entry.CustomerRef || entry.VendorRef;
const nameOf = (entry) => personOf(entry)?.name || '';

/** What an entry does to the accounts: [[account, amount, text]], debits positive. They always add up to zero. */
function postings(entry, accountOf, taxAccount) {
  const total = Number(entry.TotalAmt ?? entry.Amount);
  const tax = Number(entry.TxnTaxDetail?.TotalTax || 0);
  const lines = (sign) => [...(entry.Line || []).map((line) => {
    const detail = line[line.DetailType] || {};
    return [(detail.AccountRef || detail.ItemAccountRef)?.value, sign * Number(line.Amount) * (detail.PostingType === 'Credit' ? -1 : 1), line.Description];
  }), ...(tax ? [[taxAccount, sign * tax, 'VAT']] : [])];
  const receivables = accountOf('Accounts Receivable');
  const payables = accountOf('Accounts Payable');
  return {
    Purchase: () => [[entry.AccountRef.value, entry.Credit ? total : -total], ...lines(entry.Credit ? -1 : 1)],
    Deposit: () => [[entry.DepositToAccountRef.value, total], ...lines(-1)],
    Invoice: () => [[receivables, total], ...lines(-1)],
    Payment: () => [[entry.DepositToAccountRef.value, total], [receivables, -total]],
    CreditMemo: () => [[receivables, -total], ...lines(1)],
    Bill: () => [[payables, -total], ...lines(1)],
    VendorCredit: () => [[payables, total], ...lines(-1)],
    BillPayment: () => [[(entry.CheckPayment?.BankAccountRef || entry.CreditCardPayment?.CCAccountRef).value, -total], [payables, total]],
    Transfer: () => [[entry.ToAccountRef.value, total], [entry.FromAccountRef.value, -total]],
    JournalEntry: () => lines(1),
  }[entry.kind]();
}

/**
 * read, write, upload and open as in intuit.js. store: { save(ledger), keep(id, type, bytes), load(id) } keeps a changed
 * ledger and the files.
 */
export function sampleBooks(ledger, store) {
  const byId = new Map(ledger.accounts.map((account) => [account.Id, account]));
  const ofType = (type) => ledger.accounts.filter((account) => account.AccountType === type);
  const book = ledger.entries.map((entry) => ({ entry, date: entry.TxnDate, parts: postings(entry, (type) => ofType(type)[0]?.Id, ledger.taxAccount) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  /** How much an account moved between two days, counted the way the account grows. */
  const moved = (account, from, to) => round(book.reduce((sum, { date, parts }) => (date < from || date > to ? sum
    : sum + parts.reduce((own, [id, value]) => (id === account.Id ? own + value : own), 0)), 0) * (isDebit(account) ? 1 : -1));
  const START = '0000-00-00';
  const END = '9999-12-31';

  // ---------- Reports, in the shape of Intuit's ----------
  const row = (cells) => ({ type: 'Data', ColData: cells.map((cell) => (cell && typeof cell === 'object' ? cell : { value: String(cell ?? '') })) });
  const section = (group, title, rows, total) => ({ type: 'Section', group, ...(title && { Header: { ColData: [{ value: title }] } }), ...(rows && { Rows: { Row: rows } }), Summary: row(total) });
  const report = (name, query, columns, rows) => ({
    Header: { ReportName: name, ReportBasis: 'Accrual', Currency: ledger.preferences.CurrencyPrefs.HomeCurrency.value, StartPeriod: query.start_date, EndPeriod: query.end_date, Option: [{ Name: 'NoReportData', Value: 'false' }] },
    Columns: { Column: columns }, Rows: { Row: rows },
  });
  const plain = (...titles) => titles.map((title, index) => ({ ColTitle: title, ColType: index ? 'Money' : 'Account' }));

  /** The columns of a report: one per month and, for figures that can be added up, the total. */
  function ranges({ start_date: from, end_date: to, summarize_column_by: by }, total = true) {
    const list = [];
    if (by === 'Month') {
      for (let start = from; start <= to;) {
        const next = new Date(Date.UTC(Number(start.slice(0, 4)), Number(start.slice(5, 7)), 1)).toISOString().slice(0, 10);
        list.push({ title: new Date(`${start}T00:00Z`).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }), from: start, to: [dayBefore(next), to].sort()[0] });
        start = next;
      }
    }
    return total || !list.length ? [...list, { title: 'Total', from, to }] : list;
  }
  const titled = (columns) => [{ ColTitle: '', ColType: 'Account' }, ...columns.map(({ title, from, to }) => ({
    ColTitle: title, ColType: 'Money', ...(title !== 'Total' && { MetaData: [{ Name: 'StartDate', Value: from }, { Name: 'EndDate', Value: to }] }) }))];
  const lines = (types, columns, value) => ledger.accounts.filter((account) => types.includes(account.AccountType))
    .map((account) => ({ account, values: columns.map((column) => value(account, column)) })).filter(({ values }) => values.some(Boolean));
  const sum = (list, columns) => columns.map((_, index) => round(list.reduce((total, { values }) => total + values[index], 0)));
  const add = (...lists) => lists[0].map((_, index) => round(lists.reduce((total, list) => total + list[index], 0)));
  const rowsOf = (list) => list.map(({ account, values }) => row([{ value: account.Name, id: account.Id }, ...values.map(amount)]));
  const profit = (columns) => {
    const part = (type) => lines([type], columns, (account, { from, to }) => moved(account, from, to));
    const parts = { income: part('Income'), cogs: part('Cost of Goods Sold'), expenses: part('Expense'), otherIncome: part('Other Income'), otherExpenses: part('Other Expense') };
    const totals = Object.fromEntries(Object.entries(parts).map(([key, list]) => [key, sum(list, columns)]));
    return { parts, totals, net: columns.map((_, index) => round(totals.income[index] - totals.cogs[index] - totals.expenses[index] + totals.otherIncome[index] - totals.otherExpenses[index])) };
  };
  const people = (query, kinds, valueOf) => {
    const sums = new Map();
    for (const { entry, date, parts } of book) {
      const person = personOf(entry);
      if (!person || !kinds.includes(entry.kind) || date < query.start_date || date > query.end_date) continue;
      const known = sums.get(person.value) || { name: person.name, value: 0 };
      known.value += parts.reduce((own, [id, value]) => own + valueOf(byId.get(id), value), 0);
      sums.set(person.value, known);
    }
    const list = [...sums].filter(([, { value }]) => round(value)).sort((a, b) => a[1].name.localeCompare(b[1].name));
    return [...list.map(([id, { name, value }]) => row([{ value: name, id }, amount(value)])), section('GrandTotal', null, null, ['TOTAL', amount(list.reduce((all, [, { value }]) => all + value, 0))])];
  };

  const REPORTS = {
    ProfitAndLoss(query) {
      const columns = ranges(query);
      const { parts, totals, net } = profit(columns);
      const gross = totals.income.map((value, index) => round(value - totals.cogs[index]));
      const part = (group, title, key, label) => section(group, title, rowsOf(parts[key]), [label, ...totals[key].map(amount)]);
      return report('ProfitAndLoss', query, titled(columns), [
        part('Income', 'Income', 'income', 'Total Income'), part('COGS', 'Cost of Goods Sold', 'cogs', 'Total Cost of Goods Sold'), section('GrossProfit', null, null, ['Gross Profit', ...gross.map(amount)]),
        part('Expenses', 'Expenses', 'expenses', 'Total Expenses'),
        ...(parts.otherIncome.length ? [part('OtherIncome', 'Other Income', 'otherIncome', 'Total Other Income')] : []), ...(parts.otherExpenses.length ? [part('OtherExpenses', 'Other Expenses', 'otherExpenses', 'Total Other Expenses')] : []),
        section('NetIncome', null, null, ['Net Income', ...net.map(amount)]),
      ]);
    },
    BalanceSheet(query) {
      // What stands on an account at the end of a month, or at the end of the period
      const columns = ranges(query, false).map((column) => ({ ...column, from: START }));
      const part = (types) => lines(types, columns, (account, { from, to }) => moved(account, from, to));
      const group = (title, types) => { const list = part(types); return { list, row: section(title, title, rowsOf(list), [`Total ${title}`, ...sum(list, columns).map(amount)]) }; };
      const assets = [group('Bank Accounts', ['Bank']), group('Accounts Receivable', ['Accounts Receivable']), group('Other Current Assets', ['Other Current Asset']), group('Fixed Assets', ['Fixed Asset'])];
      const debts = [group('Accounts Payable', ['Accounts Payable']), group('Credit Cards', ['Credit Card']), group('Other Liabilities', ['Other Current Liability', 'Long Term Liability'])];
      const equity = group('Equity', ['Equity']);
      const net = profit(columns).net;
      const total = (groups) => add(...groups.map(({ list }) => sum(list, columns)));
      const shown = (groups) => groups.filter(({ list }) => list.length).map((entry) => entry.row);
      const own = section('Equity', 'Equity', [...rowsOf(equity.list), row(['Net Income', ...net.map(amount)])], ['Total Equity', ...add(total([equity]), net).map(amount)]);
      const monthly = query.summarize_column_by === 'Month';
      return report('BalanceSheet', query, titled(columns.map((column) => ({ ...column, title: monthly ? column.title : 'Total', from: `${column.to.slice(0, 7)}-01` }))), [
        section('TotalAssets', 'ASSETS', shown(assets), ['TOTAL ASSETS', ...total(assets).map(amount)]),
        section('TotalLiabilitiesAndEquity', 'LIABILITIES AND EQUITY', [section('Liabilities', 'Liabilities', shown(debts), ['Total Liabilities', ...total(debts).map(amount)]), own],
          ['TOTAL LIABILITIES AND EQUITY', ...add(total(debts), total([equity]), net).map(amount)]),
      ]);
    },
    CashFlow(query) {
      const columns = [{ from: query.start_date, to: query.end_date }];
      const net = profit(columns).net[0];
      // What an asset grew by cost money, what a debt grew by brought money
      const part = (types) => lines(types, columns, (account, { from, to }) => moved(account, from, to) * (isDebit(account) ? -1 : 1));
      const block = (title, label, list, first = 0) => section(title, title, [...(first ? [row(['Net Income', amount(first)])] : []), ...rowsOf(list)], [label, amount(sum(list, columns)[0] + first)]);
      const operating = part(['Accounts Receivable', 'Other Current Asset', 'Accounts Payable', 'Credit Card', 'Other Current Liability']);
      const investing = part(['Fixed Asset']);
      const financing = part(['Long Term Liability', 'Equity']);
      const change = net + [operating, investing, financing].reduce((all, list) => all + sum(list, columns)[0], 0);
      const before = ofType('Bank').reduce((all, account) => all + moved(account, START, dayBefore(query.start_date)), 0);
      return report('CashFlow', query, plain('', 'Total'), [
        block('OPERATING ACTIVITIES', 'Net cash provided by operating activities', operating, net), ...(investing.length ? [block('INVESTING ACTIVITIES', 'Net cash provided by investing activities', investing)] : []),
        ...(financing.length ? [block('FINANCING ACTIVITIES', 'Net cash provided by financing activities', financing)] : []),
        section('CashIncrease', null, null, ['Net cash increase for period', amount(change)]), section('BeginningCash', null, null, ['Cash at beginning of period', amount(before)]), section('EndingCash', null, null, ['Cash at end of period', amount(before + change)]),
      ]);
    },
    TrialBalance(query) {
      const year = `${query.end_date.slice(0, 4)}-01-01`;
      const list = ledger.accounts.map((account) => ({ account, value: moved(account, isYearly(account.AccountType) ? year : START, query.end_date) })).filter(({ value }) => value);
      const sides = list.map(({ account, value }) => ({ account, side: isDebit(account) === value > 0 ? [Math.abs(value), 0] : [0, Math.abs(value)] }));
      const total = (index) => amount(sides.reduce((all, { side }) => all + side[index], 0));
      return report('TrialBalance', query, plain('', 'Debit', 'Credit'), [...sides.map(({ account, side }) => row([{ value: account.Name, id: account.Id }, ...side.map(amount)])), section('GrandTotal', null, null, ['TOTAL', total(0), total(1)])]);
    },
    GeneralLedger(query) {
      const keys = query.columns.split(',');
      const rows = (query.account ? query.account.split(',').map((id) => byId.get(id)).filter(Boolean) : ledger.accounts).map((account) => {
        const sign = isDebit(account) ? 1 : -1;
        let balance = isYearly(account.AccountType) ? 0 : moved(account, START, dayBefore(query.start_date));
        const data = isYearly(account.AccountType) ? [] : [row(keys.map((key, index) => (index ? (key === 'rbal_nat_amount' ? amount(balance) : '') : 'Beginning Balance')))];
        for (const { entry, date, parts } of book) {
          if (date < query.start_date || date > query.end_date) continue;
          parts.forEach(([id, value, memo], index) => {
            if (id !== account.Id || !round(value)) return;
            // The other side of the entry: for the first posting all others, for the others the first one
            const others = [...new Set(parts.filter((_, other) => other !== index && (index === 0 || other === 0)).map(([other]) => other))];
            const split = others.length === 1 ? { value: byId.get(others[0])?.FullyQualifiedName || '', id: others[0] } : { value: '-Split-' };
            balance = round(balance + value * sign);
            const cells = {
              tx_date: date, txn_type: { value: labelOf(entry), id: entry.Id }, doc_num: entry.DocNumber, name: nameOf(entry), memo: memo || entry.PrivateNote, split_acc: split, is_cleared: entry.cleared || '',
              debt_amt: amount(Math.max(value, 0)), credit_amt: amount(Math.max(-value, 0)), subt_nat_amount: amount(value * sign), rbal_nat_amount: amount(balance),
            };
            data.push(row(keys.map((key) => cells[key])));
          });
        }
        return { type: 'Section', Header: { ColData: [{ value: account.Name, id: account.Id }] }, Rows: { Row: data }, Summary: row([`Total for ${account.Name}`]) };
      });
      return report('GeneralLedger', query, keys.map((key) => ({ ColTitle: key, ColType: 'String', MetaData: [{ Name: 'ColKey', Value: key }] })), rows);
    },
    CustomerSales: (query) => report('CustomerSales', query, plain('', 'Total'), people(query, ['Invoice'], (account, value) => (account.AccountType === 'Income' ? -value : 0))),
    VendorExpenses: (query) => report('VendorExpenses', query, plain('', 'Total'), people(query, ['Purchase', 'Bill'], (account, value) => (['Expense', 'Cost of Goods Sold', 'Other Expense'].includes(account.AccountType) ? value : 0))),
    AgedReceivables: (query) => aged('AgedReceivables', query, 'Invoice'),
    AgedPayables: (query) => aged('AgedPayables', query, 'Bill'),
  };
  /** What was open of an invoice or bill on a day: what is open now, and what was paid after that day. */
  const openOn = (entry, day) => round(ledger.entries.filter((other) => ['Payment', 'BillPayment'].includes(other.kind) && other.TxnDate > day).flatMap((other) => other.Line || [])
    .reduce((sum, line) => sum + (invoiceOf(line) === entry ? Number(line.Amount) : 0), Number(entry.Balance) || 0));
  function aged(name, query, kind) {
    const sums = new Map();
    for (const entry of ledger.entries) {
      const open = entry.kind === kind && entry.TxnDate <= query.report_date ? openOn(entry, query.report_date) : 0;
      if (!open) continue;
      const late = Math.floor((Date.parse(query.report_date) - Date.parse(entry.DueDate)) / 86_400_000);
      const values = sums.get(nameOf(entry)) || [0, 0, 0, 0, 0];
      values[late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4] += open;
      sums.set(nameOf(entry), values);
    }
    const all = (values) => [...values, values.reduce((total, value) => total + value, 0)].map(amount);
    const total = [...sums.values()].reduce((now, values) => now.map((value, index) => value + values[index]), [0, 0, 0, 0, 0]);
    return report(name, query, plain('', 'Current', '1 - 30', '31 - 60', '61 - 90', '91 and over', 'Total'), [...[...sums].sort().map(([person, values]) => row([person, ...all(values)])), section('GrandTotal', null, null, ['TOTAL', ...all(total)])]);
  }

  // ---------- Lists ----------
  // The codes of an invented company with VAT, and the one for services from abroad
  const highest = Math.max(0, ...ledger.taxes.map((tax) => tax.rate));
  const taxes = highest ? [...ledger.taxes, { Id: '90', Name: `${highest.toFixed(1)}% reverse charge`, rate: highest, reverse: true }] : ledger.taxes;
  const rateRef = (tax) => ({ TaxRateDetail: [{ TaxRateRef: { value: tax.Id } }, ...(tax.reverse ? [{ TaxRateRef: { value: `-${tax.Id}` } }] : [])] });
  const LISTS = {
    Account: () => ledger.accounts.map((account) => ({ ...account, ...(account.Id === ledger.taxAccount && { AccountSubType: 'GlobalTaxPayable' }), CurrentBalance: moved(account, START, END) * (['Credit Card', 'Accounts Payable'].includes(account.AccountType) ? -1 : 1) })),
    Vendor: () => ledger.vendors, Customer: () => ledger.customers, Item: () => ledger.items, Attachable: () => ledger.files,
    TaxCode: () => taxes.map((tax) => ({ Id: tax.Id, Name: tax.Name, PurchaseTaxRateList: rateRef(tax), SalesTaxRateList: rateRef(tax) })),
    TaxRate: () => taxes.flatMap((tax) => [{ Id: tax.Id, Name: tax.Name, RateValue: tax.rate }, ...(tax.reverse ? [{ Id: `-${tax.Id}`, Name: tax.Name, RateValue: -tax.rate }] : [])]),
  };
  function search(text) {
    const kind = /from (\w+)/i.exec(text)[1];
    let found = LISTS[kind]?.() || ledger.entries.filter((entry) => entry.kind === kind).sort((a, b) => String(a.DueDate || a.TxnDate).localeCompare(String(b.DueDate || b.TxnDate)));
    if (/Balance > '0'/.test(text)) found = found.filter((entry) => Number(entry.Balance) > 0);
    const [, from, to] = /TxnDate >= '([^']+)' and TxnDate <= '([^']+)'/.exec(text) || [];
    if (from) found = found.filter((entry) => entry.TxnDate >= from && entry.TxnDate <= to);
    const since = /CreateTime >= '([^']+)'/.exec(text)?.[1];
    if (since) found = found.filter((entry) => entry.MetaData.CreateTime >= since).sort((a, b) => b.MetaData.CreateTime.localeCompare(a.MetaData.CreateTime));
    const [, type, value] = /EntityRef\.Type = '(\w+)' and AttachableRef\.EntityRef\.value = '(\w+)'/i.exec(text) || [];
    if (type) found = found.filter((entry) => entry.AttachableRef.some(({ EntityRef: ref }) => ref.type === type && ref.value === value));
    return { QueryResponse: found.length ? { [kind]: found } : {} };
  }

  // ---------- Changes ----------
  const nextId = () => String(Math.max(1000, ...ledger.entries.map((entry) => Number(entry.Id)), ...ledger.files.map((file) => Number(file.Id)), ...ledger.accounts.map((account) => Number(account.Id) || 0), ...ledger.vendors.concat(ledger.customers).map((person) => Number(person.Id))) + 1);
  const invoiceOf = (line) => line.LinkedTxn?.map(({ TxnId, TxnType }) => ledger.entries.find((entry) => entry.Id === TxnId && entry.kind === TxnType))[0];

  /** A new entry with everything that QuickBooks adds to it: names, the tax, the total and what is open. */
  function complete(kind, object) {
    const name = (ref, list) => ref && { ...ref, name: list.find((entry) => entry.Id === ref.value)?.DisplayName };
    const Line = (object.Line || []).map((line, index) => {
      const detail = line[line.DetailType];
      const item = detail?.ItemRef && ledger.items.find((entry) => entry.Id === detail.ItemRef.value);
      return { Id: String(index + 1), ...line, ...(item && { [line.DetailType]: { ...detail, ItemRef: { value: item.Id, name: item.Name }, ItemAccountRef: item.IncomeAccountRef } }) };
    });
    const byCode = {};
    for (const line of Line) { const code = line[line.DetailType]?.TaxCodeRef?.value; if (code) byCode[code] = (byCode[code] || 0) + Number(line.Amount); }
    const tax = Object.entries(byCode).reduce((all, [code, net]) => all + round(net * (ledger.taxes.find((entry) => entry.Id === code)?.rate || 0) / 100), 0);
    const net = Line.reduce((all, line) => all + (line[line.DetailType]?.PostingType === 'Credit' ? 0 : Number(line.Amount)), 0);
    const total = kind === 'Transfer' ? null : round(object.TotalAmt ?? net + tax);
    return {
      ...object, ...(object.Line && { Line }), ...(tax && { TxnTaxDetail: { TotalTax: round(tax) } }), ...(total !== null && { TotalAmt: total }), ...(['Bill', 'Invoice'].includes(kind) && { Balance: total }),
      ...(object.VendorRef && { VendorRef: name(object.VendorRef, ledger.vendors) }), ...(object.CustomerRef && { CustomerRef: name(object.CustomerRef, ledger.customers) }), ...(object.EntityRef && { EntityRef: name(object.EntityRef, ledger.vendors) }),
    };
  }
  /** A payment without an account waits among those to be deposited; a deposit can consist of such payments. */
  function deposited(kind, object) {
    if (kind === 'Payment' && !object.DepositToAccountRef) {
      let waiting = ledger.accounts.find((account) => account.Name === 'Undeposited Funds');
      if (!waiting) ledger.accounts.push(waiting = { Id: nextId(), Name: 'Undeposited Funds', FullyQualifiedName: 'Undeposited Funds', AccountType: 'Other Current Asset', Active: true, SyncToken: '0' });
      return { ...object, DepositToAccountRef: { value: waiting.Id } };
    }
    if (kind !== 'Deposit') return object;
    return { ...object, Line: object.Line.map((line) => (line.LinkedTxn?.length ? { Id: '1', ...line, DetailType: 'DepositLineDetail', DepositLineDetail: { AccountRef: ledger.entries.find((entry) => entry.Id === line.LinkedTxn[0].TxnId).DepositToAccountRef } } : line)) };
  }
  /** A payment lowers what is open; deleting it brings that back. */
  const settle = (entry, sign) => { if (['Payment', 'BillPayment'].includes(entry.kind)) for (const line of entry.Line || []) { const open = invoiceOf(line); if (open) open.Balance = round(open.Balance + sign * Number(line.Amount)); } };

  const listOf = (entity) => ({ Account: ledger.accounts, Vendor: ledger.vendors, Customer: ledger.customers, Attachable: ledger.files })[entity] || ledger.entries;
  return {
    async read(path, query = {}) {
      const [first, second] = path.split('/');
      if (first === 'companyinfo') return { CompanyInfo: ledger.company };
      if (first === 'preferences') return { Preferences: ledger.preferences };
      if (first === 'cdc') return { CDCResponse: [] };
      if (first === 'query') return search(query.query);
      if (first === 'reports') return REPORTS[second](query);
      const [entity, list] = { attachable: ['Attachable', ledger.files], vendor: ['Vendor', ledger.vendors], customer: ['Customer', ledger.customers] }[first] || [];
      if (entity) { const found = list.find((item) => item.Id === second); return found ? { [entity]: found } : {}; }
      const entry = ledger.entries.find((item) => item.Id === second && item.kind.toLowerCase() === first);
      return entry ? { [entry.kind]: entry } : {};
    },
    async write(entity, given, { request, operation } = {}) {
      const object = operation ? given : deposited(entity, given);
      const list = listOf(entity);
      const isEntry = list === ledger.entries;
      const done = request && ledger.requests?.[request];
      if (done) return { [entity]: list.find((item) => item.Id === done) };
      let at = list.findIndex((item) => item.Id === object.Id && (!isEntry || item.kind === entity));
      if (object.Id && at < 0) throw new IntuitError('missing', `${entity} ${object.Id}`);
      if (object.Id && list[at].SyncToken !== object.SyncToken) throw new IntuitError('stale', `${entity} ${object.Id}`);
      if (operation === 'delete') {
        const [gone] = list.splice(at, 1);
        settle(gone, 1);
        await store.save(ledger);
        return { [entity]: { Id: gone.Id, status: 'Deleted' } };
      }
      // Without the tax in it, QuickBooks works it out anew
      const isAnew = isEntry && object.GlobalTaxCalculation && !object.TxnTaxDetail;
      if (object.Id) list[at] = { ...(isEntry ? (isAnew ? complete(entity, { ...object, TotalAmt: undefined }) : object.GlobalTaxCalculation && object.TxnTaxDetail?.TotalTax ? { ...object, TotalAmt: round(object.Line.reduce((sum, line) => sum + Number(line.Amount), 0) + object.TxnTaxDetail.TotalTax) } : object) : { ...list[at], ...object }), SyncToken: String(Number(object.SyncToken) + 1) };
      else {
        if (object.DisplayName && ledger.vendors.concat(ledger.customers).some((person) => person.DisplayName.toLowerCase() === object.DisplayName.toLowerCase())) throw new IntuitError('taken', object.DisplayName);
        const made = { ...(isEntry ? { kind: entity, cleared: '', ...complete(entity, object) } : { Active: true, ...(entity === 'Account' && { FullyQualifiedName: object.Name }), ...object }), Id: nextId(), SyncToken: '0' };
        at = list.push(made) - 1;
        settle(made, -1);
        if (request) ledger.requests = { ...ledger.requests, [request]: made.Id };
      }
      await store.save(ledger);
      return { [entity]: list[at] };
    },
    async upload({ name, type, bytes }) {
      const file = { Id: nextId(), SyncToken: '0', FileName: name, ContentType: type, Size: bytes.byteLength, AttachableRef: [], MetaData: { CreateTime: new Date().toISOString() } };
      await store.keep(file.Id, type, bytes);
      ledger.files.push(file);
      await store.save(ledger);
      return file;
    },
    async open(id) {
      const file = await store.load(id);
      if (!file) throw new IntuitError('missing', `file ${id}`);
      return file;
    },
  };
}
