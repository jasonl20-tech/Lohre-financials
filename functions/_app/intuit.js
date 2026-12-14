// The line to Intuit: the approval with which a QuickBooks Online company opens its books to us (OAuth 2.0), requests to
// that company, and the notices about changes in it. What the answers mean is in ledger.js, what we send in entries.js.
//
// Settings, kept as secrets of the Pages project (locally in .dev.vars):
//   QBO_CLIENT_ID, QBO_CLIENT_SECRET   from the app at developer.intuit.com, "Keys & OAuth"
//   QBO_ENVIRONMENT                    "production" for real companies, otherwise Intuit's test companies
//   QBO_WEBHOOK_TOKEN                  the "Verifier Token" from "Webhooks" there; proves that a change notice is from Intuit
//   APP_SECRET                         a long random text of our own, encrypts the stored tokens

// The addresses from Intuit's discovery document, https://developer.api.intuit.com/.well-known/openid_configuration (read on 2026-12-14)
const AUTHORIZE = 'https://appcenter.intuit.com/connect/oauth2';
const TOKEN = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';
const REVOKE = 'https://developer.api.intuit.com/v2/oauth2/tokens/revoke';
const API = { sandbox: 'https://sandbox-quickbooks.api.intuit.com', production: 'https://quickbooks.api.intuit.com' };
const MINOR_VERSION = 75;

/**
 * code: 'reconnect' (the approval has ended), 'busy' (too many requests), 'stale' (somebody else changed it
 * meanwhile), 'closed' (the period is closed), 'missing' (it does not exist any more), 'taken' (the name is in use),
 * 'refused' (an entry breaks a rule of QuickBooks; reason says which) or 'failed'.
 */
export class IntuitError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

/** The app registered at Intuit, or null while its keys are missing. */
export function settings(env) {
  if (!env.QBO_CLIENT_ID || !env.QBO_CLIENT_SECRET || !env.APP_SECRET) return null;
  return { id: env.QBO_CLIENT_ID.trim(), secret: env.QBO_CLIENT_SECRET.trim(), environment: env.QBO_ENVIRONMENT === 'production' ? 'production' : 'sandbox' };
}

// ---------- Approval and tokens ----------
/** The page of Intuit on which a person chooses a company and approves the access. */
export const approvalAddress = (app, redirect, state) => `${AUTHORIZE}?${new URLSearchParams({
  client_id: app.id, response_type: 'code', scope: 'com.intuit.quickbooks.accounting', redirect_uri: redirect, state,
})}`;

/** The number of a request at Intuit. Their support asks for it. */
const traceOf = (response) => `intuit_tid ${response.headers.get('intuit_tid') || 'unknown'}`;
const authorization = (app) => `Basic ${btoa(`${app.id}:${app.secret}`)}`;

async function tokens(app, fields) {
  const response = await fetch(TOKEN, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: authorization(app), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields),
    signal: AbortSignal.timeout(20_000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.access_token || !data.refresh_token) {
    throw new IntuitError(data.error === 'invalid_grant' ? 'reconnect' : 'failed', `token request: ${response.status} ${data.error || ''}, ${traceOf(response)}`);
  }
  const until = (seconds) => new Date(Date.now() + (Number(seconds) || 0) * 1000).toISOString();
  return { access: data.access_token, accessUntil: until(data.expires_in), refresh: data.refresh_token, refreshUntil: until(data.x_refresh_token_expires_in) };
}
export const exchangeCode = (app, code, redirect) => tokens(app, { grant_type: 'authorization_code', code, redirect_uri: redirect });
/** Intuit replaces the refresh token from time to time, so the answer always has to be stored. */
export const refreshTokens = (app, refresh) => tokens(app, { grant_type: 'refresh_token', refresh_token: refresh });

/** Ends the approval at Intuit. */
export async function revoke(app, token) {
  const response = await fetch(REVOKE, {
    method: 'POST',
    headers: { Accept: 'application/json', Authorization: authorization(app), 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new IntuitError('failed', `revoke: ${response.status}, ${traceOf(response)}`);
}

// ---------- Reading and writing ----------
const FAULTS = { 5010: 'stale', 6200: 'closed', 6210: 'closed', 610: 'missing', 6240: 'taken' };

// Intuit turns requests away when too many come at once. It has done nothing with them then, so they are sent again after a while.
const PAUSES = [700, 1500, 3000, 5000];

/**
 * One company:
 *   read(path, query)                e.g. read('companyinfo/123')
 *   write(entity, object, options)   e.g. write('Purchase', {…}); an object with an Id is changed, one without is new.
 *                                    options: request (a number of our own, so nothing is carried out twice), operation ('delete')
 *   upload({ name, type, bytes })    puts a file among the attachments of the company and returns the Attachable
 *   open(id)                         the content of such a file: { body, type }
 */
export function companyAt(environment, realmId, accessToken) {
  const send = async (path, query, body, turn = 0) => {
    const address = `${API[environment]}/v3/company/${realmId}/${path}?${new URLSearchParams({ ...query, minorversion: MINOR_VERSION })}`;
    const isForm = body instanceof FormData;
    const response = await fetch(address, {
      method: body ? 'POST' : 'GET',
      headers: { Accept: 'application/json', Authorization: `Bearer ${accessToken}`, ...(body && !isForm && { 'Content-Type': 'application/json' }) },
      body: isForm ? body : body && JSON.stringify(body),
      signal: AbortSignal.timeout(isForm ? 60_000 : 25_000),
    });
    if (response.status === 429 && turn < PAUSES.length) {
      await response.body?.cancel();
      await new Promise((done) => { setTimeout(done, PAUSES[turn] + Math.random() * 500); });
      return send(path, query, body, turn + 1);
    }
    const data = await response.json().catch(() => ({}));
    const fault = data.Fault?.Error?.[0];
    if (response.ok && !fault) return data;
    const code = response.status === 401 ? 'reconnect' : response.status === 429 ? 'busy' : FAULTS[fault?.code] || (body && data.Fault?.type === 'ValidationFault' ? 'refused' : 'failed');
    const error = new IntuitError(code, `${path}: ${response.status} ${fault ? `${fault.code} ${fault.Message}` : ''}, ${traceOf(response)}`);
    error.reason = fault?.Detail || fault?.Message;
    throw error;
  };
  const read = (path, query = {}) => send(path, query);
  return {
    read,
    write: (entity, object, { request = crypto.randomUUID(), operation } = {}) => send(entity.toLowerCase(), { requestid: request, ...(operation && { operation }) }, object),
    async upload({ name, type, bytes }) {
      const form = new FormData();
      form.append('file_metadata_01', new Blob([JSON.stringify({ FileName: name, ContentType: type })], { type: 'application/json' }), 'attachment.json');
      form.append('file_content_01', new Blob([bytes], { type }), name);
      const { AttachableResponse: [answer] = [] } = await send('upload', { requestid: crypto.randomUUID() }, form);
      if (!answer?.Attachable) throw new IntuitError('failed', `upload: ${answer?.Fault?.Error?.[0]?.Message || 'no answer'}`);
      return answer.Attachable;
    },
    async open(id) {
      const { Attachable: file } = await read(`attachable/${id}`);
      if (!file?.TempDownloadUri) throw new IntuitError('missing', `file ${id} has no content`);
      // Intuit hands out a short-lived address, on which the file itself lies
      const response = await fetch(file.TempDownloadUri, { signal: AbortSignal.timeout(25_000) });
      if (!response.ok) throw new IntuitError('failed', `file ${id}: ${response.status}`);
      return { body: response.body, type: file.ContentType };
    },
  };
}

// ---------- Changes ----------
// Everything that changes the figures we keep a copy of
const WATCHED = ['Account', 'Bill', 'BillPayment', 'CreditMemo', 'Deposit', 'Invoice', 'JournalEntry', 'Payment', 'Purchase', 'RefundReceipt', 'SalesReceipt', 'Transfer', 'VendorCredit'];

/**
 * Whether anything in the books changed since a moment at most 30 days ago. One request instead of reading everything.
 * Intuit's test companies have entries that were changed "next month". Those would count as new every time, so they are
 * left out; a real change gives an entry the time of now.
 */
export async function hasChanged(read, since) {
  const { CDCResponse: parts = [] } = await read('cdc', { entities: WATCHED.join(','), changedSince: since });
  const tomorrow = Date.now() + 86_400_000;
  const isNew = (found) => !(Date.parse(found?.MetaData?.LastUpdatedTime) > tomorrow);
  return parts.some((part) => (part.QueryResponse || []).some((entry) => Object.values(entry).some((value) => Array.isArray(value) && value.some(isNew))));
}

/** Checks the signature of a change notice and returns the companies it is about. null: it is not from Intuit. */
export async function readNotice(token, signature, body) {
  let given;
  try { given = Uint8Array.from(atob(signature || ''), (char) => char.charCodeAt(0)); } catch { return null; }
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(token), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('HMAC', key, given, body)) return null;
  // Intuit sends a list of events, or in its older format an object; a switch at developer.intuit.com decides
  const notice = JSON.parse(new TextDecoder().decode(body));
  const realms = Array.isArray(notice) ? notice.map((event) => event.intuitaccountid) : (notice.eventNotifications || []).map((event) => event.realmId);
  return [...new Set(realms.filter(Boolean).map(String))];
}
