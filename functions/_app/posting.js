// API for new entries: what there is to choose in the form, recording an entry in QuickBooks, and taking it back.
import { NOT_A_CATEGORY } from './accounting.js';
import { auditEntry } from './auth.js';
import { monthOf, shiftMonth, statesOf, today } from './books.js';
import { amountOf, refuse } from './clients.js';
import { storeEntries } from './documents.js';
import { ENTRY_KINDS, addAccount, addName, attach, netOf, record, unrecord } from './entries.js';
import { HttpError, UUID, line, readJson } from './http.js';
import { entityNamed, readItems, readName, readNames, readTaxes, round, taxSideOf } from './ledger.js';
import { withBooks } from './quickbooks.js';

const MONEY = ['Bank', 'Credit Card'];
// Whose name stands on an entry, and which kinds need one
const NAMES = { expense: 'Vendor', bill: 'Vendor', refund: 'Vendor', paid: 'Vendor', invoice: 'Customer', credit: 'Customer', deposit: 'Customer', received: 'Customer' };
const NEEDS_NAME = ['bill', 'invoice', 'credit', 'refund'];
const SELLS = ['invoice', 'credit']; // their lines are products or services
const NAME_OF_ACCOUNT = { 'Accounts Payable': 'Vendor', 'Accounts Receivable': 'Customer' };

/** Suppliers, customers, products and VAT codes of the company, for the form. */
export const choices = (ctx) => withBooks(ctx, async ({ read, accounts, currency, vat, multicurrency }) => {
  const [vendors, customers, items, taxes] = await Promise.all([readNames(read, 'Vendor'), readNames(read, 'Customer'), readItems(read), vat ? readTaxes(read) : []]);
  return { currency, multicurrency, vat, accounts, vendors, customers, items, taxes };
});

const isDate = (value) => /^20\d\d-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value));

/**
 * Records a new entry. form: { request, kind, date, due, number, memo, account, to, name: { id } or { new }, lines, target,
 * amount, document }. request is made by the page when the form opens: the same entry can be sent twice without being
 * recorded twice. Amounts contain the VAT, and each line says which code applies. document is attached to the entry.
 */
export async function entryAdd(ctx) {
  const form = await readJson(ctx.request);
  const { kind } = form;
  if (!ENTRY_KINDS.includes(kind) || !UUID.test(form.request)) throw new HttpError(400);
  if (!isDate(form.date) || form.date > shiftMonth(monthOf(today()), 12)) refuse('Please check the date.');
  if (form.due && !isDate(form.due)) refuse('Please check the due date.');
  // Sent twice, for example after a lost connection: the answer is the entry that stands already
  const known = await ctx.db.one(`SELECT detail FROM portal.audit_log WHERE client_id = $1 AND action = 'entry_added' AND detail->>'request' = $2`, [ctx.params.id, form.request]);
  if (known) return known.detail.made;
  const [client] = await statesOf(ctx.db, ctx.params.id);
  if (client?.months.find((month) => month.month === monthOf(form.date))?.state === 'closed') refuse('The month of this date is closed. Open it again first.');

  return withBooks(ctx, async ({ read, write, accounts, currency, vat, multicurrency }) => {
    const accountOf = (id, types, problem) => {
      const account = accounts.find((known) => known.id === String(id) && !known.inactive);
      return account && types(account.type) ? account : refuse(problem);
    };
    const isMoney = (type) => MONEY.includes(type);
    const isCategory = (type) => !NOT_A_CATEGORY.includes(type);
    const personOf = async (entity, { id, new: name } = {}, part = '-name') => {
      if (id) return (/^\d{1,20}$/.test(id) && await readName(read, entity, id)) || refuse('Please choose the name from the list again.');
      const wanted = line(name).slice(0, 100);
      return wanted ? addName({ write }, entity, wanted, null, `${form.request}${part}`) : null;
    };

    // Everything is checked before anything is sent
    const entry = { date: form.date, due: form.due || null, number: line(form.number).slice(0, 21) || null, memo: line(form.memo).slice(0, 1000) || null };
    if (['expense', 'deposit', 'transfer', 'received', 'paid'].includes(kind)) entry.account = accountOf(form.account, isMoney, 'Please choose the bank or card account.');
    if (kind === 'transfer') {
      entry.to = accountOf(form.to, isMoney, 'Please choose the account the money went to.');
      if (entry.to.id === entry.account.id) refuse('Please choose two different accounts.');
    }
    let gross = 0;
    if (kind === 'received' || kind === 'paid') {
      const entity = kind === 'paid' ? 'Bill' : 'Invoice';
      if (!/^\d{1,20}$/.test(form.target)) throw new HttpError(400);
      const { [entity]: target } = await read(`${entity.toLowerCase()}/${form.target}`);
      gross = Number(amountOf(form.amount, 'Please enter the amount as a plain number, for example 84.20.'));
      if (!target || !(Number(target.Balance) > 0)) refuse('This is already paid.');
      if (!(gross > 0) || gross > Number(target.Balance)) refuse(`Please enter an amount up to ${Number(target.Balance).toFixed(2)}.`);
      const person = target.VendorRef || target.CustomerRef;
      entry.paid = { id: form.target, amount: gross };
      entry.name = { id: person.value, name: person.name, currency: target.CurrencyRef?.value };
    } else {
      const lines = Array.isArray(form.lines) ? form.lines.slice(0, 100) : [];
      const taxes = vat && kind !== 'transfer' && kind !== 'journal' ? await readTaxes(read) : [];
      const items = SELLS.includes(kind) ? await readItems(read) : [];
      entry.lines = [];
      for (const [index, raw] of lines.entries()) {
        const amount = Number(amountOf(raw.amount, 'Please enter every amount as a plain number, for example 84.20.'));
        if (!(amount > 0)) refuse('Please enter an amount on every line.');
        const tax = taxes.length ? taxes.find((code) => code.id === String(raw.tax)) || refuse('Please choose a VAT code on every line.') : null;
        const side = kind === 'deposit' ? taxSideOf('Deposit', accounts.find((account) => account.id === String(raw.account))) : NAMES[kind] === 'Vendor' ? 'purchases' : 'sales';
        const made = { amount: netOf(amount, tax?.[side]), text: line(raw.text).slice(0, 1000) || null, tax: tax?.id };
        if (SELLS.includes(kind)) made.item = (items.find((item) => item.id === String(raw.item)) || refuse('Please choose a product or service on every line.')).id;
        else if (kind === 'journal') {
          const account = accountOf(raw.account, () => true, 'Please choose an account on every line.');
          Object.assign(made, { account: account.id, side: raw.side === 'credit' ? 'credit' : 'debit' });
          const entity = NAME_OF_ACCOUNT[account.type];
          if (entity) made.name = { ...(await personOf(entity, raw.name, `-${index}`) || refuse(`Please choose the ${entity === 'Vendor' ? 'supplier' : 'customer'} for “${account.name}”.`)), type: entity };
        } else if (kind !== 'transfer') Object.assign(made, { account: accountOf(raw.account, isCategory, 'Please choose a category on every line.').id, side });
        entry.lines.push(made);
        if (made.side !== 'credit') gross = round(gross + amount);
      }
      if (!entry.lines.length) refuse('Please enter an amount.');
      if (kind === 'journal') {
        const sum = (side) => round(entry.lines.filter((made) => made.side === side).reduce((all, made) => all + made.amount, 0));
        if (entry.lines.length < 2 || sum('debit') !== sum('credit')) refuse(`Debit and credit must be the same. Debit is ${sum('debit').toFixed(2)}, credit is ${sum('credit').toFixed(2)}.`);
      }
      if (NAMES[kind]) entry.name = await personOf(NAMES[kind], form.name);
      if (NEEDS_NAME.includes(kind) && !entry.name) refuse(`Please enter the ${NAMES[kind] === 'Vendor' ? 'supplier' : 'customer'}.`);
    }
    // With several currencies an entry is in that of its supplier or customer, otherwise in that of the account
    if (multicurrency) entry.currency = entry.name?.currency || entry.account?.currency || currency;

    const name = entry.name?.name || entry.memo || entry.lines?.[0].text || null;
    const made = { ...await record({ read, write }, kind, entry, form.request, vat && gross), expected: gross, name, currency: entry.currency || currency };
    await ctx.db.batch([
      ['UPDATE portal.qbo_connections SET changed_at = now() WHERE client_id = $1', [ctx.params.id]],
      auditEntry(ctx.user.id, 'entry_added', ctx.params.id, { txn: `${made.entity}/${made.id}`, kind, name, date: entry.date, request: form.request, made }),
    ]);
    // The entry stands; a file that could not be attached is still in the list of documents
    let attached = null;
    if (form.document) {
      attached = await attach({ read, write }, String(form.document), made).then((file) => storeEntries(ctx, file).then(() => true), (error) => { console.error(`attach ${form.document}: ${error.message}`); return false; });
    }
    return { ...made, attached };
  });
}

// The kinds of accounts that can be added here. QuickBooks makes those of customers and suppliers itself.
// Each kind with its detail type in QuickBooks: the plain one, or for a fixed asset what it is
const ACCOUNT_TYPES = {
  Bank: 'Checking', 'Credit Card': 'CreditCard', Income: 'ServiceFeeIncome', 'Other Income': 'OtherMiscellaneousIncome', 'Cost of Goods Sold': 'OtherCostsOfServiceCos', Expense: 'OtherMiscellaneousServiceCost',
  'Other Expense': 'OtherMiscellaneousExpense', 'Other Current Asset': 'OtherCurrentAssets', 'Fixed Asset': 'OtherFixedAssets', 'Other Asset': 'OtherLongTermAssets', 'Other Current Liability': 'OtherCurrentLiabilities',
  'Long Term Liability': 'OtherLongTermLiabilities', Equity: 'OwnersEquity',
};
const FIXED_ASSETS = ['Vehicles', 'MachineryAndEquipment', 'FurnitureAndFixtures', 'FixedAssetComputers', 'Buildings', 'LeaseholdImprovements', 'Land', 'IntangibleAssets'];

/** Adds an account to the chart of accounts in QuickBooks. form: { request, name, number, type }, for a fixed asset with what it is: 'Fixed Asset/Vehicles'. */
export async function accountAdd(ctx) {
  const form = await readJson(ctx.request);
  const name = line(form.name);
  const number = line(form.number);
  const [type, asset] = String(form.type).split('/');
  if (!UUID.test(form.request) || !Object.hasOwn(ACCOUNT_TYPES, type) || (asset && (type !== 'Fixed Asset' || !FIXED_ASSETS.includes(asset)))) throw new HttpError(400);
  if (!name) refuse('Please enter a name.');
  if (name.length > 100 || /[":]/.test(name)) refuse('The name can have up to 100 characters, without colons and quotation marks.');
  if (number && !/^[\w.-]{1,7}$/.test(number)) refuse('The number can have up to 7 digits.');
  return withBooks(ctx, async ({ write, accounts }) => {
    if (accounts.some((account) => account.name.toLowerCase() === name.toLowerCase())) refuse('There is already an account with this name.');
    if (number && accounts.some((account) => account.number === number && !account.inactive)) refuse('There is already an account with this number.');
    const made = await addAccount({ write }, { name, number, type, detail: asset || ACCOUNT_TYPES[type] }, form.request);
    await ctx.db.batch([
      // It can be used at once, before QuickBooks is read again
      ['UPDATE portal.qbo_connections SET accounts = accounts || $2::jsonb, changed_at = now() WHERE client_id = $1 AND NOT accounts @> $3::jsonb', [ctx.params.id, JSON.stringify([made]), JSON.stringify([{ id: made.id }])]],
      auditEntry(ctx.user.id, 'account_added', ctx.params.id, { account: made.id, name: made.name, type: made.type }),
    ]);
    return made;
  });
}

/** Takes back an entry that was recorded here during the last day. Its files go back to the list of documents. */
export async function entryUndo(ctx) {
  const form = await readJson(ctx.request);
  const entity = entityNamed(form.entity);
  const txn = `${entity}/${form.id}`;
  const added = entity && await ctx.db.one(
    `SELECT detail FROM portal.audit_log WHERE client_id = $1 AND action = 'entry_added' AND detail->>'txn' = $2 AND at > now() - interval '1 day' ORDER BY at DESC LIMIT 1`, [ctx.params.id, txn]);
  if (!added) refuse('Only an entry that was recorded here during the last day can be taken back. Change it in QuickBooks.');
  return withBooks(ctx, async ({ read, write }) => {
    const files = await ctx.db.query(`SELECT qbo_id FROM portal.documents WHERE client_id = $1 AND entries @> $2::jsonb`, [ctx.params.id, JSON.stringify([{ entity, id: String(form.id) }])]);
    for (const file of files) await storeEntries(ctx, await attach({ read, write }, file.qbo_id, { entity, id: form.id }, false));
    await unrecord({ read, write }, entity, form.id);
    await ctx.db.batch([
      ['UPDATE portal.qbo_connections SET changed_at = now() WHERE client_id = $1', [ctx.params.id]],
      auditEntry(ctx.user.id, 'entry_removed', ctx.params.id, { txn, name: added.detail.name, date: added.detail.date }),
    ]);
    return { ok: true };
  });
}
