// What the firm charges its clients, month by month. The fees are entered in the record of a client under "Services and
// fees". When a fee changes, the earlier one stays in the record, so the months before still show what was true then.
import { monthOf, shiftMonth } from './books.js';

const MONTHS = { month: 1, quarter: 3, year: 12 };
const CURRENCIES = { us: 'USD', uk: 'GBP', uae: 'AED' };

/** One agreement as it is kept once it has ended: until is the first day it no longer counts. */
const ended = ({ fee, every, since }, until) => ({ fee, every: every || 'month', since: since || null, until });

/**
 * The agreed services to save, with what was agreed before. A new fee with a later start replaces the old one from then
 * on; a new fee with the same start is a correction. A service that was taken out ends today.
 */
export function withHistory(terms, before, start, day) {
  const kept = {};
  for (const [key, now] of Object.entries(terms)) {
    const old = before[key];
    const earlier = [...(old?.earlier || [])];
    const isOther = old && Number(old.fee) > 0 && (Number(old.fee) !== Number(now.fee) || (old.every || 'month') !== now.every);
    if (old?.until) earlier.push(ended(old, old.until));
    else if (isOther && now.since && now.since > (old.since || start)) earlier.push(ended({ ...old, since: old.since || start }, now.since));
    // Nothing counts twice when the start of the new fee is moved back later
    const past = earlier.map((entry) => ({ ...entry, until: now.since && now.since < entry.until ? now.since : entry.until })).filter((entry) => !entry.since || entry.since < entry.until);
    kept[key] = { ...now, ...(past.length && { earlier: past }) };
  }
  for (const [key, old] of Object.entries(before)) {
    if (!kept[key] && (old.until || old.earlier || (Number(old.fee) > 0 && monthOf(old.since || start) < monthOf(day)))) kept[key] = { ...old, until: old.until || day };
  }
  return kept;
}

/**
 * What one client pays in a month: { monthly, once, currency }. Quarterly and yearly fees count with their share of every
 * month, a single fee in the month its service started. client: { country, since, until, service_terms }.
 */
export function feesIn(client, month) {
  let monthly = 0;
  let once = 0;
  const isOver = (until) => until && month >= monthOf(until);
  if (!isOver(client.until)) {
    for (const { earlier = [], ...now } of Object.values(client.service_terms || {})) {
      for (const { fee, every, since, until } of [...earlier, now]) {
        const first = monthOf(since || client.since);
        if (every === 'once') once += month === first ? Number(fee) || 0 : 0;
        else if (month >= first && !isOver(until)) monthly += (Number(fee) || 0) / (MONTHS[every] || 1);
      }
    }
  }
  return { monthly, once, currency: CURRENCIES[client.country] };
}

// ---------- Exchange rates, to add up fees in different currencies ----------
// The reference rates of the European Central Bank, passed on by Frankfurter. The bank's own address cannot be read from every server.
const RATES = 'https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,GBP';
const DIRHAM = 3.6725; // dirhams for a US dollar; the central bank of the UAE keeps this rate fixed

/** The answer as { day, rates: { EUR: 1, USD, GBP, AED } }, each for one euro; null when it is not complete. */
export function readRates(answer) {
  const { USD, GBP } = answer?.rates || {};
  const rates = { EUR: 1, USD, GBP, AED: USD * DIRHAM };
  return /^\d{4}-\d\d-\d\d$/.test(answer?.date) && Object.values(rates).every((rate) => rate > 0) ? { day: answer.date, rates } : null;
}

async function loadRates(db) {
  const response = await fetch(RATES, { signal: AbortSignal.timeout(6000) });
  const read = response.ok ? readRates(await response.json()) : null;
  if (!read) return null;
  await db.query(`INSERT INTO portal.exchange_rates (source, day, rates, read_at) VALUES ('ecb', $1, $2::jsonb, now())
    ON CONFLICT (source) DO UPDATE SET day = excluded.day, rates = excluded.rates, read_at = now()`, [read.day, JSON.stringify(read.rates)]);
  return read;
}

/** The latest rates. Our copy is renewed in the background, at most every six hours. Null when there are none yet. */
export async function ratesOf({ db, waitUntil }) {
  const kept = await db.one(`SELECT day::text AS day, rates, read_at < now() - interval '6 hours' AS stale FROM portal.exchange_rates WHERE source = 'ecb'`);
  const load = () => loadRates(db).catch((error) => { console.error('exchange rates:', error?.message || error); return null; });
  if (!kept) return load();
  if (kept.stale) waitUntil(load());
  return { day: kept.day, rates: kept.rates };
}

/** The last months, the latest last: how many clients there were at the end of each, and what they paid. */
export function growthOf(clients, now, count) {
  return Array.from({ length: count }, (_, index) => shiftMonth(monthOf(now), index + 1 - count)).map((month) => {
    const next = shiftMonth(month, 1);
    const there = clients.filter((client) => client.since < next && !(client.until && client.until < next));
    const fees = clients.map((client) => ({ name: client.name, ...feesIn({ ...client, until: [client.until, client.paused].filter(Boolean).sort()[0] }, month) }))
      .filter(({ monthly, once }) => monthly || once);
    return { month, clients: there.length, added: there.filter((client) => client.since >= month).map(({ name }) => name), fees };
  });
}
