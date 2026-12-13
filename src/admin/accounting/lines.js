// What the two lists of the posting page and the posting line know about a line of a bank account.
import { exact, joined } from '../../shared/format.js';
import { optionsOf } from './AccountField.jsx';
import { unpostedIn } from './Feed.jsx';
import { KINDS, accountName, byNumber, isCategory, titleOf, txnOf } from './parts.jsx';

export const cents = (value) => Math.round(value * 100) / 100;

export const keyOf = (item) => `${txnOf(item)}/${item.account_id}`;

/** What can be chosen for a line and what is proposed. */
export function choicesFor(item, { accounts, taxes, usual, invoices, currency }) {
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
  const taxFor = (account) => (codes.some((code) => code.id === usual[account]) ? usual[account] : '');
  // What is in the books already is not to be posted a second time
  const account = own ? customerOf(own) : !item.open ? item.category_id : item.twin ? '' : fits ? customerOf(fits) : item.suggestion?.account || '';
  return {
    options: optionsOf(accounts.filter((entry) => !entry.inactive && isCategory(entry) && entry.id !== unpostedIn(accounts)?.id).sort(byNumber), customers, accounts.filter((entry) => !entry.inactive && entry.tax)),
    codes, taxFor, unpaidOf, invoiceFor, parts: [{ key: 0, account, tax: item.open ? taxFor(account) : item.tax || '', invoice: fits ? fits.id : '', amount: '' }],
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
