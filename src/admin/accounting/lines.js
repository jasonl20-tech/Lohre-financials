// What the two lists of the posting page and the posting line know about a line of a bank account.
import { dayText, exact, figure, joined } from '../../shared/format.js';
import { optionsOf } from './AccountField.jsx';
import { unpostedIn } from './Feed.jsx';
import { KINDS, accountName, byNumber, isCategory, isMoney, isTransit, titleOf, txnOf } from './parts.jsx';

export const cents = (value) => Math.round(value * 100) / 100;

export const keyOf = (item) => `${txnOf(item)}/${item.account_id}`;

/** What can be chosen for a line and what is proposed. */
export function choicesFor(item, { accounts, taxes, invoices, bills, currency }) {
  const side = item.entity === 'Deposit' ? 'sales' : 'purchases';
  const total = Math.abs(item.amount);
  // Money that came in can be posted to a customer, money that went out to a supplier. As with a debtor or creditor in
  // DATEV, the number of the open invoice settles it. What this line has settled already counts as open here.
  const own = item.paid?.invoices || [];
  const kind = item.entity === 'Deposit' ? 'customer' : 'supplier';
  const documents = (item.entity === 'Deposit' ? invoices : item.entity === 'Purchase' && item.amount < 0 ? bills : null) || [];
  const gone = own.filter(({ id }) => !documents.some((entry) => entry.id === id)).map((entry) => ({ ...entry, name: item.paid.name, number: own.length === 1 ? item.paid.number : null }));
  const unpaid = (item.postable ? [...gone, ...documents.map((entry) => ({ ...entry, amount: cents(entry.amount + (own.find(({ id }) => id === entry.id)?.amount || 0)) }))] : []).filter((entry) => entry.name);
  const who = (entry) => `${kind}:${entry.name}`;
  const openOf = (person) => unpaid.filter((entry) => who(entry) === person);
  const sumOf = (list) => cents(list.reduce((sum, entry) => sum + entry.amount, 0));
  /** The invoices a person's money can go to: each one that is large enough, or several, the oldest first. value: their numbers. */
  function unpaidOf(person) {
    const list = openOf(person);
    const name = (entry) => entry.number || (entry.date ? `of ${dayText(entry.date)}` : 'No number');
    const single = list.filter((entry) => entry.amount >= total).sort((x, y) => (y.amount === total) - (x.amount === total)).map((entry) => ({ value: entry.id, amount: entry.amount, label: joined(name(entry), `${exact(entry.amount, entry.currency || currency)} open`) }));
    const several = [];
    for (const entry of list) if (sumOf(several) < total) several.push(entry);
    return several.length > 1 && sumOf(several) >= total ? [...single, { value: several.map((entry) => entry.id).join(','), amount: sumOf(several), label: `${several.length} invoices, oldest first: ${several.map(name).join(', ')}` }] : single;
  }
  const people = [...new Set(unpaid.map(who))].filter((person) => sumOf(openOf(person)) >= total).sort()
    .map((value) => ({ value, type: kind, label: personIn(value), side: `${kind === 'customer' ? 'Customer' : 'Supplier'}, ${exact(sumOf(openOf(value)), currency)} open` }));
  const words = `${item.name || ''} ${item.memo || ''}`.toLowerCase();
  const same = item.open ? unpaid.filter((entry) => entry.amount === total) : [];
  const fits = same.find((entry) => (entry.number && words.includes(entry.number.toLowerCase())) || words.includes(entry.name.toLowerCase())) || (same.length === 1 && !item.suggestion && same[0]);
  /** The invoice that is settled: the one with this amount, or the only choice. */
  const invoiceFor = (person) => { const list = isPerson(person) ? unpaidOf(person) : []; return list[0] && (list.length === 1 || list[0].amount === total) ? list[0].value : ''; };
  // Those of this side, and those that stand for no VAT at all
  const codes = taxes.filter((code) => code[side] !== null || (code.purchases === null && code.sales === null));
  const placed = (id) => (isTransit(accounts.find((entry) => entry.id === id)) ? TRANSIT : id);
  // What is in the books already is not to be posted a second time
  const account = own.length ? `${kind}:${item.paid.name}` : !item.open ? placed(item.category_id) : item.twin ? '' : fits ? who(fits) : placed(item.suggestion?.account) || '';
  const transit = { value: TRANSIT, type: TRANSIT, label: 'Money in transit', side: 'Transfer between own accounts', words: `transfer ${accounts.filter((entry) => isMoney(entry) && !entry.inactive).map(accountName).join(' ')}` };
  return {
    options: optionsOf(accounts.filter((entry) => !entry.inactive && isCategory(entry) && entry.id !== unpostedIn(accounts)?.id).sort(byNumber), [...people, transit], accounts.filter((entry) => !entry.inactive && entry.tax)),
    codes, side, unpaidOf, invoiceFor, parts: [{ key: 0, account, tax: (!item.open && item.tax) || '', invoice: own.length ? own.map(({ id }) => id).join(',') : fits ? fits.id : '', amount: '' }],
  };
}
/** Stands for the account "Money in transit", also before it is there. */
export const TRANSIT = 'transit';
export const isPerson = (value) => /^(customer|supplier):/.test(value);
export const personIn = (value) => value.slice(value.indexOf(':') + 1);
export const numbered = (account) => joined(account.number, accountName(account)).replace(' · ', ' ');

/** The text of the bank or our own, with the name if it is not in it. */
const wordsOf = (text) => String(text || '').toLowerCase().replace(/[^\p{L}\d]/gu, '');
const textOf = (item) => (item.memo ? (item.name && !wordsOf(item.memo).includes(wordsOf(item.name)) ? joined(item.name, item.memo) : item.memo) : titleOf(item));

/** Where a transaction is posted to. */
export const placeOf = (entry, accounts) => {
  const account = accounts.find((other) => other.id === entry.category_id);
  // Customers and suppliers are accounts of their own, the ledger account is the same for all of them
  const who = entry.paid?.name || entry.name;
  if (account && who && ['Accounts Receivable', 'Accounts Payable'].includes(account.type)) return `${who} (${account.type === 'Accounts Payable' ? 'supplier' : 'customer'})`;
  if (account) return numbered(account);
  return entry.categories?.length ? entry.categories.map((name) => accountName({ name })).join(', ') : entry.category ? accountName({ name: entry.category }) : KINDS[entry.entity];
};
/** Some banks send no text; then the entry it doubles says who it was. */
export const shownText = (item) => (!item.name && !item.memo && item.twin?.name ? joined(titleOf(item), item.twin.name) : textOf(item));

// ---------- VAT ----------
/** The percentage of a VAT code. Of a reverse charge it is what is owed and reclaimed. */
export const percentOf = (code, side) => (side === 'purchases' && code.reverse) || code[side] || 0;
/** Its name in QuickBooks, with the percentage if the name is without it. */
export function taxName(code) {
  const percent = code.reverse || code.purchases || code.sales;
  return percent && !code.name.includes('%') ? `${percent}% ${code.name}` : code.name;
}
export const taxNameIn = ({ taxes }, id) => { const code = taxes.find((entry) => entry.id === id); return code && taxName(code); };
// What a reverse charge is for, by the names QuickBooks gives the British codes
const REVERSED = [[/\bRC SG\b/, 'Services from a supplier abroad.'], [/\bECS\b/, 'Services from a supplier in the EU.'], [/\bECG\b/, 'Goods from the EU to Northern Ireland.'], [/\bRC CIS\b/, 'Building services within the UK.'], [/\bRC MPCC/, 'Mobile phones and computer chips within the UK.']];
const REVERSED_SALES = [[/\bECS\b/, 'Services sold to a business in the EU.'], [/\bECG\b/, 'Goods sold from Northern Ireland to a business in the EU.'], [/\bRC\b/, 'Reverse charge. No VAT on our client\'s invoice, because the customer declares it.']];
/** When a code is the right one, in words; nothing where its name does not tell what it is. */
export function taxHint(code, side) {
  const buys = side === 'purchases';
  if (buys && code.reverse) return `${REVERSED.find(([name]) => name.test(code.name))?.[1] || 'Reverse charge.'} No VAT on the invoice: ${code.reverse}% is owed and, if allowed, reclaimed.`;
  if (code[side]) return buys ? `The invoice shows ${code[side]}% VAT, and it may be reclaimed.` : `Our client's invoice shows ${code[side]}% VAT, which is owed.`;
  const special = (buys ? REVERSED : REVERSED_SALES).find(([name]) => name.test(code.name))?.[1];
  if (special) return buys ? `${special.slice(0, -1)}, at 0% VAT.` : special;
  if (/no vat|out of scope/i.test(code.name)) return buys ? 'Not part of the VAT return, such as wages, fines and private money.' : 'Not part of the VAT return, such as loans and private money.';
  if (/exempt/i.test(code.name)) return 'Exempt by law, such as certain financial services.';
  return /zero|\bZR?\b/i.test(code.name) ? (buys ? 'The invoice shows 0% VAT.' : 'Sold at 0% VAT, such as exports.') : '';
}
/** What a VAT code does with an amount, the VAT being in it: "Net 182.83 + VAT 9.14". */
export function vatText(code, amount, side) {
  if (side === 'purchases' && code.reverse) return `${figure(cents((amount * code.reverse) / 100))} owed and reclaimed`;
  const net = cents(amount / (1 + (code[side] || 0) / 100));
  return code[side] ? `Net ${figure(net)} + VAT ${figure(cents(amount - net))}` : 'No VAT in it';
}
