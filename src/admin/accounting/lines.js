// What the two lists of the posting page and the posting line know about a line of a bank account.
import { exact, figure, joined } from '../../shared/format.js';
import { optionsOf } from './AccountField.jsx';
import { unpostedIn } from './Feed.jsx';
import { KINDS, accountName, byNumber, isCategory, titleOf, txnOf } from './parts.jsx';

export const cents = (value) => Math.round(value * 100) / 100;

export const keyOf = (item) => `${txnOf(item)}/${item.account_id}`;

/** What can be chosen for a line and what is proposed. */
export function choicesFor(item, { accounts, taxes, invoices, currency }) {
  const side = item.entity === 'Deposit' ? 'sales' : 'purchases';
  // Money that came in can be posted to a customer. As with a debtor in DATEV, the number of the open invoice settles it.
  const own = item.paid?.invoice && { ...item.paid, id: item.paid.invoice, amount: item.amount }; // the invoice it settles now
  const unpaid = item.entity === 'Deposit' && (item.open || own) ? [...(own ? [own] : []), ...invoices.filter((entry) => entry.id !== own?.id)].filter((entry) => entry.name && entry.amount >= item.amount).sort((a, b) => (b.amount === item.amount) - (a.amount === item.amount)) : [];
  const unpaidOf = (account) => unpaid.filter((entry) => customerOf(entry) === account);
  const customers = [...new Set(unpaid.map(customerOf))].sort().map((value) => ({ value, label: value.slice(CUSTOMER.length), side: `Customer, ${exact(unpaidOf(value).reduce((sum, entry) => sum + entry.amount, 0), currency)} open` }));
  const words = `${item.name || ''} ${item.memo || ''}`.toLowerCase();
  const same = unpaid.filter((entry) => entry.amount === item.amount);
  const fits = own || same.find((entry) => (entry.number && words.includes(entry.number.toLowerCase())) || words.includes(entry.name.toLowerCase())) || (same.length === 1 && !item.suggestion && same[0]);
  /** The invoice that is settled: the one with this amount, or the only one. */
  const invoiceFor = (account) => { const list = unpaidOf(account); return list[0] && (list.length === 1 || list[0].amount === item.amount) ? list[0].id : ''; };
  // Those of this side, and those that stand for no VAT at all
  const codes = taxes.filter((code) => code[side] !== null || (code.purchases === null && code.sales === null));
  // What is in the books already is not to be posted a second time
  const account = own ? customerOf(own) : !item.open ? item.category_id : item.twin ? '' : fits ? customerOf(fits) : item.suggestion?.account || '';
  return {
    options: optionsOf(accounts.filter((entry) => !entry.inactive && isCategory(entry) && entry.id !== unpostedIn(accounts)?.id).sort(byNumber), customers, accounts.filter((entry) => !entry.inactive && entry.tax)),
    codes, side, unpaidOf, invoiceFor, parts: [{ key: 0, account, tax: (!item.open && item.tax) || '', invoice: fits ? fits.id : '', amount: '' }],
  };
}
export const CUSTOMER = 'customer:';
const customerOf = (invoice) => `${CUSTOMER}${invoice.name}`;
export const isCustomer = (value) => value.startsWith(CUSTOMER);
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
/** When a code is the right one, in words; nothing where its name does not tell what it is. */
export function taxHint(code, side) {
  const buys = side === 'purchases';
  if (buys && code.reverse) return `${REVERSED.find(([name]) => name.test(code.name))?.[1] || 'Reverse charge.'} No VAT on the invoice, because the customer declares it: ${code.reverse}% is owed and at once reclaimed, as far as it may be.`;
  if (code[side]) return buys ? `The invoice shows ${code[side]}% VAT, and it may be reclaimed.` : `Our client's invoice shows ${code[side]}% VAT, which is owed.`;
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
