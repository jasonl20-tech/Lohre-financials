// API of the accounting pages of one client: its months, the sheets of its accounts, transactions with their categories,
// questions to the client, and reports. The books are read from QuickBooks at that moment, and a category is changed
// there first and only then counts here. Posting the bank is in bank.js, new entries in posting.js, files in documents.js.
import { auditEntry } from './auth.js';
import { endOf, monthOf, shiftMonth, statesOf, today, yearStart } from './books.js';
import { amountOf, refuse } from './clients.js';
import { recategorize } from './entries.js';
import { HttpError, line, lines, readJson } from './http.js';
import { entityNamed, growsByDebit, isChangeable, isYearly, readAccountMonths, readBalance, readBalances, readEntry, readFilesOf, readJournal, readLedger, readTax, readTrade, round, sidesOf, tableOf, totalOf } from './ledger.js';
import { kept, withBooks } from './quickbooks.js';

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
    [`SELECT p.month, p.status, p.summary, p.revenue, p.expenses, p.closed_at, u.name AS closed_by
      FROM portal.periods p LEFT JOIN portal.users u ON u.id = p.closed_by WHERE p.client_id = $1 ORDER BY p.month DESC`, [params.id]],
    [`SELECT month, income, cogs, expenses, other_income, other_expenses, net_income FROM portal.qbo_months WHERE client_id = $1 ORDER BY month DESC`, [params.id]],
    [QUESTIONS, [params.id]],
    ['SELECT realm_id, environment, balances, work FROM portal.qbo_connections WHERE client_id = $1', [params.id]],
  ]);
  return { client, periods, figures, questions, connection: connection || null, today: today() };
}

// ---------- The months ----------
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
export const monthIn = ({ url }, name = 'month') => {
  const month = monthOf(url.searchParams.get(name) || today());
  if (!MONTH.test(month)) throw new HttpError(400);
  return month;
};

/** The files that belong to some transactions, as our list knows them: { 'Purchase/145': [{ id, name, type }] }. */
export async function filesOf({ db, params }, items) {
  const rows = await db.query(
    `SELECT e->>'entity' || '/' || (e->>'id') AS txn, jsonb_agg(jsonb_build_object('id', d.qbo_id, 'name', d.name, 'type', d.type) ORDER BY d.sent_at) AS files
     FROM portal.documents d CROSS JOIN LATERAL jsonb_array_elements(d.entries) e WHERE d.client_id = $1 AND e->>'id' = ANY($2::text[]) GROUP BY 1`,
    [params.id, [...new Set(items.map((item) => item.id).filter(Boolean))]]);
  return Object.fromEntries(rows.map((row) => [row.txn, row.files]));
}
export const txnOf = (item) => `${item.entity || item.type}/${item.id}`;

/**
 * All accounts over the twelve months up to one of them: for income and costs what came together in each month, for
 * the others what stood on them at its end. 
 */
export const accounts = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency }) => {
  return { currency, accounts: chart, ...await readAccountMonths(read, endOf(monthIn(ctx, 'until'))) };
});

/**
 * The sheet of one account for a month: what stood on it before, every entry with debit, credit and the balance after
 * it, and what stands on it in the end. Income and cost accounts start each financial year at zero.
 */
export const sheet = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, multicurrency }) => {
  const month = monthIn(ctx);
  const account = chart.find((entry) => entry.id === ctx.url.searchParams.get('account'));
  if (!account) throw new HttpError(404, 'This account does not exist in QuickBooks.');
  const client = await ctx.db.one('SELECT year_end FROM portal.clients WHERE id = $1', [ctx.params.id]);
  const yearly = isYearly(account.type);
  const from = yearly ? yearStart(month, client.year_end) : month;
  const { items, opening } = await readLedger(read, { accounts: chart, ids: [account.id], from, to: endOf(month), multicurrency });
  const grown = (item) => (item.debit - item.credit) * (growsByDebit(account.type) ? 1 : -1);
  const start = round(yearly ? items.filter((item) => item.date < month).reduce((sum, item) => sum + grown(item), 0)
    : opening[account.id] ?? await readBalance(read, account.id, endOf(shiftMonth(month, -1))));
  let balance = start;
  const entries = items.filter((item) => item.date >= month).map((item) => { balance = round(balance + grown(item)); return { ...item, balance }; });
  return { currency, account, month, from, opening: start, closing: balance, items: entries, files: await filesOf(ctx, entries), accounts: chart };
});

/**
 * Every account in the financial year of a month at once: { from, to, opening: { [account]: what stood on it before,
 * debits positive }, items: [a line on an account, contra: the accounts on the other side of its transaction], files }.
 */
export async function ledger(ctx) {
  const client = await ctx.db.one('SELECT year_end FROM portal.clients WHERE id = $1', [ctx.params.id]);
  const from = yearStart(monthIn(ctx), client?.year_end);
  const data = await kept(ctx, `ledger ${from}`, () => readYear(ctx, from));
  return { ...data, files: await filesOf(ctx, data.items) };
}
const readYear = (ctx, from) => withBooks(ctx, async ({ read, accounts: chart, multicurrency }) => {
  const to = endOf(shiftMonth(from, 11));
  const [{ items, opening }, balances] = await Promise.all([readLedger(read, { accounts: chart, ids: null, from, to, multicurrency, splits: false }), readBalances(read, endOf(shiftMonth(from, -1)))]);
  const transactions = Map.groupBy(items, txnOf);
  const isTax = new Set(chart.filter((account) => account.tax).map((account) => account.id));
  const contraOf = (item) => {
    const others = transactions.get(txnOf(item)).filter((other) => other.account_id !== item.account_id);
    const across = others.filter((other) => (other.debit - other.credit) * (item.debit - item.credit) < 0);
    const ids = [...new Set((across.length ? across : others).map((other) => other.account_id))];
    const named = ids.filter((id) => !isTax.has(id));
    return named.length ? named : ids;
  };
  return {
    from, to,
    opening: Object.fromEntries(chart.filter((account) => !isYearly(account.type)).map((account) => [account.id, round((opening[account.id] ?? balances[account.id] ?? 0) * (growsByDebit(account.type) ? 1 : -1))]).filter(([, value]) => value)),
    items: items.filter((item) => item.debit || item.credit).map((item) => ({ ...Object.fromEntries(['id', 'type', 'entity', 'date', 'number', 'name', 'memo', 'debit', 'credit', 'account', 'account_id'].map((key) => [key, item[key]])), contra: contraOf(item) })),
  };
});

/** One transaction with everything that belongs to it: what it does to which account, and its files. */
export const entry = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, vat }) => {
  const entity = entityNamed(ctx.url.searchParams.get('entity'));
  const id = ctx.url.searchParams.get('id');
  if (!entity || !/^\d{1,20}$/.test(id)) throw new HttpError(400);
  const [found, files, [client]] = await Promise.all([readEntry(read, entity, id), readFilesOf(read, entity, id), statesOf(ctx.db, ctx.params.id)]);
  return {
    entity, id, date: found.TxnDate, due: found.DueDate || null, number: found.DocNumber || null, name: (found.EntityRef || found.VendorRef || found.CustomerRef)?.name || null, memo: found.PrivateNote || null,
    total: totalOf(found), open: Number(found.Balance) || 0, currency: found.CurrencyRef?.value || currency, check: found.PaymentType === 'Check',
    sides: sidesOf(entity, found, chart, vat ? 'VAT' : 'Sales tax'), files, accounts: chart,
    closed: client.months.find((month) => month.month === monthOf(found.TxnDate))?.state === 'closed',
  };
});

// ---------- Transactions ----------
/** Every transaction of a month, each of them once. */
export const transactions = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, multicurrency }) => {
  const month = monthIn(ctx);
  const list = await readJournal(read, chart, month, endOf(month), multicurrency);
  return { currency, accounts: chart, items: list, files: await filesOf(ctx, list) };
});

/** What the company sold or bought in the last twelve months, with its customers or suppliers. */
export const trade = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency }) => {
  const side = ctx.url.searchParams.get('side');
  if (!['sales', 'purchases'].includes(side)) throw new HttpError(400);
  const from = shiftMonth(monthOf(today()), -11);
  return { currency, today: today(), from, ...await readTrade(read, chart, side, from, today()) };
});

/** The statements that put a new account into our copy, so it can be used before QuickBooks is read again. */
export const accountAdded = (ctx, made) => [
  ['UPDATE portal.qbo_connections SET accounts = accounts || $2::jsonb, changed_at = now() WHERE client_id = $1 AND NOT accounts @> $3::jsonb', [ctx.params.id, JSON.stringify([made]), JSON.stringify([{ id: made.id }])]],
  auditEntry(ctx.user.id, 'account_added', ctx.params.id, { account: made.id, name: made.name, type: made.type }),
];
/** The statement that takes a transaction off our copy of the list of those without a category. */
export const sorted = (clientId, id, accountId, month) => [`UPDATE portal.qbo_connections q SET changed_at = now(), work = CASE WHEN jsonb_typeof(q.work->'unsorted') <> 'object' THEN q.work ELSE (
          SELECT jsonb_set(q.work, '{unsorted}', jsonb_build_object('items', found.rest, 'count', greatest(0, (q.work->'unsorted'->>'count')::int - found.gone),
            'months', (q.work->'unsorted'->'months') || jsonb_build_object($4::text, greatest(0, coalesce((q.work->'unsorted'->'months'->>$4::text)::int, 0) - found.gone))))
          FROM (SELECT count(*) FILTER (WHERE i->>'id' = $2 AND i->>'account_id' = $3)::int AS gone, coalesce(jsonb_agg(i) FILTER (WHERE NOT (i->>'id' = $2 AND i->>'account_id' = $3)), '[]') AS rest
            FROM jsonb_array_elements(q.work->'unsorted'->'items') i) found) END
        WHERE q.client_id = $1`, [clientId, id, accountId, month]];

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
      sorted(ctx.params.id, id, from.id, monthOf(transaction.TxnDate)),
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

/** The tax on sales and purchases as a table, with what is to be paid or comes back. */
function taxTable({ sales, purchases }) {
  const plain = (value) => value.toFixed(2);
  const part = (title, side) => (side ? [
    { kind: 'head', level: 0, id: null, cells: [title] }, ...side.rates.map((rate) => ({ kind: 'line', level: 1, id: null, cells: [rate.name || 'Without tax', plain(rate.net), plain(rate.tax)] })),
    { kind: 'total', level: 0, id: null, cells: [`Total ${title.toLowerCase()}`, plain(side.net), plain(side.tax)] },
  ] : []);
  const due = round(sales.tax - (purchases?.tax || 0));
  if (!sales.rates.length && !purchases?.rates.length) return { columns: ['', 'Net', 'Tax'], rows: [] };
  return { columns: ['', 'Net', 'Tax'], rows: [...part('Sales', sales), ...part('Purchases', purchases), { kind: 'total', level: 0, id: null, cells: [due < 0 ? 'To get back' : 'To pay', '', plain(Math.abs(due))] }] };
}

/** One report of QuickBooks for a month, or from the start of the financial year up to the end of that month. */
export const report = (ctx) => withBooks(ctx, async ({ read, accounts: chart, currency, vat }) => {
  const name = ctx.url.searchParams.get('name');
  if (!REPORTS.includes(name) && name !== 'Tax') throw new HttpError(400);
  const month = monthIn(ctx);
  const { year_end: yearEnd } = await ctx.db.one('SELECT year_end FROM portal.clients WHERE id = $1', [ctx.params.id]);
  const wholeYear = ctx.url.searchParams.get('range') === 'year';
  const from = wholeYear ? yearStart(month, yearEnd) : month;
  const to = [endOf(month), today()].sort()[0];
  if (name === 'Tax') return { name, from, to, basis: null, currency, ...taxTable(await readTax(read, chart, from, to, vat)) };
  const query = name.startsWith('Aged') ? { report_date: to } : { start_date: from, end_date: to, ...(name === 'ProfitAndLoss' && wholeYear && ctx.url.searchParams.get('columns') !== 'total' && { summarize_column_by: 'Month' }) };
  return { name, from: name === 'BalanceSheet' || name.startsWith('Aged') ? null : from, to, ...tableOf(await read(`reports/${name}`, query)) };
});
