// Texts for names, dates and amounts, the same everywhere in the portal and the admin area.
export const COUNTRIES = { us: 'United States', uk: 'United Kingdom', uae: 'Dubai (UAE)' };
export const CURRENCIES = { us: 'USD', uk: 'GBP', uae: 'AED' };
/** Where the firm stands with a client. */
export const STAGES = { onboarding: 'Onboarding', active: 'Active', paused: 'Paused' };
export const SERVICES = {
  accounting: 'Monthly accounting', reports: 'Monthly reports', receivables: 'Receivables and payables', tax_records: 'Sales tax and VAT records',
  annual: 'Annual evaluation', setup: 'QuickBooks setup', migration: 'QuickBooks migration', cleanup: 'Cleanup and catch-up',
};
/** How often a service is billed. */
export const EVERY = { month: 'Every month', quarter: 'Every quarter', year: 'Every year', once: 'Once' };
export const BASES = { accrual: 'Accrual', cash: 'Cash' };
/** What the tax number of a company is called in its country. */
export const TAX_NUMBERS = { us: 'EIN', uk: 'VAT number', uae: 'TRN' };
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const joined = (...parts) => parts.filter(Boolean).join(' · ');
export const plural = (count, one, many = `${one}s`) => `${count} ${Number(count) === 1 ? one : many}`;
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';

export function initials(name) {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  const first = Array.from(words[0]);
  return (words.length === 1 ? first.slice(0, 2).join('') : first[0] + Array.from(words.at(-1))[0]).toUpperCase();
}

export function excerpt(text, max = 140) {
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max).trimEnd()}…` : flat;
}

/** 186400 becomes "$186,400"; with compact, 40000 becomes "$40k". country can also be a currency code like "EUR". */
export function money(amount, country, compact = false) {
  const options = { style: 'currency', currency: CURRENCIES[country] || country || 'USD', maximumFractionDigits: 0 };
  if (compact) Object.assign(options, { notation: 'compact', maximumFractionDigits: 1 });
  return new Intl.NumberFormat('en-US', options).format(Number(amount) || 0).replace(/K$/, 'k');
}

/** The same with cents, for single transactions: "$84.20". */
export const exact = (amount, country) => new Intl.NumberFormat('en-US', { style: 'currency', currency: CURRENCIES[country] || country || 'USD' }).format(Number(amount) || 0);

const PLAIN = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** An amount in a table, without its currency: "1,284.20". */
export const figure = (amount) => PLAIN.format(Number(amount) || 0);

/** "2026-11-01" becomes "November 2026", or "November" / "Nov" on request. */
export function monthLabel(isoDate, form = 'long') {
  const [year, month] = String(isoDate).split('-').map(Number);
  const name = MONTHS[month - 1] || '';
  return form === 'name' ? name : form === 'short' ? name.slice(0, 3) : `${name} ${year}`;
}

// Postgres prints timestamps as "2026-12-13 09:36:33.075855+00" and dates as "2026-12-13"
const toDate = (value) => (/^\d{4}-\d\d-\d\d$/.test(value) ? new Date(`${value}T00:00`) : new Date(String(value).replace(' ', 'T').replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d\d)$/, '$1:00')));
const dayOf = (date) => `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}`;
const timeOf = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

export const dateText = (value) => { const d = toDate(value); return `${dayOf(d)} ${d.getFullYear()}`; };
/** The day, with its year only when that is not the current one: "15 Dec". */
export const dayText = (value) => { const d = toDate(value); return d.getFullYear() === new Date().getFullYear() ? dayOf(d) : dateText(value); };
export const dateTime = (value) => `${dateText(value)}, ${timeOf(toDate(value))}`;
/** Short form for lists and messages: the time today, otherwise day and time. */
export function brief(value) {
  const date = toDate(value);
  return date.toDateString() === new Date().toDateString() ? timeOf(date) : `${dayOf(date)}, ${timeOf(date)}`;
}

export function greeting(name) {
  const hour = new Date().getHours();
  return `${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}, ${firstName(name)}`;
}

/** A mailto: address. The address is encoded, so it cannot carry its own subject or text along. */
export function mailto(email, fields = {}) {
  const query = Object.entries(fields).map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('&');
  return `mailto:${encodeURIComponent(email).replace(/%40/g, '@')}${query ? `?${query}` : ''}`;
}
