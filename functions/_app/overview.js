// The start page of the admin area: how the firm grows, which books are still open, and what happened last.
import { statesOf, today } from './books.js';
import { growthOf, ratesOf } from './fees.js';
import { refreshPictures } from './pictures.js';
import { refreshStale } from './quickbooks.js';

const MONTHS = 25; // two years and the month before, to compare with

const LOGGED = ['client_created', 'client_archived', 'client_restored', 'quickbooks_connected', 'quickbooks_disconnected', 'month_closed', 'month_opened'];
const GROUPED = ['category_set', 'entry_added', 'entry_removed'];
// Each part brings its own latest events, so a busy one does not push out the others
const LATEST = `SELECT e.kind, e.at, e.client_id, e.text, e.person, e.count, e.item, u.name AS who, c.name AS client, (e.kind IN ('document_sent', 'inquiry') OR coalesce(u.role = 'client', false)) AS by_client
  FROM (
    (SELECT a.action AS kind, a.at, a.actor_id, a.client_id, a.detail->>'month' AS text, NULL::text AS person, 1 AS count, NULL::uuid AS item
      FROM portal.audit_log a WHERE a.action = ANY($1::text[]) AND a.client_id IS NOT NULL ORDER BY a.at DESC LIMIT 30)
    UNION ALL
    -- What is done many times on one day is one line
    (SELECT a.action, max(a.at), a.actor_id, a.client_id, CASE WHEN count(*) = 1 THEN min(a.detail->>'name') END, NULL, count(*)::int, NULL
      FROM portal.audit_log a WHERE a.action = ANY($2::text[]) AND a.client_id IS NOT NULL GROUP BY a.action, a.actor_id, a.client_id, a.at::date ORDER BY 2 DESC LIMIT 30)
    UNION ALL
    (SELECT 'document_sent', max(d.sent_at), d.sent_by, d.client_id, CASE WHEN count(*) = 1 THEN min(d.name) END, NULL, count(*)::int, NULL
      FROM portal.documents d WHERE d.from_client GROUP BY d.sent_by, d.client_id, d.sent_at::date ORDER BY 2 DESC LIMIT 30)
    UNION ALL
    (SELECT 'message', m.created_at, m.author_id, m.client_id, left(m.body, 200), NULL, 1, NULL FROM portal.messages m WHERE NOT m.from_staff ORDER BY m.created_at DESC LIMIT 30)
    UNION ALL
    (SELECT 'task_done', t.done_at, t.done_by, t.client_id, t.title, NULL, 1, NULL FROM portal.tasks t WHERE t.done_at IS NOT NULL ORDER BY t.done_at DESC LIMIT 30)
    UNION ALL
    (SELECT 'inquiry', i.created_at, NULL, NULL, left(i.message, 200), coalesce(i.company, i.name), 1, i.id FROM portal.inquiries i ORDER BY i.created_at DESC LIMIT 30)
  ) e
  LEFT JOIN portal.users u ON u.id = e.actor_id
  LEFT JOIN portal.clients c ON c.id = e.client_id
  ORDER BY e.at DESC LIMIT 60`;

export async function overview(ctx) {
  refreshStale(ctx);
  refreshPictures(ctx);
  const now = today();
  const [states, [clients, inquiries, events], exchange] = await Promise.all([
    statesOf(ctx.db),
    ctx.db.batch([
      // The firm's own company is no client. until: the day a client was archived; paused: since when we do nothing for it
      [`SELECT c.id, c.name, c.country, coalesce(c.client_since, c.created_at::date)::text AS since, c.archived_at::date::text AS until, c.paused_at::text AS paused, c.service_terms
        FROM portal.clients c WHERE NOT c.is_firm ORDER BY lower(c.name)`],
      [`SELECT date_trunc('month', created_at)::date::text AS month, count(*)::int AS count, count(client_id)::int AS won FROM portal.inquiries GROUP BY 1`],
      [LATEST, [LOGGED, GROUPED]],
    ]),
    ratesOf(ctx),
  ]);
  const asked = new Map(inquiries.map((entry) => [entry.month, entry]));
  const active = states.filter((client) => !client.archived && !client.is_firm && client.stage !== 'paused');
  const current = new Map(clients.map((client) => [client.id, client]));
  return {
    today: now,
    exchange,
    months: growthOf(clients, now, MONTHS).map((entry) => ({ ...entry, inquiries: asked.get(entry.month)?.count || 0, won: asked.get(entry.month)?.won || 0 })),
    // Those with an agreed fee of any kind are not asked for one
    without_fee: active.filter(({ id }) => !Object.values(current.get(id)?.service_terms || {}).some((terms) => Number(terms.fee) > 0)).map(({ id, name }) => ({ id, name })),
    books: {
      kept: active.filter(({ months }) => months.length).length,
      open: active.filter(({ books, months, unsorted, documents }) => months.length && (books.waiting || unsorted || documents))
        .map(({ id, name, country, picture, months, books, unsorted, documents }) => ({ id, name, country, picture, books, unsorted, documents, months: months.filter(({ state }) => state === 'open' || state === 'overdue').reverse() }))
        .sort((a, b) => (a.books.first?.due || '9').localeCompare(b.books.first?.due || '9') || b.unsorted - a.unsorted),
    },
    events,
  };
}
