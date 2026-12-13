// How the firm stands with its clients: which months of their books are closed, open or overdue, what there is to
// do next, and what a client still owes us an answer to. Used by the client list, the record of a client, the
// accounting pages and the overview, so all of them always say the same.

const DAY = 86_400_000;
const iso = (time) => new Date(time).toISOString().slice(0, 10);
export const today = () => iso(Date.now());
/** '2026-11-30' becomes '2026-11-01'. */
export const monthOf = (date) => `${String(date).slice(0, 7)}-01`;
/** The first day of the month that lies a number of months after (or before) another one. */
export const shiftMonth = (month, by) => { const [year, number] = month.split('-').map(Number); return iso(Date.UTC(year, number - 1 + by, 1)); };
export const endOf = (month) => iso(Date.parse(shiftMonth(month, 1)) - DAY);

/** The first day of the financial year a month lies in. yearEnd: the month the year ends in, 1 to 12. */
export function yearStart(month, yearEnd) {
  const start = ((yearEnd || 12) % 12) + 1;
  const [year, number] = month.split('-').map(Number);
  return `${number < start ? year - 1 : year}-${String(start).padStart(2, '0')}-01`;
}

/** What is done before a month is closed: the routine our website describes in its month-end close checklist. */
export const STEPS = ['bank', 'receipts', 'reconciled', 'categories', 'invoices', 'bills', 'tax', 'entries', 'reports'];

/** Whether the firm keeps the monthly books of this client. Without any agreed service it is assumed. */
const keepsBooks = (client) => !client.archived && client.stage !== 'paused' && (!client.services.length || client.services.includes('accounting'));

/**
 * The months from the first one we keep to the current one, the latest first: [{ month, state, due, steps }].
 *   closed    by us, or by the closing date in QuickBooks
 *   overdue   the day until which it should be closed has passed
 *   open      the month is over, but not closed yet
 *   running   the current month
 * steps: how many of the steps are ticked.
 */
export function booksOf(client, now = today()) {
  if (!keepsBooks(client)) return [];
  const closed = new Set(client.closed_months);
  const months = [];
  for (let month = monthOf(now); month >= client.books_from && months.length < 60; month = shiftMonth(month, -1)) {
    const due = shiftMonth(month, 1).slice(0, 8) + String(client.books_due_day).padStart(2, '0');
    const isClosed = closed.has(month) || (client.closed_through || '') >= endOf(month);
    months.push({ month, due, state: isClosed ? 'closed' : endOf(month) >= now ? 'running' : due < now ? 'overdue' : 'open', steps: client.started[month] || 0 });
  }
  return months;
}

/** In short: how many months wait to be closed, which one is first, and how the last finished month stands. */
function summaryOf(months) {
  const waiting = months.filter((month) => month.state === 'open' || month.state === 'overdue');
  return {
    waiting: waiting.length, overdue: waiting.filter((month) => month.state === 'overdue').length, first: waiting.at(-1) || null,
    last: months.find((month) => month.state !== 'running') || null, steps: STEPS.length,
  };
}

/** What the firm has to do for a client, the most urgent first: [{ kind, due, late, … }]. The pages turn it into words. */
export function todosOf(client, months, now = today()) {
  if (client.archived) return [];
  const todos = [];
  const add = (kind, more = {}) => todos.push({ kind, ...more, late: Boolean(more.due && more.due < now) });

  if (client.quickbooks === 'expired') add('reconnect');
  if (!client.quickbooks && client.stage !== 'paused') add('connect');
  if (client.unanswered) add('message', { count: client.unanswered, since: client.unanswered_since });
  const open = months.filter((month) => month.state === 'open' || month.state === 'overdue');
  if (open.length) add('books', { month: open.at(-1).month, due: open.at(-1).due, count: open.length });
  if (months.length) {
    // Those the client was asked about wait for the answer
    const unsorted = (client.unsorted || 0) - client.asked_unsorted;
    if (unsorted > 0) add('category', { count: unsorted });
    if (client.documents) add('documents', { count: client.documents });
    for (const month of client.changed_months) add('changed', { month });
  }
  if (client.unpaid?.overdue) add('invoice', { count: client.unpaid.overdue, due: client.unpaid.due });
  if (client.stage === 'onboarding') {
    if (!client.people_count) add('access');
    if (!client.services.length) add('agreement');
  }
  for (const task of client.tasks) add('task', task);

  // Late things first, then what can be done now, then what has a later date
  const rank = (todo) => (todo.kind === 'reconnect' || todo.late ? 0 : todo.due ? 2 : 1);
  return todos.sort((a, b) => rank(a) - rank(b) || (a.due || '').localeCompare(b.due || ''));
}

const STATE = `SELECT c.id, c.name, c.legal_name, c.country, c.location, c.stage, c.industry, c.services, c.monthly_fee, c.account_manager_id, c.is_firm,
    c.books_from, c.books_due_day, c.email, c.year_end, c.client_since, (c.archived_at IS NOT NULL) AS archived, m.name AS manager,
    q.status AS quickbooks, q.environment, q.synced_at, q.sync_error, q.company->>'currency' AS currency, q.company->>'closed_through' AS closed_through,
    (q.work->'unsorted'->>'count')::int AS unsorted,
    -- Files that belong to no transaction yet
    (SELECT count(*) FROM portal.documents d WHERE d.client_id = c.id AND d.settled_at IS NULL AND d.entries = '[]')::int AS documents,
    (SELECT count(*) FROM portal.users u WHERE u.client_id = c.id AND u.status = 'active')::int AS people_count,
    (SELECT u.name FROM portal.users u WHERE u.client_id = c.id AND u.status = 'active' ORDER BY u.created_at LIMIT 1) AS contact,
    (SELECT coalesce(jsonb_agg(p.month), '[]') FROM portal.periods p WHERE p.client_id = c.id AND p.status = 'closed') AS closed_months,
    (SELECT coalesce(jsonb_object_agg(p.month, (SELECT count(*) FROM jsonb_object_keys(p.steps))), '{}') FROM portal.periods p WHERE p.client_id = c.id AND p.status <> 'closed') AS started,
    -- Months whose figures in QuickBooks are no longer those they were closed with
    (SELECT coalesce(jsonb_agg(p.month ORDER BY p.month), '[]') FROM portal.periods p JOIN portal.qbo_months x ON x.client_id = p.client_id AND x.month = p.month
      WHERE p.client_id = c.id AND p.status = 'closed' AND p.figures IS NOT NULL
        AND ((p.figures->>'income')::numeric <> x.income + x.other_income OR (p.figures->>'net_income')::numeric <> x.net_income)) AS changed_months,
    (SELECT coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'due', t.due, 'repeat', t.repeat) ORDER BY t.due, t.created_at), '[]')
      FROM portal.tasks t WHERE t.client_id = c.id AND t.done_at IS NULL) AS tasks,
    (SELECT extract(epoch FROM p.looked_at)::int FROM portal.client_pictures p WHERE p.client_id = c.id AND p.data IS NOT NULL) AS picture,
    (SELECT max(x.created_at) FROM portal.messages x WHERE x.client_id = c.id) AS last_message_at,
    new.count AS unanswered, new.since AS unanswered_since,
    -- Questions about transactions that the client has not answered yet, and what else we asked for
    open.asked, open.asked_unsorted,
    (SELECT coalesce(jsonb_agg(jsonb_build_object('month', p.month, 'request', p.request) ORDER BY p.month), '[]')
      FROM portal.periods p WHERE p.client_id = c.id AND p.status <> 'closed' AND p.request IS NOT NULL) AS requests,
    (SELECT jsonb_build_object('count', count(*), 'sum', sum(i.balance), 'currency', min(i.currency),
        'overdue', count(*) FILTER (WHERE i.due < current_date), 'due', min(i.due) FILTER (WHERE i.due < current_date))
      FROM portal.firm_invoices i WHERE i.customer_id = c.billing_id AND i.balance > 0) AS unpaid
  FROM portal.clients c
  LEFT JOIN portal.users m ON m.id = c.account_manager_id
  LEFT JOIN portal.qbo_connections q ON q.client_id = c.id
  CROSS JOIN LATERAL (SELECT count(*)::int AS count, min(x.created_at) AS since FROM portal.messages x
    WHERE x.client_id = c.id AND NOT x.from_staff AND x.created_at > c.staff_read_at) new
  CROSS JOIN LATERAL (SELECT count(*)::int AS asked,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(q.work->'unsorted'->'items') i WHERE coalesce(i->>'entity', i->>'type') || '/' || (i->>'id') = w.txn))::int AS asked_unsorted
    FROM portal.txn_questions w JOIN portal.messages a ON a.id = w.message_id
    WHERE w.client_id = c.id AND NOT EXISTS (SELECT 1 FROM portal.messages r WHERE r.client_id = c.id AND NOT r.from_staff AND r.created_at > a.created_at)) open
  WHERE $1::uuid IS NULL OR c.id = $1
  ORDER BY lower(c.name)`;

/** All clients, or one, with the state of their books (months, and books in short) and what there is to do (todos). */
export async function statesOf(db, id = null) {
  const now = today();
  return (await db.query(STATE, [id])).map((client) => {
    const months = booksOf(client, now);
    return { ...client, months, books: summaryOf(months), todos: todosOf(client, months, now) };
  });
}
