// API of the accounting pages of one client: its months with their steps, its accounts with their sheets, transactions
// with their categories, questions to the client, and reports. The books are read from QuickBooks at that moment, and
// a category is changed there first and only then counts here. New entries are in posting.js, files in documents.js.
import { auditEntry } from './auth.js';
import { STEPS, endOf, monthOf, shiftMonth, statesOf, today, yearStart } from './books.js';
import { amountOf, refuse } from './clients.js';
import { recategorize } from './entries.js';
import { HttpError, line, lines, readJson } from './http.js';
import { entityNamed, growsByDebit, isChangeable, isYearly, readAccountMonths, readBalance, readEntry, readFilesOf, readLedger, readMoves, readTrade, readUnpaid, readUnsorted, round, sidesOf, tableOf } from './ledger.js';
import { withBooks } from './quickbooks.js';

const MONTH = /^20\d\d-(0[1-9]|1[0-2])-01$/;
// Accounts that QuickBooks itself keeps from invoices, bills and the bank; nobody assigns a transaction to them by hand
export const NOT_A_CATEGORY = ['Bank', 'Credit Card', 'Accounts Receivable', 'Accounts Payable'];

/** One of the client's months, as it was sent. Only months we keep can be worked on. */
async function monthFor({ db, params }, value) {
  const [client] = await statesOf(db, params.id);
  if (!client) throw new HttpError(404);
  const month = client.months.find((entry) => entry.month === value);
  if (!month) refuse('This month is not one of those we keep for this client.');
  return { ...month, client };
}

const QUESTIONS = `SELECT w.txn, w.month, a.created_at AS asked_at, a.body,
    EXISTS (SELECT 1 FROM portal.messages r WHERE r.client_id = w.client_id AND NOT r.from_staff AND r.created_at > a.created_at) AS answered
  FROM portal.txn_questions w JOIN portal.messages a ON a.id = w.message_id WHERE w.client_id = $1 ORDER BY a.created_at`;

/** What all accounting pages of a client share: its months, the figures of each, and what is open. */
export async function accounting({ db, params }) {
  const [client] = await statesOf(db, params.id);
  if (!client) throw new HttpError(404);
  const [periods, figures, questions, [connection]] = await db.batch([
    [`SELECT p.month, p.status, p.steps, p.summary, p.request, p.revenue, p.expenses, p.closed_at, u.name AS closed_by
      FROM portal.periods p LEFT JOIN portal.users u ON u.id = p.closed_by WHERE p.client_id = $1 ORDER BY p.month DESC`, [params.id]],
    [`SELECT month, income, cogs, expenses, other_income, other_expenses, net_income FROM portal.qbo_months WHERE client_id = $1 ORDER BY month DESC`, [params.id]],
    [QUESTIONS, [params.id]],
    ['SELECT realm_id, environment, balances, work FROM portal.qbo_connections WHERE client_id = $1', [params.id]],
  ]);
  return { client, periods, figures, questions, connection: connection || null, today: today() };
}

// ---------- The months ----------
/** Ticks a step of a month, or takes the tick away. The first one starts the month, also for the client's portal. */
export async function stepSave(ctx) {
  const form = await readJson(ctx.request);
  const { month, state } = await monthFor(ctx, form.month);
  if (!STEPS.includes(form.step)) throw new HttpError(400);
  if (state === 'closed') refuse('This month is closed. Open it again first.');
  await ctx.db.batch([
    [`INSERT INTO portal.periods (client_id, month, status, steps, updated_by)
      VALUES ($1, $2::date, 'in_progress', CASE WHEN $4 THEN jsonb_build_object($3::text, jsonb_build_object('at', now(), 'by', $5::text)) ELSE '{}' END, $6)
      ON CONFLICT (client_id, month) DO UPDATE SET status = 'in_progress', updated_at = now(), updated_by = EXCLUDED.updated_by,
        steps = CASE WHEN $4 THEN periods.steps || EXCLUDED.steps ELSE periods.steps - $3::text END`,
      [ctx.params.id, month, form.step, form.done === true, ctx.user.name, ctx.user.id]],
    // The client sees how far the month is
    [`UPDATE portal.periods SET progress = round(100.0 * (SELECT count(*) FROM jsonb_object_keys(steps)) / $3::int) WHERE client_id = $1 AND month = $2::date`, [ctx.params.id, month, STEPS.length]],
  ]);
  return { ok: true };
}

/** What we still need from the client for a month. It stands in the portal until the month is closed. */
export async function requestSave(ctx) {
  const form = await readJson(ctx.request);
  const { month, state } = await monthFor(ctx, form.month);
  const request = line(form.request);
  if (request.length > 240) refuse('The request is too long (maximum 240 characters).');
  if (state === 'closed') refuse('This month is closed. Open it again first.');
  await ctx.db.query(
    `INSERT INTO portal.periods (client_id, month, status, request, updated_by) VALUES ($1, $2::date, 'in_progress', $3, $4)
     ON CONFLICT (client_id, month) DO UPDATE SET request = EXCLUDED.request, updated_at = now(), updated_by = EXCLUDED.updated_by`,
    [ctx.params.id, month, request || null, ctx.user.id]);
  return { ok: true };
}

/** Closes a month: its figures are fixed and shown to the client in the portal, together with a short summary. */
export async function monthClose(ctx) {
  const form = await readJson(ctx.request);
  const { month, state } = await monthFor(ctx, form.month);
  const summary = line(form.summary);
  if (state === 'running') refuse('This month is not over yet.');
  if (summary.length > 160) refuse('The summary is too long (maximum 160 characters).');
  const revenue = amountOf(form.revenue);
  const expenses = amountOf(form.expenses);
  await ctx.db.batch([
    [`INSERT INTO portal.periods (client_id, month, status, summary, progress, revenue, expenses, updated_by, closed_at, closed_by, figures)
      VALUES ($1, $2::date, 'closed', $3, 100, $4, $5, $6, now(), $6,
        (SELECT jsonb_build_object('income', income + other_income, 'net_income', net_income) FROM portal.qbo_months WHERE client_id = $1 AND month = $2::date))
      ON CONFLICT (client_id, month) DO UPDATE SET status = 'closed', summary = EXCLUDED.summary, progress = 100, request = NULL, revenue = EXCLUDED.revenue, expenses = EXCLUDED.expenses,
        updated_at = now(), updated_by = EXCLUDED.updated_by, closed_at = now(), closed_by = EXCLUDED.closed_by, figures = EXCLUDED.figures`,
      [ctx.params.id, month, summary || null, revenue, expenses, ctx.user.id]],
    ['DELETE FROM portal.txn_questions WHERE client_id = $1 AND month = $2::date', [ctx.params.id, month]],
    auditEntry(ctx.user.id, 'month_closed', ctx.params.id, { month }),
  ]);
  return { ok: true };
}

export async function monthOpen(ctx) {
  const { month } = await readJson(ctx.request);
  if (!MONTH.test(month)) throw new HttpError(400);
  const period = await ctx.db.one(`UPDATE portal.periods SET status = 'in_progress', closed_at = NULL, closed_by = NULL, figures = NULL, updated_at = now(), updated_by = $3
    WHERE client_id = $1 AND month = $2::date AND status = 'closed' RETURNING month`, [ctx.params.id, month, ctx.user.id]);
  if (!period) throw new HttpError(404);
  await ctx.db.query(...auditEntry(ctx.user.id, 'month_opened', ctx.params.id, { month }));
  return { ok: true };
}

// ---------- Accounts and their sheets ----------
const monthIn = ({ url }, name = 'month') => {
  const month = monthOf(url.searchParams.get(name) || today());
  if (!MONTH.test(month)) throw new HttpError(400);
  return month;
};

/** The files that belong to some transactions, as our list knows them: { 'Purchase/145': [{ id, name, type }] }. */
async function filesOf({ db, params }, items) {
  const rows = await db.query(
    `SELECT e->>'entity' || '/' || (e->>'id') AS txn, jsonb_agg(jsonb_build_object('id', d.qbo_id, 'name', d.name, 'type', d.type) ORDER BY d.sent_at) AS files
     FROM portal.documents d CROSS JOIN LATERAL jsonb_array_elements(d.entries) e WHERE d.client_id = $1 AND e->>'id' = ANY($2::text[]) GROUP BY 1`,
    [params.id, [...new Set(items.map((item) => item.id).filter(Boolean))]]);
  return Object.fromEntries(rows.map((row) => [row.txn, row.files]));
}
const txnOf = (item) => `${item.entity || item.type}/${item.id}`;

/**
 * All accounts over the twelve months up to one of them: for income and costs what came together in each month, for
 * the others what stood on them at its end. With the balances on the bank's statements that were entered.
 */
export const accounts = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency }) => {
  const [figures, statements] = await Promise.all([
    readAccountMonths(read, endOf(monthIn(ctx, 'until'))),
    ctx.db.query('SELECT account_id, month, balance FROM portal.statements WHERE client_id = $1', [ctx.params.id]),
  ]);
  return { currency, accounts: chart, statements, ...figures };
});

/**
 * The sheet of one account for a month: what stood on it before, every entry with debit, credit and the balance after
 * it, and what stands on it in the end. Income and cost accounts start each financial year at zero.
 */
export const sheet = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, multicurrency }) => {
  const month = monthIn(ctx);
  const account = chart.find((entry) => entry.id === ctx.url.searchParams.get('account'));
  if (!account) throw new HttpError(404, 'This account does not exist in QuickBooks.');
  const [[client], [statement], statements] = await ctx.db.batch([
    ['SELECT year_end FROM portal.clients WHERE id = $1', [ctx.params.id]],
    ['SELECT s.balance, s.saved_at, u.name AS saved_by FROM portal.statements s LEFT JOIN portal.users u ON u.id = s.saved_by WHERE s.client_id = $1 AND s.account_id = $2 AND s.month = $3::date', [ctx.params.id, account.id, month]],
    ['SELECT qbo_id AS id, name, type FROM portal.documents WHERE client_id = $1 AND account_id = $2 AND month = $3::date ORDER BY sent_at', [ctx.params.id, account.id, month]],
  ]);
  const yearly = isYearly(account.type);
  const from = yearly ? yearStart(month, client.year_end) : month;
  const { items, opening } = await readLedger(read, { accounts: chart, ids: [account.id], from, to: endOf(month), multicurrency });
  const grown = (item) => (item.debit - item.credit) * (growsByDebit(account.type) ? 1 : -1);
  const start = round(yearly ? items.filter((item) => item.date < month).reduce((sum, item) => sum + grown(item), 0)
    : opening[account.id] ?? await readBalance(read, account.id, endOf(shiftMonth(month, -1))));
  let balance = start;
  const entries = items.filter((item) => item.date >= month).map((item) => { balance = round(balance + grown(item)); return { ...item, balance }; });
  return { currency, account, month, from, opening: start, closing: balance, items: entries, files: await filesOf(ctx, entries), statement: statement || null, statements, accounts: chart };
});

/** One transaction with everything that belongs to it: what it does to which account, and its files. */
export const entry = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, vat }) => {
  const entity = entityNamed(ctx.url.searchParams.get('entity'));
  const id = ctx.url.searchParams.get('id');
  if (!entity || !/^\d{1,20}$/.test(id)) throw new HttpError(400);
  const [found, files, [client]] = await Promise.all([readEntry(read, entity, id), readFilesOf(read, entity, id), statesOf(ctx.db, ctx.params.id)]);
  return {
    entity, id, date: found.TxnDate, due: found.DueDate || null, number: found.DocNumber || null, name: (found.EntityRef || found.VendorRef || found.CustomerRef)?.name || null, memo: found.PrivateNote || null,
    total: Number(found.TotalAmt ?? found.Amount) || 0, open: Number(found.Balance) || 0, currency: found.CurrencyRef?.value || currency, check: found.PaymentType === 'Check',
    sides: sidesOf(entity, found, chart, vat ? 'VAT' : 'Sales tax'), files, accounts: chart,
    closed: client.months.find((month) => month.month === monthOf(found.TxnDate))?.state === 'closed',
  };
});

// ---------- Transactions ----------
/** Every transaction of a month that touches a bank, a card, the customers or the suppliers, each of them once. */
export const transactions = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, multicurrency }) => {
  const month = monthIn(ctx);
  const ids = NOT_A_CATEGORY.flatMap((type) => chart.filter((account) => account.type === type).map((account) => account.id));
  const { items } = await readLedger(read, { accounts: chart, ids, from: month, to: endOf(month), multicurrency });
  const list = [...new Map(items.reverse().map((item) => [txnOf(item), item])).values()];
  return { currency, items: list, files: await filesOf(ctx, list) };
});

/** The invoices and bills that are open today, the longest due first. */
export const unpaid = (ctx) => withBooks(ctx, async ({ read, currency }) => {
  const [invoices, bills] = await Promise.all(['Invoice', 'Bill'].map((entity) => readUnpaid(read, entity, today())));
  return { currency, today: today(), invoices, bills };
});

/** What the company sold or bought in the last twelve months, with its customers or suppliers. */
export const trade = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency }) => {
  const side = ctx.url.searchParams.get('side');
  if (!['sales', 'purchases'].includes(side)) throw new HttpError(400);
  const from = shiftMonth(monthOf(today()), -11);
  return { currency, today: today(), from, ...await readTrade(read, chart, side, from, today()) };
});

/** What QuickBooks says about the steps of a month: how much of the bank is reconciled, and which payments have a document. */
export const check = (ctx) => withBooks(ctx, async ({ read, accounts: chart, multicurrency }) => {
  const month = monthIn(ctx);
  const moves = await readMoves(read, chart, month, endOf(month), multicurrency);
  const payments = [...new Map(moves.filter((item) => item.entity === 'Purchase' && item.amount < 0).map((item) => [txnOf(item), item])).keys()];
  const files = await filesOf(ctx, moves);
  return { moves: moves.length, reconciled: moves.filter((item) => item.reconciled).length, payments: payments.length, documented: payments.filter((txn) => files[txn]).length };
});

/** What a transaction is recognised by: the name, or the words at the start of the bank's text. */
const keyOf = (item) => (item.name || (item.memo || '').replace(/[^\p{L} ]/gu, ' ').trim().split(/\s+/).slice(0, 2).join(' ')).toLowerCase();

/**
 * All transactions without a category, and for each the category that similar ones were given in the last six months:
 * { [id]: { account, name, count } }.
 */
export const unsorted = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, multicurrency }) => {
  const now = today();
  const client = await ctx.db.one('SELECT books_from FROM portal.clients WHERE id = $1', [ctx.params.id]);
  const from = [client.books_from, shiftMonth(monthOf(now), -11)].sort().at(-1);
  const [{ items }, earlier] = await Promise.all([
    from > now ? { items: [] } : readUnsorted(read, chart, from, now, multicurrency),
    readMoves(read, chart, shiftMonth(monthOf(now), -6), now, multicurrency),
  ]);
  const parked = new Set(items.map((item) => item.account_id));
  const used = {};
  for (const item of earlier) {
    const key = keyOf(item);
    if (!key || !item.category_id || parked.has(item.category_id)) continue;
    used[key] ||= {};
    used[key][item.category_id] = (used[key][item.category_id] || 0) + 1;
  }
  const suggestions = {};
  for (const item of items) {
    const [best] = Object.entries(used[keyOf(item)] || {}).sort((a, b) => b[1] - a[1]);
    const account = best && chart.find((known) => known.id === best[0] && !known.inactive);
    if (account) suggestions[item.id] = { account: account.id, name: account.name, count: best[1] };
  }
  return { currency, from, accounts: chart, items, suggestions, files: await filesOf(ctx, items) };
});

/**
 * Gives a transaction another category, in QuickBooks. form: { entity, id, from, to, lines }, from and to are accounts.
 * The answer says which lines were moved, so the same call can take it back.
 */
export async function categorySave(ctx) {
  const form = await readJson(ctx.request);
  const entity = entityNamed(form.entity);
  const id = String(form.id);
  if (!isChangeable(entity) || !/^\d{1,20}$/.test(id)) refuse('This kind of transaction can only be changed in QuickBooks itself.');
  return withBooks(ctx, async ({ read, write, accounts: chart, currency }) => {
    const [from, to] = [form.from, form.to].map((wanted) => chart.find((account) => account.id === String(wanted) && !NOT_A_CATEGORY.includes(account.type)));
    if (!from || !to || to.inactive) refuse('Please choose a category from the list.');
    const [client] = await statesOf(ctx.db, ctx.params.id);
    const { transaction, lines: moved } = await recategorize({ read, write }, { entity, id, from: from.id, to: to.id, lines: Array.isArray(form.lines) ? form.lines.map(String) : null }, ({ TxnDate: date }) => {
      const month = client.months.find((entry) => entry.month === monthOf(date));
      if (month?.state === 'closed') refuse('The month of this transaction is closed. Open it again first.');
    });
    const name = (transaction.EntityRef || transaction.VendorRef)?.name || transaction.PrivateNote || entity;
    await ctx.db.batch([
      // The count of our copy follows at once; everything else is read anew with the next look at QuickBooks
      [`UPDATE portal.qbo_connections q SET changed_at = now(), work = CASE WHEN jsonb_typeof(q.work->'unsorted') <> 'object' THEN q.work ELSE (
          SELECT jsonb_set(q.work, '{unsorted}', jsonb_build_object('items', found.rest, 'count', greatest(0, (q.work->'unsorted'->>'count')::int - found.gone),
            'months', (q.work->'unsorted'->'months') || jsonb_build_object($4::text, greatest(0, coalesce((q.work->'unsorted'->'months'->>$4::text)::int, 0) - found.gone))))
          FROM (SELECT count(*) FILTER (WHERE i->>'id' = $2 AND i->>'account_id' = $3)::int AS gone, coalesce(jsonb_agg(i) FILTER (WHERE NOT (i->>'id' = $2 AND i->>'account_id' = $3)), '[]') AS rest
            FROM jsonb_array_elements(q.work->'unsorted'->'items') i) found) END
        WHERE q.client_id = $1`, [ctx.params.id, id, from.id, monthOf(transaction.TxnDate)]],
      ['DELETE FROM portal.txn_questions WHERE client_id = $1 AND txn = $2', [ctx.params.id, `${entity}/${id}`]],
      auditEntry(ctx.user.id, 'category_set', ctx.params.id, { txn: `${entity}/${id}`, name: String(name).slice(0, 120), date: transaction.TxnDate, currency, from: from.name, to: to.name }),
    ]);
    return { from: from.id, to: to.id, name: to.name, lines: moved };
  });
}

/** Asks the client about a transaction. The question is a message in the conversation, and the transaction waits for the answer. */
export async function questionAsk(ctx) {
  const form = await readJson(ctx.request);
  const body = lines(form.text);
  const entity = entityNamed(form.entity) || line(form.entity);
  if (!body) refuse('Please write a question first.');
  if (body.length > 4000) refuse('The question is too long (maximum 4,000 characters).');
  if (!/^\d{1,20}$/.test(String(form.id)) || !/^20\d\d-\d\d-\d\d$/.test(String(form.date)) || !entity || entity.length > 40) throw new HttpError(400);
  if (!await ctx.db.one('SELECT id FROM portal.clients WHERE id = $1 AND archived_at IS NULL', [ctx.params.id])) throw new HttpError(404);
  const message = crypto.randomUUID();
  await ctx.db.batch([
    ['INSERT INTO portal.messages (id, client_id, author_id, from_staff, body) VALUES ($1, $2, $3, true, $4)', [message, ctx.params.id, ctx.user.id, body]],
    [`INSERT INTO portal.txn_questions (client_id, txn, month, message_id) VALUES ($1, $2, $3::date, $4)
      ON CONFLICT (client_id, txn) DO UPDATE SET message_id = EXCLUDED.message_id`, [ctx.params.id, `${entity}/${form.id}`, monthOf(form.date), message]],
  ]);
  return { ok: true };
}

/** A question that needs no answer any more. The message stays in the conversation. */
export async function questionDone(ctx) {
  const { txn } = await readJson(ctx.request);
  await ctx.db.query('DELETE FROM portal.txn_questions WHERE client_id = $1 AND txn = $2', [ctx.params.id, String(txn)]);
  return { ok: true };
}

// ---------- Reports ----------
const REPORTS = ['ProfitAndLoss', 'BalanceSheet', 'CashFlow', 'TrialBalance', 'AgedReceivables', 'AgedPayables', 'CustomerSales', 'VendorExpenses'];

/** One report of QuickBooks for a month, or from the start of the financial year up to the end of that month. */
export const report = (ctx) => withBooks(ctx, async ({ read }) => {
  const name = ctx.url.searchParams.get('name');
  if (!REPORTS.includes(name)) throw new HttpError(400);
  const month = monthIn(ctx);
  const { year_end: yearEnd } = await ctx.db.one('SELECT year_end FROM portal.clients WHERE id = $1', [ctx.params.id]);
  const wholeYear = ctx.url.searchParams.get('range') === 'year';
  const from = wholeYear ? yearStart(month, yearEnd) : month;
  const to = [endOf(month), today()].sort()[0];
  const query = name.startsWith('Aged') ? { report_date: to } : { start_date: from, end_date: to, ...(name === 'ProfitAndLoss' && wholeYear && { summarize_column_by: 'Month' }) };
  return { name, from: name === 'BalanceSheet' || name.startsWith('Aged') ? null : from, to, ...tableOf(await read(`reports/${name}`, query)) };
});
