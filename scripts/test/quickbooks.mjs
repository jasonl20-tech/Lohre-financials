// The QuickBooks connection from approval to figures, with a stand-in for Intuit: the answers below follow
// the structure Intuit documents. Run with: npm run check. Uses the database, creates one client and removes it.
import * as accounting from '../../functions/_app/accounting.js';
import * as documents from '../../functions/_app/documents.js';
import * as posting from '../../functions/_app/posting.js';
import { endOf, monthOf, shiftMonth, today } from '../../functions/_app/books.js';
import { hostsOf } from '../../functions/_app/hosts.js';
import { readNotice } from '../../functions/_app/intuit.js';
import { addAccount, assign, linesIn, netOf, record } from '../../functions/_app/entries.js';
import { linesOf, numberIn, readTable } from '../../src/admin/accounting/csv.js';
import { monthsOf, readJournal, readTax, reportRanges } from '../../functions/_app/ledger.js';
import { sampleBooks } from '../../functions/_app/sample.js';
import * as quickbooks from '../../functions/_app/quickbooks.js';
import { databaseUrl } from '../db/connect.mjs';
import { createDb } from '../../functions/_app/db.js';

const db = createDb(databaseUrl());
const env = { DATABASE_URL: databaseUrl(), APP_SECRET: 'only for this test', QBO_CLIENT_ID: 'test-id', QBO_CLIENT_SECRET: 'test-secret', QBO_WEBHOOK_TOKEN: 'quickbooks-test-verifier-token' };
const realm = `99${Date.now()}`;
const user = { id: crypto.randomUUID() };
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'ok     ' : 'FAILED '} ${name}${ok ? '' : `  ${JSON.stringify(detail)}`}`); };

// ---------- The stand-in for Intuit ----------
const intuit = { revoked: [], refreshed: 0, ended: false, asked: [], changed: false, name: 'Stand-in Ltd' };
const account = (Name, AccountType, CurrentBalance, currency = 'GBP') => ({ Id: Name.length, Name, AccountType, CurrentBalance, CurrencyRef: { value: currency } });
function report(query) {
  const months = [];
  for (let at = new Date(query.get('start_date')); at <= new Date(query.get('end_date')); at.setUTCMonth(at.getUTCMonth() + 1)) months.push(at.toISOString().slice(0, 10));
  const row = (group, value) => ({ type: 'Section', group, Summary: { ColData: [{ value: group }, ...months.map(() => ({ value })), { value: 'total' }] } });
  return {
    Header: { ReportName: 'ProfitAndLoss', Option: [{ Name: 'NoReportData', Value: 'false' }] },
    Columns: { Column: [{ ColTitle: '', ColType: 'Account' }, ...months.map((month) => ({ ColTitle: month, ColType: 'Money', MetaData: [{ Name: 'StartDate', Value: month }] })), { ColTitle: 'Total', ColType: 'Money' }] },
    Rows: { Row: [row('Income', '1000.50'), row('COGS', '200.00'), row('GrossProfit', '800.50'), row('Expenses', '300.25'), row('OtherIncome', '10.00'), row('OtherExpenses', ''), row('NetIncome', '510.25')] },
  };
}
const ledger = {
  Columns: { Column: ['tx_date', 'txn_type', 'doc_num', 'name', 'memo', 'subt_nat_amount'].map((key) => ({ ColTitle: key, MetaData: [{ Name: 'ColKey', Value: key }] })) },
  Rows: { Row: [{
    type: 'Section', Header: { ColData: [{ value: 'Uncategorised Expense', id: '21' }] }, Summary: { ColData: [{ value: 'Total' }] },
    Rows: { Row: [
      { type: 'Data', ColData: [{ value: 'Beginning Balance' }, { value: '' }, { value: '' }, { value: '' }, { value: '' }, { value: '' }] },
      { type: 'Data', ColData: [{ value: '2026-10-02' }, { value: 'Expense', id: '31' }, { value: '' }, { value: 'Office shop' }, { value: 'Card 1234' }, { value: '42.10' }] },
      { type: 'Data', ColData: [{ value: '2026-11-05' }, { value: 'Expense', id: '32' }, { value: '' }, { value: '' }, { value: 'Transfer' }, { value: '99.00' }] },
    ] },
  }] },
};
// The sheet of the bank account: what stood there before, a payment over a cost account with VAT, and money from a customer
const bankLedger = {
  Columns: { Column: ['tx_date', 'txn_type', 'doc_num', 'name', 'memo', 'split_acc', 'is_cleared', 'debt_amt', 'credit_amt', 'subt_nat_amount', 'rbal_nat_amount'].map((key) => ({ ColTitle: key, MetaData: [{ Name: 'ColKey', Value: key }] })) },
  Rows: { Row: [{
    type: 'Section', Header: { ColData: [{ value: 'Current account', id: '15' }] }, Summary: { ColData: [{ value: 'Total' }] },
    Rows: { Row: [
      { type: 'Data', ColData: ['Beginning Balance', '', '', '', '', '', '', '', '', '', '1000.00'].map((value) => ({ value })) },
      { type: 'Data', ColData: [{ value: `${shiftMonth(monthOf(today()), -1).slice(0, 8)}03` }, { value: 'Expense', id: '31' }, { value: '' }, { value: 'Office shop' }, { value: '' }, { value: '-Split-' }, { value: '' }, { value: '' }, { value: '42.10' }, { value: '-42.10' }, { value: '957.90' }] },
      { type: 'Data', ColData: [{ value: `${shiftMonth(monthOf(today()), -1).slice(0, 8)}09` }, { value: 'Payment', id: '40' }, { value: '' }, { value: 'Good Customer' }, { value: '' }, { value: 'Debtors', id: '7' }, { value: '' }, { value: '500.00' }, { value: '' }, { value: '500.00' }, { value: '1457.90' }] },
    ] },
  }] },
};
// A payment that is split: one line without a category, one with
const lastMonth = shiftMonth(monthOf(today()), -1);
const line = (Id, Amount, account) => ({ Id, Amount, DetailType: 'AccountBasedExpenseLineDetail', AccountBasedExpenseLineDetail: { AccountRef: { value: account }, TaxCodeRef: { value: 'NON' } } });
intuit.purchase = { Id: '31', SyncToken: '4', TxnDate: today(), PaymentType: 'Cash', AccountRef: { value: '15' }, PrivateNote: 'Card 1234', TotalAmt: 42.1, Line: [line('1', 30, '21'), line('2', 12.1, '6')] };
const real = globalThis.fetch;
globalThis.fetch = async (address, options = {}) => {
  const url = new URL(address);
  if (!url.hostname.endsWith('intuit.com')) return real(address, options);
  const answer = (data, status = 200) => new Response(JSON.stringify(data), { status });
  if (url.pathname.endsWith('/revoke')) { intuit.revoked.push(JSON.parse(options.body).token); return answer({}); }
  if (url.pathname.endsWith('/bearer')) {
    const form = new URLSearchParams(String(options.body));
    if (intuit.ended) return answer({ error: 'invalid_grant' }, 400);
    if (form.get('grant_type') === 'refresh_token') intuit.refreshed += 1;
    return answer({ access_token: `access-${intuit.refreshed}`, refresh_token: `refresh-${intuit.refreshed}`, expires_in: 3600, x_refresh_token_expires_in: 8640000 });
  }
  intuit.asked.push(url.pathname);
  if (intuit.ended || options.headers.Authorization !== `Bearer access-${intuit.refreshed}`) return answer({}, 401);
  if (url.pathname.includes('/companyinfo/')) return answer({ CompanyInfo: { CompanyName: intuit.name, LegalName: 'Stand-in Limited', Country: 'GB', FiscalYearStartMonth: 'April', Email: { Address: 'books@example.test' }, CompanyAddr: { Line1: '1 Test Street', City: 'London', PostalCode: 'E1 1AA' } } });
  if (url.pathname.endsWith('/preferences')) return answer({ Preferences: { CurrencyPrefs: { HomeCurrency: { value: 'GBP' } }, ReportPrefs: { ReportBasis: 'Accrual' }, AccountingInfoPrefs: { BookCloseDate: endOf(shiftMonth(lastMonth, -1)) }, TaxPrefs: { UsingSalesTax: true } } });
  if (url.pathname.endsWith('/purchase/31')) return answer({ Purchase: intuit.purchase });
  if (url.pathname.endsWith('/upload')) {
    intuit.file = { Id: '88', SyncToken: '0', FileName: JSON.parse(await options.body.get('file_metadata_01').text()).FileName, content: await options.body.get('file_content_01').text() };
    return answer({ AttachableResponse: [{ Attachable: intuit.file }] });
  }
  if (url.pathname.endsWith('/attachable/88')) return answer({ Attachable: intuit.file });
  if (url.pathname.endsWith('/attachable')) { intuit.file = { ...intuit.file, ...JSON.parse(options.body), SyncToken: String(Number(intuit.file.SyncToken) + 1) }; return answer({ Attachable: intuit.file }); }
  if (url.pathname.endsWith('/vendor')) { intuit.vendor = JSON.parse(options.body); return answer({ Vendor: { Id: '900', DisplayName: intuit.vendor.DisplayName } }); }
  if (url.pathname.endsWith('/bill/50')) return answer({ Bill: intuit.bill });
  if (url.pathname.endsWith('/bill')) {
    const sent = JSON.parse(options.body);
    if (url.searchParams.get('operation') === 'delete') { intuit.bill = null; return answer({ Bill: { Id: sent.Id, status: 'Deleted' } }); }
    intuit.recorded = (intuit.recorded || 0) + 1;
    // QuickBooks works out the tax from the code and the amount without it
    intuit.bill = { ...sent, Id: '50', SyncToken: '0', TotalAmt: sent.Line.reduce((sum, entry) => sum + entry.Amount * (entry.AccountBasedExpenseLineDetail.TaxCodeRef.value === '20' ? 1.2 : 1), 0) };
    return answer({ Bill: intuit.bill });
  }
  if (url.pathname.endsWith('/purchase')) {
    const sent = JSON.parse(options.body);
    // Somebody else changes the payment right before our first attempt
    if (intuit.busyOnce) { intuit.busyOnce = false; intuit.purchase.SyncToken = '5'; }
    if (sent.SyncToken !== intuit.purchase.SyncToken) return answer({ Fault: { Error: [{ Message: 'Stale Object Error', code: '5010' }] } }, 400);
    intuit.purchase = { ...sent, SyncToken: String(Number(sent.SyncToken) + 1) };
    return answer({ Purchase: intuit.purchase });
  }
  if (url.pathname.endsWith('/reports/ProfitAndLoss')) return answer(report(url.searchParams));
  if (url.pathname.endsWith('/cdc')) return answer({ CDCResponse: [{ QueryResponse: intuit.changed ? [{}, { Invoice: [{ Id: '1' }], startPosition: 1 }] : [{}] }] });
  if (url.pathname.endsWith('/reports/GeneralLedger')) return answer(url.searchParams.get('account') === '15' ? bankLedger : ledger);
  const query = url.searchParams.get('query');
  if (/from Invoice/.test(query)) return answer({ QueryResponse: { Invoice: [{ Id: '7', DocNumber: '1001', CustomerRef: { name: 'Late Customer' }, DueDate: '2020-01-31', Balance: 1200 }, { Id: '8', CustomerRef: { name: 'Good Customer' }, DueDate: '2099-01-31', Balance: 50 }] } });
  if (/from Bill/.test(query)) return answer({ QueryResponse: {} });
  if (/from Purchase/.test(query)) return answer({ QueryResponse: { Purchase: [intuit.purchase] } });
  if (/from Attachable/.test(query)) return answer({ QueryResponse: intuit.file ? { Attachable: [intuit.file] } : {} });
  if (/from TaxCode/.test(query)) return answer({ QueryResponse: { TaxCode: [{ Id: '20', Name: '20.0% S', PurchaseTaxRateList: { TaxRateDetail: [{ TaxRateRef: { value: '3' } }] }, SalesTaxRateList: { TaxRateDetail: [] } }] } });
  if (/from TaxRate/.test(query)) return answer({ QueryResponse: { TaxRate: [{ Id: '3', RateValue: 20 }] } });
  return answer({ QueryResponse: { Account: [account('Current account', 'Bank', 5000), account('Euro account', 'Bank', 700, 'EUR'), account('Debtors', 'Accounts Receivable', 1200), account('Creditors', 'Accounts Payable', -450), account('Uncategorised Expense', 'Expense', 0), account('Office', 'Expense', 0)] } });
};

// ---------- The walk ----------
const origin = 'https://admin.lohregroup.com';
const context = (path, { body, params = {}, who = user } = {}) => {
  const url = new URL(path, origin);
  const request = new Request(url, body instanceof FormData ? { method: 'POST', body } : body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  return { request, url, env, db, params, user: who, hosts: hostsOf(url), waitUntil: () => {} };
};
const approve = async (body = {}) => {
  const address = new URL((await quickbooks.connect(context('/api/quickbooks/connect', { body }))).url);
  return { address, back: (who = user) => quickbooks.callback(context(`${quickbooks.CALLBACK}?code=abc&realmId=${realm}&state=${address.searchParams.get('state')}`, { who })).then((response) => response.headers.get('Location')) };
};

const halves = reportRanges('2026-12-13');
check('the last twelve months are asked in two halves', halves[0].months[0] === '2026-01-01' && halves[0].end === '2026-06-30' && halves[1].end === '2026-12-13', halves);
check('a report without figures counts as zero', monthsOf({ Header: { Option: [{ Name: 'NoReportData', Value: 'true' }] }, Columns: { Column: [{}, {}] } }, ['2026-01-01', '2026-02-01']).every((month) => month.income === 0));

const known = new TextEncoder().encode('[{"specversion":"1.0","id":"88cd52aa-33b6-4351-9aa4-47572edbd068","type":"qbo.account.created.v1","intuitentityid":"1234","intuitaccountid":"310687"}]');
check('a published example of a signed notice is accepted', (await readNotice('quickbooks-test-verifier-token', 'PTs9BSwjYqOgFhLMBnVFCOlBZ+EC6WWqVDBTUoSfxH8=', known))?.[0] === '310687');

let clientId;
const inquiryId = crypto.randomUUID();
try {
  await db.query(`INSERT INTO portal.users (id, role, email, name) VALUES ($1, 'staff', $2, 'Test Colleague')`, [user.id, `qbo-${realm}@example.test`]);
  await db.query(`INSERT INTO portal.inquiries (id, name, email) VALUES ($1, 'Test Person', $2)`, [inquiryId, `inquiry-${realm}@example.test`]);
  const first = await approve({ inquiry: inquiryId });
  check('the approval starts at Intuit', first.address.hostname === 'appcenter.intuit.com' && first.address.searchParams.get('redirect_uri') === `${origin}${quickbooks.CALLBACK}`, String(first.address));
  check('another person cannot finish it', (await first.back({ id: crypto.randomUUID() })).endsWith('/quickbooks?result=expired'));
  const location = await first.back();
  clientId = location.match(/clients\/([0-9a-f-]{36})\?result=connected$/)?.[1];
  check('the client is created from its QuickBooks company', Boolean(clientId), location);
  check('the inquiry belongs to the new client', (await db.one('SELECT client_id FROM portal.inquiries WHERE id = $1', [inquiryId])).client_id === clientId);
  check('an answer counts only once', (await first.back()).endsWith('result=expired'));
  const stored = await db.one('SELECT c.name, c.country, c.year_end, c.address, c.books_from, q.access_token, q.refresh_token FROM portal.clients c JOIN portal.qbo_connections q ON q.client_id = c.id WHERE c.id = $1', [clientId]);
  check('its details are taken over', stored.name === 'Stand-in Ltd' && stored.country === 'uk' && stored.year_end === 3 && stored.address.includes('London E1 1AA'), stored);
  check('our first month follows the closing date', stored.books_from === lastMonth, stored.books_from);
  check('tokens are stored encrypted', !/access-|refresh-/.test(stored.access_token + stored.refresh_token) && stored.access_token.startsWith('v1.'));

  const params = { id: clientId };
  await quickbooks.sync(context('/', { params, body: {} }));
  let seen = await quickbooks.ofClient(context('/', { params }));
  const month = seen.months[0];
  check('twelve months arrive', seen.months.length === 12 && Number(month.revenue) === 1010.5 && Number(month.expenses) === 500.25 && Number(month.net_income) === 510.25, month);
  check('balances arrive', seen.connection.balances?.bank === 5000 && seen.connection.balances.payables === 450 && seen.connection.balances.foreign, seen.connection);
  const { work } = seen.connection;
  check('open invoices and transactions without a category arrive', work.invoices.count === 2 && work.invoices.overdue === 1 && work.bills.count === 0 && work.unsorted.count === 2 && work.unsorted.items[0].amount === -99 && work.unsorted.months['2026-10-01'] === 1 && work.unsorted.items[0].account === 'Uncategorised Expense', work);

  const assign = (body) => accounting.categorySave(context('/', { params, body: { entity: 'Purchase', id: '31', ...body } })).catch((error) => error);
  const accountsOf = () => intuit.purchase.Line.map((entry) => entry.AccountBasedExpenseLineDetail.AccountRef.value).join();
  intuit.busyOnce = true;
  const moved = await assign({ from: '21', to: '6' });
  check('a category is changed in QuickBooks, also when somebody else was faster', moved.lines?.join() === '1' && accountsOf() === '6,6', moved);
  check('nothing else in the payment changes', intuit.purchase.PrivateNote === 'Card 1234' && intuit.purchase.Line[0].AccountBasedExpenseLineDetail.TaxCodeRef.value === 'NON' && intuit.purchase.Line[0].Amount === 30);
  check('it leaves the list at once', (await quickbooks.ofClient(context('/', { params }))).connection.work.unsorted.count === 1);
  check('taking it back moves only that line', (await assign({ from: '6', to: '21', lines: moved.lines })).lines?.join() === '1' && accountsOf() === '21,6');
  check('a bank account is not a category', (await assign({ from: '21', to: '15' })).status === 422);

  const sheet = await accounting.sheet(context(`/?account=15&month=${lastMonth}`, { params }));
  check('the sheet of an account starts with what stood there and adds up', sheet.opening === 1000 && sheet.closing === 1457.9 && sheet.items.map((item) => item.balance).join() === '957.9,1457.9' && sheet.items[0].credit === 42.1 && sheet.items[1].debit === 500, sheet);
  check('it names the accounts behind a split entry', sheet.items[0].categories?.join() === 'Uncategorised Expense,Office' && sheet.items[1].category === 'Debtors', sheet.items);

  const form = new FormData();
  form.set('kind', 'bill');
  form.set('file', new File(['the bill'], 'City Print 2210.pdf'));
  const sent = await documents.documentAdd(context('/', { params, body: form }));
  check('a document is stored in QuickBooks', sent.id === '88' && intuit.file.content === 'the bill' && intuit.file.FileName === 'City Print 2210.pdf', intuit.file);
  const bill = { request: crypto.randomUUID(), kind: 'bill', date: lastMonth, number: '2210', name: { new: 'City Print' }, lines: [{ account: '6', amount: '120.00', tax: '20', text: 'Flyers' }], document: '88' };
  const recorded = await posting.entryAdd(context('/', { params, body: bill })).catch((error) => error);
  check('a bill is recorded without its VAT and QuickBooks adds it', recorded.total === 120 && recorded.attached === true && intuit.bill?.Line[0].Amount === 100 && intuit.bill.GlobalTaxCalculation === 'TaxExcluded' && intuit.bill.VendorRef.value === '900', [recorded, intuit.bill]);
  check('the same bill is never recorded twice', (await posting.entryAdd(context('/', { params, body: bill }))).id === '50' && intuit.recorded === 1);
  const filed = async () => (await documents.documents(context('/', { params }))).documents[0]?.entries.map((entry) => `${entry.entity}/${entry.id}`).join();
  check('the document hangs on the bill', intuit.file.AttachableRef[0].EntityRef.type === 'Bill' && await filed() === 'Bill/50', intuit.file);
  await posting.entryUndo(context('/', { params, body: { entity: 'Bill', id: '50' } }));
  check('taking the bill back leaves the document to assign', intuit.bill === null && await filed() === '');

  await accounting.monthClose(context('/', { params, body: { month: lastMonth, revenue: '1010.50', expenses: '500.25' } }));
  intuit.purchase.TxnDate = lastMonth;
  check('a closed month stays as it is', (await assign({ from: '21', to: '6' })).status === 422 && accountsOf() === '21,6');
  await quickbooks.sync(context('/', { params, body: {} }));

  const readings = () => intuit.asked.filter((path) => path.includes('/companyinfo/')).length;
  const before = readings();
  await quickbooks.sync(context('/', { params, body: {} }));
  check('without a change nothing is read again', readings() === before);
  intuit.changed = true;
  intuit.name = 'Renamed Ltd';
  await quickbooks.sync(context('/', { params, body: {} }));
  check('a change in QuickBooks is read and changes our record', readings() === before + 1 && (await db.one('SELECT name FROM portal.clients WHERE id = $1', [clientId])).name === 'Renamed Ltd');
  intuit.changed = false;

  const notify = async (data, token = env.QBO_WEBHOOK_TOKEN) => {
    const body = new TextEncoder().encode(JSON.stringify(data));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signature = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, body))));
    const ctx = context(quickbooks.NOTICES);
    ctx.env = { ...env, QBO_CLIENT_ID: '' }; // without the keys a notice does not go on to read the real companies in this database
    ctx.request = new Request(ctx.url, { method: 'POST', headers: { 'intuit-signature': signature }, body });
    return quickbooks.notice(ctx).then(() => 200, (error) => error.status);
  };
  const marked = async () => (await db.one('SELECT changed_at FROM portal.qbo_connections WHERE client_id = $1', [clientId])).changed_at !== null;
  check('a notice with a wrong signature is refused', await notify([{ intuitaccountid: realm }], 'someone else') === 401 && !await marked());
  check('a notice marks the company as changed', await notify([{ intuitaccountid: realm, type: 'qbo.invoice.created.v1' }]) === 200 && await marked());
  await quickbooks.sync(context('/', { params, body: {} }));
  check('and it is read again', readings() === before + 2 && !await marked());
  check('the older format works as well', await notify({ eventNotifications: [{ realmId: realm }] }) === 200 && await marked());

  await db.query(`UPDATE portal.qbo_connections SET access_expires_at = now() WHERE client_id = $1`, [clientId]);
  await quickbooks.sync(context('/', { params, body: {} }));
  seen = await quickbooks.ofClient(context('/', { params }));
  check('an old access token is renewed', intuit.refreshed === 1 && seen.connection.sync_error === null, seen.connection);
  check('the same company is never connected twice', (await (await approve()).back()).endsWith(`/clients/${clientId}?result=existing`));

  intuit.ended = true;
  await quickbooks.sync(context('/', { params, body: {} }));
  seen = await quickbooks.ofClient(context('/', { params }));
  check('an ended approval asks for a new connection and keeps the figures', seen.connection.status === 'expired' && seen.connection.sync_error === 'reconnect' && seen.months.length === 12, seen.connection);
  await quickbooks.disconnect(context('/', { params }));
  check('disconnecting revokes at Intuit and removes the copy', intuit.revoked.length === 1 && (await quickbooks.ofClient(context('/', { params }))).connection === null);
} finally {
  const clients = [clientId].filter(Boolean);
  await db.batch([
    ['DELETE FROM portal.audit_log WHERE actor_id = $1', [user.id]],
    ['DELETE FROM portal.inquiries WHERE id = $1', [inquiryId]],
    ['DELETE FROM portal.clients WHERE id = ANY($1::uuid[])', [clients]],
    ['DELETE FROM portal.users WHERE id = $1', [user.id]],
  ]);
}
// ---------- Statements of banks ----------
{
  const us = linesOf(readTable('Some Bank\nAccount,1234\n\nDate,Description,Amount\n11/03/2026,"UBER, TRIP",-23.75\n11/28/2026,DEPOSIT,"1,200.00"\n', 'us')).lines;
  check('an American statement is read', us.length === 2 && us[0].date === '2026-11-03' && us[0].text === 'UBER, TRIP' && us[0].amount === -23.75 && us[1].amount === 1200, us);
  const uk = linesOf(readTable('Date;Type;Details;Paid out;Paid in;Balance\n03/11/2026;DD;RENT;2100.00;;10\n04/11/2026;BGC;CLIENT;;99.50;20\n', 'uk')).lines;
  check('a British one with two columns too', uk.length === 2 && uk[0].date === '2026-11-03' && uk[0].amount === -2100 && uk[1].amount === 99.5, uk);
  check('amounts are read in every spelling', numberIn('(1,234.50)') === -1234.5 && numberIn('1.234,50-') === -1234.5 && numberIn('AED 12.00') === 12 && numberIn('') === null);
}

// ---------- Credit notes, new accounts and the tax, in invented books ----------
{
  const ref = (value) => ({ value });
  const own = [['1', 'Bank', 'Bank'], ['2', 'Debtors', 'Accounts Receivable'], ['3', 'Creditors', 'Accounts Payable'], ['4', 'Sales', 'Income'], ['5', 'Costs', 'Expense'], ['6', 'VAT', 'Other Current Liability'], ['7', 'Equipment', 'Fixed Asset']];
  const invented = {
    company: {}, preferences: { CurrencyPrefs: { HomeCurrency: ref('GBP') } }, taxAccount: '6', entries: [], files: [], vendors: [{ Id: '50', DisplayName: 'Supplier' }], customers: [{ Id: '60', DisplayName: 'Customer' }],
    items: [{ Id: '1', Name: 'Work', IncomeAccountRef: ref('4') }], taxes: [{ Id: '1', Name: '20%', rate: 20 }, { Id: '2', Name: 'None', rate: 0 }], accounts: own.map(([Id, Name, AccountType]) => ({ Id, Name, FullyQualifiedName: Name, AccountType, Active: true })),
  };
  const open = () => sampleBooks(invented, { save: async () => {} });
  const chart = () => invented.accounts.map((entry) => ({ id: entry.Id, name: entry.Name, type: entry.AccountType }));
  const add = (kind, name, lines, more) => record(open(), kind, { date: '2026-11-10', name: { id: name }, lines, ...more }, crypto.randomUUID());
  await add('invoice', '60', [{ item: '1', amount: 1000, tax: '1' }]);
  const note = await add('credit', '60', [{ item: '1', amount: 100, tax: '1' }]);
  await add('bill', '50', [{ account: '5', amount: 500, tax: '1' }, { account: '5', amount: 50, tax: '2' }]);
  await add('refund', '50', [{ account: '5', amount: 50, tax: '1' }]);
  await record(open(), 'journal', { date: '2026-11-30', lines: [{ account: '5', amount: 80, side: 'debit' }, { account: '7', amount: 80, side: 'credit' }] }, crypto.randomUUID());
  const tax = await readTax(open().read, chart(), '2026-11-01', '2026-11-30', true);
  check('a credit note is recorded with its tax', note.entity === 'CreditMemo' && note.total === 120, note);
  check('credit notes lower the tax on sales and on purchases', tax.sales.tax === 180 && tax.sales.net === 900 && tax.purchases.tax === 90 && tax.purchases.net === 500, tax);
  const journal = await readJournal(open().read, chart(), '2026-11-01', '2026-11-30', false);
  check('the journal has every transaction once, also those without bank or customer', journal.length === 5 && journal.some((item) => item.entity === 'JournalEntry') && journal.find((item) => item.entity === 'Invoice').account === 'Debtors', journal);
  // A payment without a category is put on two accounts, and the tax comes out of it
  const paid = await add('expense', null, [{ account: '5', amount: 10.03, tax: '2' }], { name: null, account: { id: '1', type: 'Bank' } });
  const found = async () => (await open().read(`purchase/${paid.id}`)).Purchase;
  const before = linesIn(await found(), () => 0);
  await assign(open(), { entity: 'Purchase', id: paid.id, vat: true }, () => [{ account: '7', tax: '1', amount: netOf(6.03, 20) }, { account: '5', tax: '2', amount: 4 }]);
  const split = await found();
  check('a bank line is posted to two accounts with its tax', split.Line.length === 2 && split.Line[0].AccountBasedExpenseLineDetail.AccountRef.value === '7' && Math.abs(split.TotalAmt - 10.03) <= 0.01 && split.TxnTaxDetail.TotalTax > 1, split);
  await assign(open(), { entity: 'Purchase', id: paid.id, vat: true }, () => before);
  check('and put back as it was', (await found()).Line.length === 1 && (await found()).TotalAmt === 10.03 && before[0].account === '5', await found());
  const made = await addAccount(open(), { name: 'Training', number: '6100', type: 'Expense' }, crypto.randomUUID());
  check('a new account is in the chart of accounts', made.name === 'Training' && made.number === '6100' && chart().some((entry) => entry.id === made.id), made);
}
console.log(failed ? `${failed} checks failed` : 'All QuickBooks checks passed');
process.exit(failed ? 1 : 0);
