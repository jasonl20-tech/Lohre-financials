// Three test clients with invented books, to try the admin area without a QuickBooks company:
//   npm run sample              creates them, or starts them over
//   npm run sample -- remove    removes them again
// Their books are a small ledger in the database that answers like QuickBooks (functions/_app/sample.js), so entries can
// be recorded and changed, documents assigned and months closed. They are marked as test clients everywhere.
import { STEPS, endOf, monthOf, shiftMonth, today } from '../../functions/_app/books.js';
import { readBalance } from '../../functions/_app/ledger.js';
import { sync } from '../../functions/_app/quickbooks.js';
import { sampleBooks } from '../../functions/_app/sample.js';
import { connect } from './connect.mjs';

const db = connect();
const old = (await db.query(`SELECT client_id FROM portal.qbo_connections WHERE environment = 'sample'`)).map((row) => row.client_id);
await db.batch([
  ['DELETE FROM portal.audit_log WHERE client_id = ANY($1::uuid[])', [old]],
  ['DELETE FROM portal.clients WHERE id = ANY($1::uuid[])', [old]],
  [`DELETE FROM portal.firm_invoices WHERE customer_id LIKE 'sample-%'`],
]);
if (process.argv[2] === 'remove') {
  console.log(old.length ? `${old.length} test clients removed` : 'there are no test clients');
  process.exit(0);
}

const now = today();
const thisMonth = monthOf(now);
const DAY = 86_400_000;
const addDays = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
const round = (value) => Math.round(value * 100) / 100;
const ago = (days) => new Date(Date.now() - days * DAY).toISOString();
const nameOf = (month) => new Date(`${month}T00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Random numbers that are the same every time. */
function randomFrom(seed) {
  let state = seed;
  return () => { state = (state * 1664525 + 1013904223) % 4294967296; return state / 4294967296; };
}

// ---------- The books ----------
// [number in QuickBooks, name, type, account number]
const ACCOUNTS = [
  ['1', 'Business checking', 'Bank', 1010], ['2', 'Savings', 'Bank', 1020], ['3', 'Company card', 'Credit Card', 2100], ['4', 'Accounts receivable', 'Accounts Receivable', 1200], ['5', 'Accounts payable', 'Accounts Payable', 2000],
  ['10', 'Services', 'Income', 4000], ['11', 'Project work', 'Income', 4100], ['12', 'Uncategorized Income', 'Income', 4900], ['20', 'Subcontractors', 'Cost of Goods Sold', 5000],
  ['30', 'Office supplies', 'Expense', 6000], ['31', 'Software', 'Expense', 6100], ['32', 'Rent', 'Expense', 6200], ['33', 'Travel', 'Expense', 6300], ['34', 'Meals', 'Expense', 6310], ['35', 'Phone and internet', 'Expense', 6400],
  ['36', 'Insurance', 'Expense', 6500], ['37', 'Bank charges', 'Expense', 6600], ['38', 'Advertising', 'Expense', 6700], ['39', 'Wages', 'Expense', 6800], ['40', 'Accounting fees', 'Expense', 6900],
  ['41', 'Uncategorized Expense', 'Expense', 6990], ['42', 'Ask My Accountant', 'Other Expense', 8900], ['50', 'Computer equipment', 'Fixed Asset', 1500], ['60', 'Bank loan', 'Long Term Liability', 2500], ['70', 'Owner’s equity', 'Equity', 3000],
];
const VAT = '61';
// Purchases that come with VAT; rent, insurance, wages and bank charges do not
const TAXED = ['20', '30', '31', '33', '34', '35', '38', '40'];

/** vat: { standard: the usual rate, office: the tax office, codes: [[name, rate], …], the usual rate first }, or nothing where there is none. */
function booksFor({ seed, size, currency, company, reconciledUntil, closingDate, parked, accounts = {}, numbered = false, vat }) {
  const random = randomFrom(seed);
  const between = (from, to) => round((from + random() * (to - from)) * size);
  const chart = [...ACCOUNTS, ...(vat ? [[VAT, 'VAT control', 'Other Current Liability', 2200]] : [])];
  const names = Object.fromEntries(chart.map(([id, name]) => [id, accounts[id] || name]));
  const ref = (id) => ({ value: id, name: names[id] });
  const entries = [];
  let number = 100;
  const add = (kind, date, fields) => {
    if (date > now) return null;
    number += 1;
    const entry = { kind, Id: String(number), SyncToken: '0', TxnDate: date, CurrencyRef: { value: currency }, ...fields };
    entries.push(entry);
    return entry;
  };
  /** What a payment says about the invoice or bill it pays. */
  const paying = ({ kind, Id, TotalAmt }) => [{ Amount: TotalAmt, LinkedTxn: [{ TxnId: Id, TxnType: kind }] }];
  const vendors = [];
  const vendor = (name) => {
    if (!vendors.some((entry) => entry.DisplayName === name)) vendors.push({ Id: String(500 + vendors.length), DisplayName: name, Active: true });
    return { value: vendors.find((entry) => entry.DisplayName === name).Id, name };
  };
  const cleared = (date) => (date <= reconciledUntil ? 'R' : '');
  /** One line on an account. gross contains the VAT when there is any. */
  const costs = (gross, account, memo, type = 'AccountBasedExpenseLineDetail') => {
    const net = vat && TAXED.includes(account) ? round(gross / (1 + vat.standard / 100)) : gross;
    return {
      TotalAmt: gross, ...(net !== gross && { TxnTaxDetail: { TotalTax: round(gross - net) } }),
      Line: [{ Id: '1', Amount: net, Description: memo, DetailType: type, [type]: { AccountRef: ref(account), ...(vat && type !== 'DepositLineDetail' && { TaxCodeRef: { value: net !== gross ? '1' : '2' } }) } }],
    };
  };
  const spend = (date, name, gross, account, { from = '3', memo = 'Card purchase', check } = {}) => add('Purchase', date, {
    PaymentType: check ? 'Check' : from === '3' ? 'CreditCard' : 'Cash', DocNumber: check, AccountRef: ref(from), ...(name && { EntityRef: { ...vendor(name), type: 'Vendor' } }), PrivateNote: memo, cleared: cleared(date), ...costs(gross, account, memo),
  });

  const first = shiftMonth(thisMonth, -11);
  add('JournalEntry', addDays(first, -1), { DocNumber: 'Opening', cleared: 'R', PrivateNote: 'Opening balances', Line: [['1', 21000], ['2', 12000], ['50', 6400], ['60', -8000], ['70', -31400]].map(([account, value], index) => ({
    Id: String(index + 1), Amount: Math.abs(value * size), DetailType: 'JournalEntryLineDetail', JournalEntryLineDetail: { PostingType: value < 0 ? 'Credit' : 'Debit', AccountRef: ref(account) } })) });
  const customers = [['Maple & Finch', 2400, '10'], ['Northside Dental', 1850, '10'], ['Harlow Interiors', 3200, '11'], ['Blue Door Cafe', 780, '10'], ['Orchard Events', 1640, '11'], ['Lumen Studio', 4100, '11']];
  let invoice = 1000;
  let cardDebt = 0;
  for (let month = first; month <= thisMonth; month = shiftMonth(month, 1)) {
    const on = (day) => addDays(month, day - 1);
    const card = (...fields) => { const made = spend(...fields); cardDebt += made?.TotalAmt || 0; };
    spend(on(1), 'Studio Rent Co.', round(2100 * size), '32', { from: '1', memo: 'Monthly rent' });
    if (cardDebt) add('Transfer', on(3), { Amount: round(cardDebt), FromAccountRef: ref('1'), ToAccountRef: ref('3'), PrivateNote: 'Card payment', cleared: cleared(on(3)) });
    cardDebt = 0;
    card(on(2), 'Adobe', round(59.99 * size), '31');
    card(on(5), 'Google Workspace', round(72 * size), '31');
    card(on(8), 'Amazon', between(20, 140), '30');
    card(on(11), 'Uber', between(12, 45), '33');
    card(on(12), 'Google Ads', between(380, 640), '38');
    card(on(14), 'Corner Bistro', between(28, 90), '34');
    card(on(19), 'Uber', between(12, 45), '33');
    card(on(23), 'Amazon', between(20, 140), '30');
    spend(on(9), 'Lohre & Co.', round(450 * size), '40', { from: '1', memo: 'Monthly accounting' });
    spend(on(15), 'Harbor Insurance', round(145 * size), '36', { from: '1', memo: 'Business insurance' });
    spend(on(16), 'Northline Telecom', round(89 * size), '35', { from: '1', memo: 'Phone and internet' });
    spend(on(21), 'Jamie Cole', between(900, 2300), '20', { from: '1', memo: 'Subcontractor' });
    spend(on(27), 'Payroll', round(6500 * size), '39', { from: '1', memo: 'Wages' });
    spend(on(28), null, round(18 * size), '37', { from: '1', memo: 'Monthly account fee' });
    const bill = add('Bill', on(6), { DocNumber: `PP-${number}`, VendorRef: vendor('Paper & Press'), DueDate: on(20), Balance: 0, ...costs(round(640 * size), '30', 'Print work') });
    if (bill && !add('BillPayment', on(20), { VendorRef: bill.VendorRef, TotalAmt: bill.TotalAmt, Line: paying(bill), CheckPayment: { BankAccountRef: ref('1') }, cleared: cleared(on(20)) })) bill.Balance = bill.TotalAmt;
    customers.filter((_, index) => index < 3 || random() > 0.35).forEach(([name, base, account], index) => {
      invoice += 1;
      const net = round(base * size * (0.9 + random() * 0.25));
      const tax = vat ? round(net * vat.standard / 100) : 0;
      const total = round(net + tax);
      const made = add('Invoice', on(4 + index * 4), {
        DocNumber: String(invoice), CustomerRef: { value: String(80 + customers.findIndex(([known]) => known === name)), name }, DueDate: addDays(on(4 + index * 4), 30), TotalAmt: total, Balance: 0, ...(tax && { TxnTaxDetail: { TotalTax: tax } }),
        Line: [{ Id: '1', Amount: net, DetailType: 'SalesItemLineDetail', SalesItemLineDetail: { ItemRef: { value: account === '10' ? '1' : '2', name: names[account] }, ItemAccountRef: ref(account), ...(vat && { TaxCodeRef: { value: '1' } }) } }],
      });
      // One customer is always late with the latest invoices
      const paid = addDays(on(4 + index * 4), 18 + Math.round(random() * 14) + (name === 'Northside Dental' ? 30 : 0));
      if (made && !add('Payment', paid, { CustomerRef: made.CustomerRef, TotalAmt: total, Line: paying(made), DepositToAccountRef: ref('1'), PrivateNote: `Invoice ${made.DocNumber}`, cleared: cleared(paid) })) made.Balance = total;
    });
    // The VAT of a quarter is paid five weeks after it has ended
    if (vat && Number(month.slice(5, 7)) % 3 === 2) {
      const until = endOf(shiftMonth(month, -2));
      const owed = entries.filter((entry) => entry.TxnDate >= shiftMonth(month, -4) && entry.TxnDate <= until).reduce((all, entry) => all + Number(entry.TxnTaxDetail?.TotalTax || 0) * (entry.kind === 'Invoice' ? 1 : -1), 0);
      if (owed > 0) spend(on(7), vat.office, round(owed), VAT, { from: '1', memo: 'VAT return' });
    }
  }
  for (const [days, kind, name, memo, gross, account, check] of parked) {
    const date = addDays(now, -days);
    if (kind === 'Deposit') add('Deposit', date, { DepositToAccountRef: ref('1'), PrivateNote: memo, cleared: cleared(date), ...costs(round(gross * size), account, memo, 'DepositLineDetail') });
    else spend(date, name, round(gross * size), account, { memo, check, from: kind === 'Card' ? '3' : '1' });
  }
  return {
    company, entries, vendors, files: [], taxAccount: VAT,
    customers: customers.map(([name], index) => ({ Id: String(80 + index), DisplayName: name, Active: true })),
    items: [['1', '10'], ['2', '11']].map(([id, account]) => ({ Id: id, Name: names[account], Type: 'Service', Active: true, IncomeAccountRef: ref(account) })),
    taxes: (vat?.codes || []).map(([name, rate], index) => ({ Id: String(index + 1), Name: name, rate })),
    preferences: { CurrencyPrefs: { HomeCurrency: { value: currency } }, ReportPrefs: { ReportBasis: 'Accrual' }, AccountingInfoPrefs: { BookCloseDate: closingDate }, TaxPrefs: { UsingSalesTax: Boolean(vat) } },
    accounts: chart.map(([id, , type, code]) => ({ Id: id, Name: names[id], FullyQualifiedName: names[id], AccountType: type, ...(numbered && { AcctNum: String(code) }), Active: true, CurrencyRef: { value: currency } })),
  };
}

// ---------- Documents ----------
/** A plain page with text as a PDF: the first line is the heading. */
function pdfOf(lines) {
  const safe = (text) => text.replace(/[^\x20-\x7e]/g, '-').replace(/[\\()]/g, '\\$&');
  const text = lines.map((line, index) => `BT /F${index ? 1 : 2} ${index ? 11 : 20} Tf 60 ${760 - (index ? 30 : 0) - index * 20} Td (${safe(line)}) Tj ET`).join('\n');
  const parts = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
  let file = '%PDF-1.4\n';
  const places = parts.map((part, index) => { const at = file.length; file += `${index + 1} 0 obj\n${part}\nendobj\n`; return at; });
  const start = file.length;
  return Buffer.from(`${file}xref\n0 ${parts.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${parts.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`, 'latin1');
}

/**
 * What lies among the files of a client: the bills of the supplier that are attached already, and what is still to be
 * assigned. wanted: [[name, kind, note, days ago, lines]]. The ledger gets the files, the answer is what our own tables need.
 */
function documentsFor({ entries, files }, since, wanted) {
  const note = 'Example document of a test client';
  let id = 9000;
  const made = [];
  const add = (name, kind, at, lines, { entry, ...more } = {}) => {
    id += 1;
    const data = pdfOf([...lines, '', note]);
    files.push({ Id: String(id), SyncToken: '0', FileName: name, ContentType: 'application/pdf', Size: data.length, AttachableRef: entry ? [{ EntityRef: { type: entry.kind, value: entry.Id } }] : [], MetaData: { CreateTime: at } });
    made.push({ id: String(id), name, kind, at, data, ...more });
  };
  for (const entry of entries.filter(({ kind, TxnDate }) => kind === 'Bill' && TxnDate >= since)) {
    add(`Paper and Press ${entry.DocNumber}.pdf`, 'bill', `${addDays(entry.TxnDate, 1)}T08:30:00.000Z`, ['Paper & Press', `Invoice ${entry.DocNumber}`, `Date ${entry.TxnDate}`, `Print work ${entry.TotalAmt.toFixed(2)} ${entry.CurrencyRef.value}`], { entry });
  }
  for (const [name, kind, text, days, lines] of wanted) add(name, kind, ago(days), lines, { note: text });
  return made;
}

// ---------- The clients ----------
const last = shiftMonth(thisMonth, -1);
const PARKED = [
  [2, 'Card', 'Amazon', 'Card purchase', 84.2, '41'], [4, 'Bank', null, 'ACH debit 00418', 312, '41'], [9, 'Deposit', null, 'Wire transfer, no reference', 1500, '12'], [15, 'Card', 'Uber', 'Card purchase', 23.75, '41'],
  [17, 'Check', null, 'Check 1180', 450, '42', '1180'], [24, 'Card', 'Home Depot', 'Card purchase', 167.4, '41'], [29, 'Bank', null, 'Online payment', 59, '42'], [33, 'Card', 'Amazon', 'Card purchase', 46.9, '41'],
];
const address = (line, city, code, region) => ({ Line1: line, City: city, PostalCode: code, CountrySubDivisionCode: region });
const CLIENTS = [
  {
    key: 'a', name: 'Test Client LLC', country: 'us', since: shiftMonth(thisMonth, -6), closedUntil: shiftMonth(last, -1), fee: 450, person: ['Anna Weber', 'anna.weber@example.com'],
    books: { seed: 7, size: 1, currency: 'USD', numbered: true, parked: PARKED, reconciledUntil: addDays(last, 18), closingDate: endOf(shiftMonth(last, -1)),
      company: { CompanyName: 'Test Client LLC', LegalName: 'Test Client Holdings LLC', Country: 'US', FiscalYearStartMonth: 'January', Email: { Address: 'office@example.com' }, PrimaryPhone: { FreeFormNumber: '+1 302 555 0123' },
        WebAddr: { URI: 'example.com' }, CompanyAddr: address('200 Sample Street', 'Wilmington', '19801', 'DE'), NameValue: [{ Name: 'IndustryType', Value: 'Design services' }] } },
    steps: ['bank', 'invoices'],
    tasks: [['Send the W-9 forms to the two new suppliers', 5, null], ['Prepare the sales tax figures', 19, 'quarter'], ['Ask for the new loan agreement', -3, null]],
    note: 'Anna prefers short questions in the portal and answers within a day. Invoices go out on the 4th of each month.',
    talk: [[30, true, 'Your October books are closed. The reports are in QuickBooks.'], [29, false, 'Great, thank you! Looks good.'], [1.2, false, 'Hi, we ordered two new laptops last week. Should we book them as equipment?']],
    invoices: [['2041', -70, 450, 0], ['2058', -40, 450, 0], ['2076', -9, 450, 450]],
    // [name, kind, note, days ago, text]. The balance of the bank account stands on the statement.
    files: (balance) => [
      [`Bank statement ${nameOf(last)}.pdf`, 'statement', null, 5.2, ['Business checking', `Statement for ${nameOf(last)}`, `Closing balance ${balance} USD`]],
      ['Insurance policy.pdf', 'other', 'For your files', 3.1, ['Harbor Insurance', 'Business insurance', 'Policy for the coming year']],
      ['Receipt Home Depot.pdf', 'bill', 'Shelves for the store room', 1.3, ['Home Depot', 'Receipt', `Date ${addDays(now, -24)}`, 'Shelving 167.40 USD', 'Paid by card']],
      ['City Print invoice 2210.pdf', 'bill', 'New supplier, please record it', 0.9, ['City Print', 'Invoice 2210', `Date ${addDays(now, -2)}`, 'Flyers and posters 480.00 USD', `Due ${addDays(now, 28)}`]],
    ],
  },
  {
    key: 'b', name: 'Test Trading FZE', country: 'uae', since: shiftMonth(thisMonth, -4), closedUntil: shiftMonth(last, -2), fee: 1700, person: ['Omar Nasser', 'omar.nasser@example.com'],
    books: { seed: 23, size: 3.2, currency: 'AED', parked: [...PARKED, [38, 'Card', 'Uber', 'Card purchase', 31, '41'], [44, 'Bank', null, 'Transfer 88213', 640, '41'], [52, 'Card', 'Amazon', 'Card purchase', 112, '41'], [58, 'Check', null, 'Cheque 0071', 900, '42', '0071']],
      reconciledUntil: endOf(shiftMonth(last, -2)), closingDate: endOf(shiftMonth(last, -2)), accounts: { 1: 'Operating account', 2: 'Reserve account' },
      vat: { standard: 5, office: 'Federal Tax Authority', codes: [['5.0% standard rated', 5], ['0.0% zero rated', 0], ['Exempt', 0], ['Out of scope', 0]] },
      company: { CompanyName: 'Test Trading FZE', Country: 'AE', FiscalYearStartMonth: 'January', Email: { Address: 'accounts@example.com' }, CompanyAddr: address('Sample Tower, Office 12', 'Dubai', '', ''), NameValue: [{ Name: 'IndustryType', Value: 'Trading' }] } },
    steps: [], tasks: [['VAT return', 15, 'quarter']], note: null, talk: [[20, true, 'Good morning, could you send us the card statement for October? We need it to close the month.']], request: 'Card statement for October',
    invoices: [['2060', -38, 1700, 1700], ['2077', -9, 1700, 1700]],
    files: () => [['Desert Office Supplies 0917.pdf', 'bill', null, 2.2, ['Desert Office Supplies', 'Tax invoice 0917', `Date ${addDays(now, -5)}`, 'Desks 2,100.00 AED', 'VAT 5% 105.00 AED', 'Total 2,205.00 AED']]],
  },
  {
    key: 'c', name: 'Test Studio Ltd', country: 'uk', since: shiftMonth(thisMonth, -9), closedUntil: last, fee: 360, person: ['Emma Clarke', 'emma.clarke@example.com'],
    books: { seed: 41, size: 0.8, currency: 'GBP', parked: [], reconciledUntil: endOf(last), closingDate: endOf(last), accounts: { 1: 'Current account', 12: 'Uncategorised Income', 41: 'Uncategorised Expense', 42: 'Ask my accountant' },
      vat: { standard: 20, office: 'HMRC', codes: [['20.0% standard', 20], ['0.0% no VAT', 0], ['5.0% reduced', 5], ['0.0% zero rated', 0], ['Exempt', 0]] },
      company: { CompanyName: 'Test Studio Ltd', LegalName: 'Test Studio Limited', Country: 'GB', FiscalYearStartMonth: 'April', Email: { Address: 'hello@example.com' }, CompanyAddr: address('14 Sample Lane', 'London', 'E1 6AN', ''), NameValue: [{ Name: 'IndustryType', Value: 'Photography' }] } },
    steps: [], tasks: [['Year-end review', 120, 'year']], note: null, talk: [[6, true, 'November is closed. It was your best month this year.'], [5.5, false, 'That is good to hear, thank you.']],
    invoices: [['2042', -70, 360, 0], ['2061', -38, 360, 0], ['2078', -9, 360, 360]],
  },
];

const owner = await db.one(`SELECT id, name FROM portal.users WHERE role = 'staff' AND status = 'active' ORDER BY is_owner DESC, created_at LIMIT 1`);
const ticked = (steps, at) => JSON.stringify(Object.fromEntries(steps.map((step) => [step, { at, by: owner?.name }])));
for (const client of CLIENTS) {
  const id = crypto.randomUUID();
  const person = crypto.randomUUID();
  const { CompanyName: name } = client.books.company;
  const ledger = booksFor(client.books);
  // What stood on the bank and card accounts at the end of a month, as the bank would say it
  const balanceOf = (account, month) => readBalance(sampleBooks(ledger).read, account, endOf(month));
  const documents = documentsFor(ledger, client.since, client.files?.((await balanceOf('1', last)).toLocaleString('en-US')) || []);
  await db.batch([
    [`INSERT INTO portal.clients (id, name, country, stage, account_manager_id, services, monthly_fee, client_since, books_from, billing_id, staff_read_at, created_at)
      VALUES ($1, $2, $3, 'active', $4, ARRAY['accounting', 'reports'], $5, $6, $6, $7, $8, $6::date + interval '9 hours')`,
      [id, name, client.country, owner?.id || null, client.fee, client.since, `sample-${client.key}`, ago(2)]],
    [`INSERT INTO portal.users (id, role, client_id, email, name, password_set_at, last_login_at) VALUES ($1, 'client', $2, $3, $4, $5, $6)`, [person, id, client.person[1], client.person[0], ago(60), ago(1.1)]],
    [`INSERT INTO portal.qbo_connections (client_id, realm_id, environment, access_token, access_expires_at, refresh_token, refresh_expires_at, ledger) VALUES ($1, $2, 'sample', '', now(), '', now(), $3::jsonb)`,
      [id, `sample-${client.key}`, JSON.stringify(ledger)]],
    ...documents.flatMap((file) => [
      [`INSERT INTO portal.sample_files (client_id, id, type, data) VALUES ($1, $2, 'application/pdf', decode($3, 'base64'))`, [id, file.id, file.data.toString('base64')]],
      [`INSERT INTO portal.documents (client_id, qbo_id, name, type, size, kind, note, from_client, sent_at, sent_by) VALUES ($1, $2, $3, 'application/pdf', $4, $5, $6, true, $7, $8)`,
        [id, file.id, file.name, file.data.length, file.kind, file.note || null, file.at, person]],
    ]),
    ...client.talk.map(([days, staff, body]) => ['INSERT INTO portal.messages (client_id, author_id, from_staff, body, created_at) VALUES ($1, $2, $3, $4, $5)', [id, staff ? owner?.id || null : person, staff, body, ago(days)]]),
    ...client.tasks.map(([title, days, repeat]) => ['INSERT INTO portal.tasks (client_id, title, due, repeat, created_by) VALUES ($1, $2, $3, $4, $5)', [id, title, addDays(now, days), repeat, owner?.id || null]]),
    ...(client.note ? [['INSERT INTO portal.client_notes (client_id, author_id, body, created_at) VALUES ($1, $2, $3, $4)', [id, owner?.id || null, client.note, ago(12)]]] : []),
    ...client.invoices.map(([number, days, total, balance]) => [`INSERT INTO portal.firm_invoices (id, customer_id, customer_name, number, issued, due, total, balance, currency) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [`sample-${number}`, `sample-${client.key}`, name, number, addDays(now, days), addDays(now, days + 14), total, balance, client.books.currency]]),
    ['INSERT INTO portal.audit_log (at, actor_id, action, client_id) VALUES ($1, $2, $3, $4)', [`${client.since}T09:00Z`, owner?.id || null, 'client_created', id]],
    ['INSERT INTO portal.audit_log (at, actor_id, action, client_id) VALUES ($1, $2, $3, $4)', [`${client.since}T09:20Z`, owner?.id || null, 'quickbooks_connected', id]],
    ['INSERT INTO portal.audit_log (at, actor_id, action, client_id, detail) VALUES ($1, $2, $3, $4, $5::jsonb)', [`${client.since}T10:05Z`, owner?.id || null, 'person_added', id, JSON.stringify({ person })]],
  ]);
  // Read like a real company: company details, months, balances and what is open
  await sync({ db, env: {}, params: { id }, request: new Request('http://localhost/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"all":true}' }) });
  const closed = [];
  const statements = [];
  for (let month = client.since; month <= client.closedUntil; month = shiftMonth(month, 1)) {
    closed.push(month);
    for (const account of ['1', '2', '3']) statements.push([account, month, await balanceOf(account, month)]);
  }
  await db.batch([
    ...statements.map(([account, month, balance]) => ['INSERT INTO portal.statements (client_id, account_id, month, balance, saved_at, saved_by) VALUES ($1, $2, $3::date, $4, $5, $6)', [id, account, month, balance, `${shiftMonth(month, 1)}T10:00Z`, owner?.id || null]]),
    ...closed.flatMap((month) => {
      const at = `${shiftMonth(month, 1).slice(0, 8)}11T15:30Z`;
      return [
        [`INSERT INTO portal.periods (client_id, month, status, summary, progress, revenue, expenses, closed_at, closed_by, updated_by, figures, steps)
          SELECT $1, $2::date, 'closed', 'All accounts reconciled', 100, income + other_income, cogs + expenses + other_expenses, $3, $4, $4, jsonb_build_object('income', income + other_income, 'net_income', net_income), $5::jsonb
          FROM portal.qbo_months WHERE client_id = $1 AND month = $2::date`, [id, month, at, owner?.id || null, ticked(STEPS, at)]],
        ['INSERT INTO portal.audit_log (at, actor_id, action, client_id, detail) VALUES ($1, $2, $3, $4, $5::jsonb)', [at, owner?.id || null, 'month_closed', id, JSON.stringify({ month })]],
      ];
    }),
    ...(client.steps.length || client.request ? [['INSERT INTO portal.periods (client_id, month, status, steps, progress, request) VALUES ($1, $2, $3, $4::jsonb, $5, $6)',
      [id, client.request ? shiftMonth(last, -1) : last, 'in_progress', ticked(client.steps, ago(1)), Math.round((client.steps.length / STEPS.length) * 100), client.request || null]]] : []),
  ]);
  console.log(`${name} is ready`);
}
