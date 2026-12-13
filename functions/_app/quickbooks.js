// Connects clients with their QuickBooks Online company and keeps a copy of it that follows every change there.
// QuickBooks is the original: where both know something, its version counts. Only the team sees this copy;
// a client sees the months as the team closes them (portal.periods).
//
// Three things keep the copy in step: Intuit reports changes (notice), an open page of the admin area asks
// for changes every minute or so (sync, refreshStale), and twice a day everything is read anew.
import { auditEntry } from './auth.js';
import { readFirmInvoices, storeInvoices } from './billing.js';
import { endOf, monthOf, shiftMonth, today } from './books.js';
import { HttpError, UUID, moved, readBody, readJson } from './http.js';
import { approvalAddress, companyAt, exchangeCode, hasChanged, readNotice, refreshTokens, revoke, settings } from './intuit.js';
import { largest, readBooks, readCompany, readFiles, readMonths, reportRanges } from './ledger.js';
import { sampleBooks } from './sample.js';
import { isToken, randomToken, seal, sha256Hex, unseal } from './security.js';

/** Where Intuit sends the browser after the approval. It must be entered at developer.intuit.com exactly like this. */
export const CALLBACK = '/api/quickbooks/callback';
/** Where Intuit reports changes ("Webhooks"). Only the live site can be reached from there. */
export const NOTICES = '/api/quickbooks/notices';
const returnAddress = (hosts) => `${hosts.local ? hosts.site : hosts.admin}${CALLBACK}`;

const COUNTRY = { US: 'us', GB: 'uk', UK: 'uk', AE: 'uae' };
const logError = (what, error) => console.error(`quickbooks ${what}: ${error?.code || ''} ${error?.message || error}`);

/** The details of a company that QuickBooks knows, under the names of our columns. Here they can only be read. */
export function detailsOf(company) {
  const { name, legal_name, email, phone, website, location, address, industry, year_end, basis, country } = company || {};
  const details = { name, legal_name, email, phone, website, location, address, industry, year_end, basis, country: COUNTRY[country] };
  return Object.fromEntries(Object.entries(details).filter(([, value]) => value));
}
/** Brings our record of a client in line with its QuickBooks company. */
const takeOver = (clientId, company) => {
  const details = { name: null, ...detailsOf(company) };
  return [`UPDATE portal.clients SET ${Object.keys(details).map((column, index) => `${column} = coalesce($${index + 2}, ${column})`).join(', ')} WHERE id = $1`,
    [clientId, ...Object.values(details)]];
};

// Tokens are stored encrypted, each tied to its company and its kind
const label = (realmId, kind) => `qbo/${realmId}/${kind}`;
const sealTokens = async (env, realmId, tokens) => [
  await seal(env, label(realmId, 'access'), tokens.access), tokens.accessUntil,
  await seal(env, label(realmId, 'refresh'), tokens.refresh), tokens.refreshUntil,
];

/** Where a test client keeps its ledger and its files: in our database, because it has no QuickBooks company. */
const sampleStore = (db, clientId) => ({
  save: (ledger) => db.query('UPDATE portal.qbo_connections SET ledger = $2::jsonb WHERE client_id = $1', [clientId, JSON.stringify(ledger)]),
  keep: (id, type, bytes) => db.query(`INSERT INTO portal.sample_files (client_id, id, type, data) VALUES ($1, $2, $3, decode($4, 'base64'))`, [clientId, id, type, toBase64(bytes)]),
  async load(id) {
    const file = await db.one(`SELECT type, encode(data, 'base64') AS data FROM portal.sample_files WHERE client_id = $1 AND id = $2`, [clientId, id]);
    return file && { type: file.type, body: Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0)) };
  },
});
function toBase64(bytes) {
  let text = '';
  for (let at = 0; at < bytes.length; at += 0x8000) text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return btoa(text);
}

/**
 * The books of a connected company: { read, write, upload, open } as in intuit.js. row is its line in qbo_connections,
 * with fresh: the access token still works for a while. An access token lasts an hour and is renewed here when needed.
 */
function openBooks({ db, env }, clientId, row) {
  if (row.environment === 'sample') return sampleBooks(row.ledger, sampleStore(db, clientId));
  const app = settings(env);
  const realmId = row.realm_id;
  async function renew() {
    try {
      const tokens = await refreshTokens(app, await unseal(env, label(realmId, 'refresh'), row.refresh_token));
      await db.query('UPDATE portal.qbo_connections SET access_token = $2, access_expires_at = $3, refresh_token = $4, refresh_expires_at = $5 WHERE client_id = $1',
        [clientId, ...await sealTokens(env, realmId, tokens)]);
      return tokens.access;
    } catch (error) {
      // Another request may have renewed both tokens a moment ago; then its access token is the right one
      const now = error.code === 'reconnect' && await db.one('SELECT access_token, refresh_token FROM portal.qbo_connections WHERE client_id = $1', [clientId]);
      if (!now || now.refresh_token === row.refresh_token) throw error;
      return unseal(env, label(realmId, 'access'), now.access_token);
    }
  }
  let renewal = null;
  const ask = (name) => async (...args) => {
    const renewed = renewal || (row.fresh ? null : (renewal = renew()));
    const at = async (access) => companyAt(app.environment, realmId, await access)[name](...args);
    if (renewed) return at(renewed);
    return at(unseal(env, label(realmId, 'access'), row.access_token)).catch((error) => {
      if (error.code !== 'reconnect') throw error;
      renewal ||= renew();
      return at(renewal);
    });
  };
  return { read: ask('read'), write: ask('write'), upload: ask('upload'), open: ask('open') };
}
const TOKENS = `q.realm_id, q.environment, q.access_token, q.refresh_token, q.access_expires_at > now() + interval '3 minutes' AS fresh, q.ledger`;

const ENDED = 'QuickBooks no longer accepts the connection. Please connect the company again.';
const ANSWERS = {
  reconnect: [422, ENDED],
  busy: [503, 'QuickBooks is busy at the moment. Please try again in a minute.'],
  stale: [409, 'This was changed in QuickBooks in the meantime. Please look at it again.'],
  closed: [422, 'This period is closed in QuickBooks. Change the closing date there first.'],
  missing: [404, 'This no longer exists in QuickBooks.'],
  taken: [422, 'This name already exists in QuickBooks. Please choose it from the list.'],
  failed: [503, 'QuickBooks did not answer as expected. Please try again.'],
};

/**
 * Opens the books of one client for the accounting pages: work({ read, write, upload, open, accounts, currency, vat,
 * multicurrency }). What goes wrong at Intuit becomes a message for the page.
 */
export async function withBooks(ctx, work) {
  const { db, env, params } = ctx;
  const row = await db.one(`SELECT ${TOKENS}, q.status, q.accounts, q.company FROM portal.qbo_connections q WHERE q.client_id = $1`, [params.id]);
  if (!row) throw new HttpError(422, 'This client is not connected to QuickBooks yet.');
  if (row.status === 'expired') throw new HttpError(422, ENDED);
  if (row.environment !== 'sample' && settings(env)?.environment !== row.environment) throw new HttpError(422, 'QuickBooks is not set up on this server.');
  if (!row.accounts) throw new HttpError(503, 'The books are being read from QuickBooks for the first time. Please try again in a minute.');
  const { currency, vat = false, multicurrency = false } = row.company;
  try {
    return await work({ ...openBooks(ctx, params.id, row), accounts: row.accounts, currency, vat, multicurrency });
  } catch (error) {
    if (error.code === 'refused') throw new HttpError(422, `QuickBooks did not accept this: ${error.reason}`);
    if (!ANSWERS[error.code]) throw error;
    logError(`accounting ${params.id}`, error);
    if (error.code === 'reconnect') await db.query(`UPDATE portal.qbo_connections SET status = 'expired', sync_error = 'reconnect' WHERE client_id = $1`, [params.id]);
    throw new HttpError(...ANSWERS[error.code]);
  }
}

const SHAPE = 3; // to be raised when a page keeps its data in another form than before
/**
 * What a page reads from QuickBooks, from our own copy as long as nothing has changed in the books. read() asks QuickBooks.
 * Our own postings, a change that Intuit reports or that the check every minute finds, and "Sync" end the copy.
 */
export async function kept(ctx, page, read) {
  const { db, params } = ctx;
  const key = `${SHAPE} ${page}`;
  const row = await db.one(`SELECT now() AS at, b.data FROM portal.qbo_connections q
    LEFT JOIN portal.book_pages b ON b.client_id = q.client_id AND b.page = $2 AND b.read_at > greatest(q.content_at, q.changed_at)
    WHERE q.client_id = $1 AND q.status = 'connected'`, [params.id, key]);
  if (row?.data) return row.data;
  const data = await read();
  const copy = JSON.stringify(data);
  // at is from before the books were read, so a change in the meantime ends the copy as well
  if (row && copy.length < 8_000_000) ctx.waitUntil(db.query(`INSERT INTO portal.book_pages (client_id, page, data, read_at) VALUES ($1, $2, $3::jsonb, $4)
    ON CONFLICT (client_id, page) DO UPDATE SET data = EXCLUDED.data, read_at = EXCLUDED.read_at WHERE book_pages.read_at < EXCLUDED.read_at`, [params.id, key, copy, row.at]).catch((error) => logError(`copy ${params.id}`, error)));
  return data;
}

// ---------- What the pages show ----------
const CONNECTION = `q.client_id, q.realm_id, q.environment, q.status, q.connected_at, q.synced_at, q.sync_error, q.company, q.balances, q.work,
  coalesce(q.sync_started_at > now() - interval '2 minutes', false) AS running, c.is_firm,
  coalesce(q.attempted_at < now() - CASE WHEN q.sync_error IS NOT NULL THEN interval '10 minutes' WHEN q.changed_at IS NOT NULL THEN interval '10 seconds' ELSE interval '1 minute' END, true) AS stale`;

/** The connection and the figures of one client. */
export async function ofClient({ db, env, params }) {
  const [[connection], months] = await db.batch([
    [`SELECT ${CONNECTION} FROM portal.qbo_connections q JOIN portal.clients c ON c.id = q.client_id WHERE q.client_id = $1`, [params.id]],
    // Other income counts as revenue and all costs as expenses, so the difference is the net profit of QuickBooks
    [`SELECT month, income + other_income AS revenue, cogs + expenses + other_expenses AS expenses, net_income
      FROM portal.qbo_months WHERE client_id = $1 ORDER BY month DESC`, [params.id]],
  ]);
  return { configured: Boolean(settings(env)), connection: connection || null, months };
}

/** All connected companies, and whether the app at Intuit is set up. */
export async function list({ db, env, hosts }) {
  const app = settings(env);
  return {
    configured: Boolean(app),
    environment: app?.environment || null,
    returnAddress: returnAddress(hosts),
    // Without it, changes are noticed only while somebody works in the admin area
    notices: { address: hosts.local ? null : `${hosts.admin}${NOTICES}`, configured: Boolean(env.QBO_WEBHOOK_TOKEN) },
    connections: await db.query(
      `SELECT ${CONNECTION}, c.name, c.country, (c.archived_at IS NOT NULL) AS archived
       FROM portal.qbo_connections q JOIN portal.clients c ON c.id = q.client_id
       ORDER BY (q.status = 'expired') DESC, (q.sync_error IS NOT NULL) DESC, lower(c.name)`),
  };
}

// ---------- Connecting ----------
/** Starts a connection: for one client, or without one to create the client from its QuickBooks company. inquiry: the one it comes from. */
export async function connect({ request, db, env, hosts, user }) {
  const { client, inquiry } = await readJson(request);
  const app = settings(env);
  if (!app) throw new HttpError(422, 'QuickBooks is not set up yet. The keys of the Intuit app are missing on the server.');
  if (client && (!UUID.test(String(client)) || !await db.one('SELECT id FROM portal.clients WHERE id = $1 AND archived_at IS NULL', [client]))) throw new HttpError(404);
  if (inquiry && !UUID.test(String(inquiry))) throw new HttpError(400);
  const state = randomToken();
  await db.batch([
    ['DELETE FROM portal.qbo_states WHERE expires_at < now()'],
    [`INSERT INTO portal.qbo_states (id, user_id, client_id, inquiry_id, expires_at) VALUES ($1, $2, $3, (SELECT id FROM portal.inquiries WHERE id = $4::uuid), now() + interval '20 minutes')`,
      [await sha256Hex(state), user.id, client || null, inquiry || null]],
  ]);
  return { url: approvalAddress(app, returnAddress(hosts), state) };
}

/**
 * The way back from Intuit. The state proves that the same person started this here shortly before. Always
 * answers with a redirect, so the code in the address is gone before a page loads.
 */
export async function callback(ctx) {
  const { url, db, env, hosts, user } = ctx;
  const query = url.searchParams;
  const to = (path, result) => moved(`${hosts.admin}${path}?result=${result}`);
  if (!user) return to('/quickbooks', 'expired');
  const state = query.get('state');
  const started = isToken(state) && await db.one(
    'DELETE FROM portal.qbo_states WHERE id = $1 AND user_id = $2 AND expires_at > now() RETURNING client_id, inquiry_id', [await sha256Hex(state), user.id]);
  if (!started) return to('/quickbooks', 'expired');
  const start = started.client_id ? `/clients/${started.client_id}` : '/clients/new';
  const code = query.get('code');
  const realmId = query.get('realmId');
  if (query.get('error') || !code || !/^\d{5,25}$/.test(realmId || '')) return to(start, query.get('error') === 'access_denied' ? 'declined' : 'failed');

  const app = settings(env);
  try {
    const tokens = await exchangeCode(app, code, returnAddress(hosts));
    const company = await readCompany(companyAt(app.environment, realmId, tokens.access).read, realmId);
    const [[owner], [current]] = await db.batch([
      ['SELECT client_id FROM portal.qbo_connections WHERE realm_id = $1', [realmId]],
      [`SELECT realm_id FROM portal.qbo_connections WHERE client_id = $1 AND environment <> 'sample'`, [started.client_id]],
    ]);
    // A company belongs to one client only. If it already has one, its connection is renewed there.
    const clientId = owner?.client_id || started.client_id || crypto.randomUUID();
    const isNew = !owner && !started.client_id;
    const refusal = !owner && current ? 'different' : isNew && !COUNTRY[company.country] ? 'country' : '';
    if (refusal) {
      await revoke(app, tokens.refresh).catch((error) => logError('revoke', error));
      return to(start, refusal);
    }
    await db.batch([
      ...(isNew ? [[`INSERT INTO portal.clients (id, name, country, account_manager_id, books_from) VALUES ($1, $2, $3, $4, $5)`,
        [clientId, company.name || company.legal_name || `QuickBooks company ${realmId}`, COUNTRY[company.country], user.id, firstMonth(company.closed_through)]]] : []),
      ...(started.inquiry_id ? [[`UPDATE portal.inquiries SET client_id = $1, status = 'done', updated_at = now(), updated_by = $2 WHERE id = $3 AND client_id IS NULL`, [clientId, user.id, started.inquiry_id]]] : []),
      takeOver(clientId, company),
      // The invented books of a test client end here, with everything that belongs to them
      [`DELETE FROM portal.qbo_connections WHERE client_id = $1 AND environment = 'sample'`, [clientId]],
      [`INSERT INTO portal.qbo_connections (client_id, realm_id, environment, access_token, access_expires_at, refresh_token, refresh_expires_at, connected_by, company)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
        ON CONFLICT (client_id) DO UPDATE SET realm_id = EXCLUDED.realm_id, environment = EXCLUDED.environment, status = 'connected', access_token = EXCLUDED.access_token,
          access_expires_at = EXCLUDED.access_expires_at, refresh_token = EXCLUDED.refresh_token, refresh_expires_at = EXCLUDED.refresh_expires_at,
          connected_by = EXCLUDED.connected_by, connected_at = now(), company = EXCLUDED.company, sync_error = NULL, attempted_at = NULL,
          sync_started_at = NULL, full_read_at = NULL, content_at = now()`,
        [clientId, realmId, app.environment, ...await sealTokens(env, realmId, tokens), user.id, JSON.stringify(company)]],
      auditEntry(user.id, 'quickbooks_connected', clientId, { realm: realmId }),
    ]);
    return to(`/clients/${clientId}`, owner && owner.client_id !== started.client_id ? 'existing' : 'connected');
  } catch (error) {
    logError('callback', error);
    return to(start, 'failed');
  }
}

/** The first month that is ours: the one after the closing date of whoever kept the books before, otherwise the current one. */
function firstMonth(closedThrough) {
  if (!closedThrough || closedThrough < shiftMonth(monthOf(today()), -12)) return monthOf(today());
  const month = monthOf(closedThrough);
  return closedThrough >= endOf(month) ? shiftMonth(month, 1) : month;
}

export async function disconnect({ db, env, params, user }) {
  const row = await db.one('SELECT realm_id, refresh_token FROM portal.qbo_connections WHERE client_id = $1', [params.id]);
  if (!row) throw new HttpError(404);
  const app = settings(env);
  // Our copy is deleted in any case; if Intuit cannot be reached, the approval there ends by itself when unused
  if (app) await unseal(env, label(row.realm_id, 'refresh'), row.refresh_token).then((token) => revoke(app, token)).catch((error) => logError('revoke', error));
  await db.batch([
    ['DELETE FROM portal.qbo_connections WHERE client_id = $1', [params.id]],
    auditEntry(user.id, 'quickbooks_disconnected', params.id, { realm: row.realm_id }),
  ]);
  return { ok: true };
}

// ---------- Keeping the copy in step ----------
/**
 * Renews our list of the files in a company, which tells which of them belong to no transaction yet. since: from which
 * day on they were read. What we know about a file ourselves (who sent it, what it is) stays.
 */
export const storeFiles = (clientId, files, since) => [
  [`INSERT INTO portal.documents (client_id, qbo_id, name, type, size, sent_at, entries)
    SELECT $1, f.id, f.name, f.type, f.size, coalesce(f.sent_at, now()), f.entries
    FROM jsonb_to_recordset($2::jsonb) AS f(id text, name text, type text, size int, sent_at timestamptz, entries jsonb)
    ON CONFLICT (client_id, qbo_id) DO UPDATE SET name = EXCLUDED.name, entries = EXCLUDED.entries`, [clientId, JSON.stringify(files)]],
  // Deleted in QuickBooks. A file that is being sent right now may not be among those that were read.
  ...(files.length < 1000 ? [[`DELETE FROM portal.documents WHERE client_id = $1 AND sent_at >= $2::date + 1 AND sent_at < now() - interval '10 minutes' AND NOT qbo_id = ANY($3::text[])`,
    [clientId, since, files.map((file) => file.id)]]] : []),
];

/**
 * Brings one client up to date: asks whether anything changed, and reads the books anew if so. all: read in any
 * case. Returns whether they were read anew; null when another request is already doing so.
 */
async function readClient(ctx, clientId, all = false) {
  const { db, env } = ctx;
  const row = await db.one(
    `UPDATE portal.qbo_connections q SET sync_started_at = now(), attempted_at = now() FROM portal.clients c
     WHERE q.client_id = $1 AND c.id = q.client_id AND q.status = 'connected' AND q.environment IN ($2, 'sample') AND (q.sync_started_at IS NULL OR q.sync_started_at < now() - interval '2 minutes')
     RETURNING ${TOKENS}, c.books_from, c.is_firm, q.sync_started_at AS started,
       to_char((q.synced_at - interval '10 seconds') AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS since,
       (q.changed_at IS NOT NULL OR coalesce(q.synced_at < now() - interval '29 days', true)) AS changed,
       (q.sync_error IS NOT NULL OR coalesce(q.full_read_at < now() - interval '12 hours', true)) AS due`, [clientId, settings(env)?.environment || 'sample']);
  if (!row) return null;
  const realmId = row.realm_id;
  try {
    const { read } = openBooks(ctx, clientId, row);
    const changed = all || row.changed || await hasChanged(read, row.since);
    if (changed) {
      await db.batch([
        ['UPDATE portal.qbo_connections SET content_at = $2 WHERE client_id = $1', [clientId, row.started]],
        ['DELETE FROM portal.book_pages WHERE client_id = $1 AND read_at <= $2', [clientId, row.started]],
      ]);
    } else if (!row.due) {
      await db.query('UPDATE portal.qbo_connections SET synced_at = $2, sync_started_at = NULL WHERE client_id = $1', [clientId, row.started]);
      return false;
    }
    const company = await readCompany(read, realmId);
    const now = today();
    // Transactions without a category count from the first month we keep, at most twelve months back
    const since = [[row.books_from, reportRanges(now)[0].months[0]].sort().at(-1), now].sort()[0];
    const [{ months, totals }, { accounts, balances, work }, files, invoices] = await Promise.all([
      readMonths(read, now), readBooks(read, now, company, since),
      // Without the list of files everything else is still worth keeping
      readFiles(read, since).catch((error) => { if (error.code !== 'failed') throw error; logError(`files ${clientId}`, error); return null; }),
      row.is_firm ? readFirmInvoices(read) : null,
    ]);
    await db.batch([
      ...(invoices ? storeInvoices(invoices) : []),
      ...(files ? storeFiles(clientId, files, since) : []),
      ['DELETE FROM portal.qbo_months WHERE client_id = $1 AND month >= $2::date', [clientId, months[0].month]],
      [`INSERT INTO portal.qbo_months (client_id, month, income, cogs, expenses, other_income, other_expenses, net_income)
        SELECT $1, m.month, m.income, m.cogs, m.expenses, m.other_income, m.other_expenses, m.net_income
        FROM jsonb_to_recordset($2::jsonb) AS m(month date, income numeric, cogs numeric, expenses numeric, other_income numeric, other_expenses numeric, net_income numeric)`,
        [clientId, JSON.stringify(months)]],
      takeOver(clientId, company),
      // Some changes are never reported, such as a new VAT code. So the copies of the pages end with every full reading.
      ['DELETE FROM portal.book_pages WHERE client_id = $1 AND read_at <= $2', [clientId, row.started]],
      // A change reported while we were reading may not be in these figures, so it stays marked
      [`UPDATE portal.qbo_connections SET synced_at = $2, full_read_at = $2, content_at = greatest(content_at, $2), sync_started_at = NULL, sync_error = NULL, changed_at = CASE WHEN changed_at > $2 THEN changed_at END,
          company = $3::jsonb, balances = $4::jsonb, work = $5::jsonb, accounts = $6::jsonb WHERE client_id = $1`,
        [clientId, row.started, JSON.stringify(company), JSON.stringify({ ...balances, ...largest(accounts, totals) }), JSON.stringify(work), JSON.stringify(accounts)]],
    ]);
  } catch (error) {
    logError(`sync ${clientId}`, error);
    const code = ['reconnect', 'busy'].includes(error.code) ? error.code : 'failed';
    await db.query(`UPDATE portal.qbo_connections SET sync_started_at = NULL, sync_error = $2, status = CASE WHEN $2 = 'reconnect' THEN 'expired' ELSE status END WHERE client_id = $1`, [clientId, code]);
  }
  return true;
}

/** Called by the open record of a client. With { all: true } everything is read anew. */
export async function sync(ctx) {
  const { all } = await readJson(ctx.request);
  if (!await ctx.db.one('SELECT client_id FROM portal.qbo_connections WHERE client_id = $1', [ctx.params.id])) throw new HttpError(404);
  return { changed: await readClient(ctx, ctx.params.id, all === true) };
}

/**
 * Brings the next two companies up to date after the answer has been sent: first those with a reported change,
 * then those that were looked at longest ago. An open client list calls this every minute. Two at a time,
 * because one request to Cloudflare may only make a limited number of requests itself.
 */
export function refreshStale(ctx) {
  const app = settings(ctx.env);
  if (!app) return;
  ctx.waitUntil((async () => {
    const due = await ctx.db.query(
      `SELECT q.client_id FROM portal.qbo_connections q JOIN portal.clients c ON c.id = q.client_id
       WHERE q.status = 'connected' AND q.environment = $1 AND c.archived_at IS NULL
         AND (q.attempted_at IS NULL OR q.attempted_at < now() - interval '10 minutes' OR (q.changed_at IS NOT NULL AND q.attempted_at < now() - interval '20 seconds'))
       ORDER BY q.changed_at NULLS LAST, q.attempted_at NULLS FIRST LIMIT 2`, [app.environment]);
    for (const { client_id: id } of due) await readClient(ctx, id);
  })().catch((error) => logError('refresh', error)));
}

/** Intuit reports that something changed in one or more companies. It expects an answer within three seconds. */
export async function notice(ctx) {
  const { request, db, env } = ctx;
  if (!env.QBO_WEBHOOK_TOKEN) throw new HttpError(404);
  const realms = await readNotice(env.QBO_WEBHOOK_TOKEN.trim(), request.headers.get('intuit-signature'), await readBody(request, 1024 * 1024));
  if (!realms) throw new HttpError(401);
  if (realms.length) await db.query('UPDATE portal.qbo_connections SET changed_at = now() WHERE realm_id = ANY($1::text[])', [realms]);
  refreshStale(ctx);
  return { ok: true };
}
