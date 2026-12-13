// API for posting the bank: every line of a bank or card account gets the account on its other side. A line is either a
// transaction that QuickBooks took from the bank and left without a category, or a line of a statement that was imported
// here, because Intuit gives nobody the list "For review". Posting writes it into QuickBooks at once.
import { NOT_A_CATEGORY, filesOf, monthIn, sorted, txnOf } from './accounting.js';
import { auditEntry } from './auth.js';
import { endOf, monthOf, shiftMonth, statesOf, today } from './books.js';
import { refuse } from './clients.js';
import { assign, linesIn, netOf } from './entries.js';
import { HttpError, UUID, line, readJson } from './http.js';
import { growsByDebit, isParked, readBalance, readLedger, readMoves, readNames, readTaxes, readUnpaid, round } from './ledger.js';
import { enter } from './posting.js';
import { withBooks } from './quickbooks.js';

const isMoney = (account) => ['Bank', 'Credit Card'].includes(account?.type);
const moneyAccount = (chart, id) => { const found = chart.find((account) => account.id === String(id)); return isMoney(found) ? found : refuse('Please choose a bank or card account.'); };
// What can be posted and corrected here. Everything else on a bank account, such as the payment of an invoice, has its own form.
const POSTABLE = ['Purchase', 'Deposit'];

// ---------- What lines of before say about a new one ----------
const plain = (text) => ` ${String(text || '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim()} `;
/** What a transaction is recognised by: the name, or the words at the start of the bank's text. */
const keyOf = (item) => (item.name ? plain(item.name) : ` ${plain((item.memo || '').replace(/\d+/g, ' ')).trim().split(' ').slice(0, 2).join(' ')} `);
const mostOf = (counts) => Object.entries(counts || {}).sort((a, b) => b[1] - a[1])[0];
const count = (counts, key) => { counts[key] = (counts[key] || 0) + 1; };

/** suggest(item): the account that similar lines were posted to in the last six months, { account, count }. */
function learn(earlier, chart) {
  const usable = new Set(chart.filter((account) => !account.inactive && !isParked(account) && !NOT_A_CATEGORY.includes(account.type)).map((account) => account.id));
  const used = new Map();
  for (const item of earlier) {
    const key = keyOf(item);
    if (key.trim().length < 3 || !usable.has(item.category_id)) continue;
    if (!used.has(key)) used.set(key, {});
    count(used.get(key), item.category_id);
  }
  const keys = [...used.keys()].sort((a, b) => b.length - a.length);
  return (item) => {
    const words = plain(`${item.name || ''} ${item.memo || ''}`);
    const best = mostOf(used.get(keyOf(item)) || used.get(keys.find((key) => words.includes(key))));
    return best ? { account: best[0], count: best[1] } : null;
  };
}

/** The VAT code each account was used with most in the last six months: { [account]: code }. */
async function usualTaxes(read) {
  const from = shiftMonth(monthOf(today()), -6);
  const used = {};
  await Promise.all(POSTABLE.map(async (entity) => {
    const rows = (await read('query', { query: `select * from ${entity} where TxnDate >= '${from}' and TxnDate <= '${today()}' maxresults 1000` })).QueryResponse?.[entity] || [];
    for (const detail of rows.flatMap((row) => row.Line || []).map((row) => row[row.DetailType])) if (detail?.AccountRef && detail.TaxCodeRef) count(used[detail.AccountRef.value] ||= {}, detail.TaxCodeRef.value);
  }));
  return Object.fromEntries(Object.entries(used).map(([account, codes]) => [account, mostOf(codes)[0]]));
}

// ---------- The page ----------
/** A bank or card account for a month: what is to be posted (open), what is posted, and all that can be chosen for it. */
export const bank = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, multicurrency, vat }) => {
  const month = monthIn(ctx);
  const account = moneyAccount(chart, ctx.url.searchParams.get('account'));
  const [{ items, opening }, earlier, taxes, usual, imported] = await Promise.all([
    readLedger(read, { accounts: chart, ids: [account.id], from: month, to: endOf(month), multicurrency }),
    readMoves(read, chart, shiftMonth(monthOf(today()), -6), today(), multicurrency),
    vat ? readTaxes(read) : [], vat ? usualTaxes(read) : {},
    ctx.db.query(`SELECT id AS line, date, text AS memo, amount FROM portal.bank_lines WHERE client_id = $1 AND account_id = $2 AND txn IS NULL AND date BETWEEN $3::date AND $4::date ORDER BY date, added_at, key`, [ctx.params.id, account.id, month, endOf(month)]),
  ]);
  // A line of a statement can pay an invoice or a bill, and belongs to a supplier or customer we may know
  const [invoices, bills, vendors, customers] = imported.length ? await Promise.all([readUnpaid(read, 'Invoice', today()), readUnpaid(read, 'Bill', today()), readNames(read, 'Vendor'), readNames(read, 'Customer')]) : [];
  const suggest = learn(earlier, chart);
  const parked = new Map(chart.filter(isParked).map((entry) => [entry.id, entry.name]));
  const isOpen = (item) => parked.has(item.category_id) || item.categories?.some((name) => [...parked.values()].includes(name));
  const personIn = (item) => {
    const words = plain(item.memo);
    const found = (item.amount < 0 ? vendors : customers).filter((person) => plain(person.name).trim().length > 2 && words.includes(plain(person.name))).sort((a, b) => b.name.length - a.name.length)[0];
    return found ? { name: found.name, person: found.id } : {};
  };
  const open = [
    ...items.filter(isOpen).map((item) => ({ ...item, postable: POSTABLE.includes(item.entity) && parked.has(item.category_id) })),
    ...imported.map((item) => { const own = { ...item, amount: Number(item.amount), postable: true }; return { ...own, ...personIn(own) }; }),
  ].map((item) => ({ ...item, suggestion: suggest(item) })).sort((a, b) => a.date.localeCompare(b.date));
  const start = opening[account.id] ?? await readBalance(read, account.id, endOf(shiftMonth(month, -1)));
  const sign = growsByDebit(account.type) ? 1 : -1;
  return {
    currency, account, accounts: chart, vat, taxes, usual, open, posted: items.filter((item) => !isOpen(item)).reverse(), files: await filesOf(ctx, items),
    invoices: invoices?.items || [], bills: bills?.items || [], closing: round(items.reduce((sum, item) => sum + (item.debit - item.credit) * sign, start)),
  };
});

// ---------- Posting ----------
/**
 * Posts a line, or posts it anew with other accounts. form: { line } for a line of a statement or { entity, id } for a
 * transaction in QuickBooks, account (the bank account), lines: [{ account, tax, amount }] with the tax in the amounts, or
 * target: { kind: 'invoice' or 'bill', id } for what is paid with it. request: see enter() in posting.js.
 */
export async function post(ctx) {
  const form = await readJson(ctx.request);
  return form.line ? postLine(ctx, form) : postAgain(ctx, form);
}

async function postLine(ctx, form) {
  if (!UUID.test(form.line)) throw new HttpError(400);
  const row = await ctx.db.one('SELECT id, account_id, date, text, amount, txn FROM portal.bank_lines WHERE id = $1 AND client_id = $2', [form.line, ctx.params.id]);
  if (!row) throw new HttpError(404, 'This line was removed.');
  if (row.txn) refuse('This line is posted already.');
  const chart = (await ctx.db.one('SELECT accounts FROM portal.qbo_connections WHERE client_id = $1', [ctx.params.id]))?.accounts || [];
  const own = moneyAccount(chart, row.account_id);
  const total = Math.abs(Number(row.amount));
  const isOut = Number(row.amount) < 0;
  const given = Array.isArray(form.lines) ? form.lines : [];
  const entry = { request: form.request, date: row.date, memo: row.text, account: own.id, document: form.document };
  const other = given.length === 1 && chart.find((account) => account.id === String(given[0].account));
  if (form.target) {
    if (isOut !== (form.target.kind === 'bill')) refuse('This does not fit the direction of the money.');
    Object.assign(entry, { kind: isOut ? 'paid' : 'received', target: form.target.id, amount: total.toFixed(2) });
  } else if (isMoney(other)) {
    Object.assign(entry, { kind: 'transfer', account: isOut ? own.id : other.id, to: isOut ? other.id : own.id, lines: [{ amount: total.toFixed(2) }] });
  } else {
    if (round(given.reduce((sum, part) => sum + Number(part.amount), 0)) !== total) refuse(`The parts must add up to ${total.toFixed(2)}.`);
    // Money that comes back on a card lowers the costs there; on a bank account it is money in
    const isCard = own.type === 'Credit Card';
    Object.assign(entry, { kind: isOut || isCard ? 'expense' : 'deposit', back: !isOut && isCard, name: form.person && (isOut || !isCard) ? { id: String(form.person) } : undefined, lines: given.map((part) => ({ ...part, text: row.text })) });
  }
  const made = await enter(ctx, entry);
  await ctx.db.query('UPDATE portal.bank_lines SET txn = $3 WHERE id = $1 AND client_id = $2', [row.id, ctx.params.id, `${made.entity}/${made.id}`]);
  return { entity: made.entity, id: made.id, total: made.total, expected: total };
}

async function postAgain(ctx, form) {
  const id = String(form.id);
  if (!POSTABLE.includes(form.entity) || !/^\d{1,20}$/.test(id)) refuse('This kind of transaction can only be changed in QuickBooks itself.');
  const given = Array.isArray(form.lines) ? form.lines.slice(0, 50) : [];
  return withBooks(ctx, async ({ read, write, accounts: chart, currency, vat }) => {
    const [taxes, [client]] = await Promise.all([vat ? readTaxes(read) : [], statesOf(ctx.db, ctx.params.id)]);
    const side = form.entity === 'Deposit' ? 'sales' : 'purchases';
    const rateOf = (code) => taxes.find((tax) => tax.id === String(code))?.[side];
    const nameOf = (lines) => [...new Set(lines.map((part) => chart.find((account) => account.id === part.account)?.name))].join(', ');
    let before;
    const transaction = await assign({ read, write }, { entity: form.entity, id, vat }, (found) => {
      if (client.months.find((month) => month.month === monthOf(found.TxnDate))?.state === 'closed') refuse('The month of this transaction is closed. Open it again first.');
      before = { total: Number(found.TotalAmt), lines: linesIn(found, rateOf) || refuse('This transaction has products or payments on it and can only be changed in QuickBooks itself.') };
      const lines = given.map((part) => {
        const account = chart.find((entry) => entry.id === String(part.account) && !entry.inactive && !NOT_A_CATEGORY.includes(entry.type)) || refuse('Please choose the contra account from the list.');
        // Only taking a posting back may leave the code empty, where there was none before
        if (vat && !taxes.some((tax) => tax.id === String(part.tax)) && !isParked(account)) refuse('Please choose the VAT code.');
        const amount = Number(part.amount);
        if (!amount || round(amount) !== amount) refuse('Please enter every amount as a plain number, for example 84.20.');
        return { account: account.id, tax: part.tax, amount: netOf(amount, rateOf(part.tax)) };
      });
      if (!lines.length || Math.abs(round(given.reduce((sum, part) => sum + Number(part.amount), 0) - before.total)) > (given.length > 1 && vat ? 0.02 : 0)) refuse(`The parts must add up to ${before.total.toFixed(2)}.`);
      return lines;
    });
    const name = (transaction.EntityRef || transaction.Line?.[0]?.DepositLineDetail?.Entity)?.name || transaction.PrivateNote || form.entity;
    await ctx.db.batch([
      ...[...new Set(before.lines.map((part) => part.account))].map((account) => sorted(ctx.params.id, id, account, monthOf(transaction.TxnDate))),
      ['DELETE FROM portal.txn_questions WHERE client_id = $1 AND txn = $2', [ctx.params.id, `${form.entity}/${id}`]],
      auditEntry(ctx.user.id, 'category_set', ctx.params.id, { txn: `${form.entity}/${id}`, name: String(name).slice(0, 120), date: transaction.TxnDate, currency, from: nameOf(before.lines), to: nameOf(given.map((part) => ({ account: String(part.account) }))) }),
    ]);
    return { entity: form.entity, id, total: Number(transaction.TotalAmt), expected: before.total, before: before.lines };
  });
}

// ---------- Statements of the bank ----------
const DAY = 86_400_000;
const isDate = (value) => /^20\d\d-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value));
const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY;
const NEAR = 4; // days between the bank's date and the one in the books

/**
 * Takes over the lines of a statement. form: { account, lines: [{ date, text, amount }] }, amount negative when money went
 * out. Lines that are in the books already are recognised by amount and date and need no posting.
 * Returns { import, added, found (in the books already), known (imported before), closed (in a closed month) }.
 */
export async function linesAdd(ctx) {
  const form = await readJson(ctx.request, 2 * 1024 * 1024);
  const given = Array.isArray(form.lines) ? form.lines : [];
  if (!given.length) refuse('There are no lines in this file.');
  if (given.length > 3000) refuse('This file has more than 3,000 lines. Please import shorter periods.');
  const seen = {};
  const all = given.map((row) => {
    const own = { date: String(row.date), text: line(row.text).slice(0, 500) || 'Without a text', amount: round(Number(row.amount)) };
    if (!isDate(own.date) || own.date > today() || !own.amount || Math.abs(own.amount) >= 1e11) refuse(`This line cannot be read: ${[row.date, row.text, row.amount].join(', ').slice(0, 120)}`);
    const key = `${own.date}|${own.amount.toFixed(2)}|${own.text.toLowerCase()}`;
    count(seen, key); // the same payment twice on a day is two lines
    return { ...own, key: `${key}|${seen[key]}` };
  });
  const dates = all.map((row) => row.date).sort();
  if (days(dates[0], dates.at(-1)) > 400) refuse('This file covers more than a year. Please import shorter periods.');
  return withBooks(ctx, async ({ read, accounts: chart, multicurrency }) => {
    const account = moneyAccount(chart, form.account);
    const shift = (date, by) => new Date(Date.parse(date) + by * DAY).toISOString().slice(0, 10);
    const [{ items }, old, [client]] = await Promise.all([
      readLedger(read, { accounts: chart, ids: [account.id], from: shift(dates[0], -NEAR), to: shift(dates.at(-1), NEAR), multicurrency }),
      ctx.db.query('SELECT key, txn FROM portal.bank_lines WHERE client_id = $1 AND account_id = $2', [ctx.params.id, account.id]),
      statesOf(ctx.db, ctx.params.id),
    ]);
    const known = new Set(old.map((row) => row.key));
    const taken = new Set(old.map((row) => row.txn).filter(Boolean));
    const closed = new Set(client.months.filter((month) => month.state === 'closed').map((month) => month.month));
    const fresh = all.filter((row) => !known.has(row.key));
    const rows = fresh.filter((row) => !closed.has(monthOf(row.date)));
    for (const row of rows) {
      const [match] = items.filter((item) => round(item.amount) === row.amount && days(item.date, row.date) <= NEAR && !taken.has(txnOf(item))).sort((a, b) => days(a.date, row.date) - days(b.date, row.date));
      if (match) { row.txn = txnOf(match); taken.add(row.txn); }
    }
    const id = crypto.randomUUID();
    const found = rows.filter((row) => row.txn).length;
    if (rows.length) await ctx.db.batch([
      [`INSERT INTO portal.bank_lines (client_id, account_id, date, text, amount, key, import, txn, added_by)
        SELECT $1, $2, r.date, r.text, r.amount, r.key, $3, r.txn, $4 FROM jsonb_to_recordset($5::jsonb) AS r (date date, text text, amount numeric, key text, txn text) ON CONFLICT DO NOTHING`,
        [ctx.params.id, account.id, id, ctx.user.id, JSON.stringify(rows)]],
      auditEntry(ctx.user.id, 'statement_imported', ctx.params.id, { account: account.name, lines: rows.length, from: dates[0], to: dates.at(-1) }),
    ]);
    return { import: id, added: rows.length - found, found, known: all.length - fresh.length, closed: fresh.length - rows.length, first: monthOf((rows.find((row) => !row.txn) || rows[0] || all[0]).date) };
  });
}

/** Removes a line that is not to be posted (line), or everything of an import that was not posted yet (import). */
export async function linesRemove(ctx) {
  const form = await readJson(ctx.request);
  if (!UUID.test(form.line || form.import)) throw new HttpError(400);
  await ctx.db.query(...(form.line ? ['DELETE FROM portal.bank_lines WHERE client_id = $1 AND id = $2 AND txn IS NULL', [ctx.params.id, form.line]]
    // Lines that were only recognised go too; those posted here stay
    : [`DELETE FROM portal.bank_lines b WHERE b.client_id = $1 AND b.import = $2
        AND NOT EXISTS (SELECT 1 FROM portal.audit_log a WHERE a.client_id = b.client_id AND a.action = 'entry_added' AND a.detail->>'txn' = b.txn)`, [ctx.params.id, form.import]]));
  return { ok: true };
}
