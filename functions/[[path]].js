// One entry point for the client portal (portal.lohregroup.com) and the admin area
// (admin.lohregroup.com): /api/... answers with data, every other address there opens the React app.
// Requests for the public website pass on to its finished pages.
import * as account from './_app/account.js';
import * as accounting from './_app/accounting.js';
import * as bank from './_app/bank.js';
import * as admin from './_app/admin.js';
import { AREAS, currentUser } from './_app/auth.js';
import * as billing from './_app/billing.js';
import * as clients from './_app/clients.js';
import { createDb } from './_app/db.js';
import * as documents from './_app/documents.js';
import { hostsOf } from './_app/hosts.js';
import { HttpError, UUID, json, moved, sentFromThisSite } from './_app/http.js';
import * as letters from './_app/letters.js';
import { overview } from './_app/overview.js';
import * as portal from './_app/portal.js';
import * as posting from './_app/posting.js';
import * as pictures from './_app/pictures.js';
import * as quickbooks from './_app/quickbooks.js';
import { shellPage } from './_app/shell.js';

const SHARED = [
  // [method, path, handler, open to people who are not signed in ('signed': called by a server, not by a page)]
  ['POST', '/login', account.login, true],
  ['POST', '/logout', account.logout, true],
  ['POST', '/link', account.linkCheck, true],
  ['POST', '/link/use', account.linkUse, true],
  ['POST', '/account/name', account.accountName],
  ['POST', '/account/password', account.accountPassword],
];
const ROUTES = {
  admin: [
    ...SHARED,
    ['GET', '/counts', admin.counts],
    ['GET', '/overview', overview],
    ['GET', '/account/devices', account.devices],
    ['POST', '/account/devices/leave', account.devicesLeave],
    ['GET', '/inquiries', admin.inquiries],
    ['GET', '/inquiries/:id', admin.inquiry],
    ['POST', '/inquiries/:id', admin.inquirySave],
    ['DELETE', '/inquiries/:id', admin.inquiryDelete],
    ['GET', '/clients', clients.clients],
    ['POST', '/clients', clients.clientCreate],
    ['GET', '/clients/:id', clients.client],
    ['GET', '/clients/:id/picture', pictures.ofClient],
    ['POST', '/clients/:id', clients.clientSave],
    ['POST', '/clients/:id/archive', clients.clientArchive],
    ['POST', '/clients/:id/people', clients.personAdd],
    ['POST', '/clients/:id/people/:uid/link', clients.personLink],
    ['POST', '/clients/:id/people/:uid/status', clients.personStatus],
    ['GET', '/clients/:id/history', clients.history],
    ['GET', '/clients/:id/messages', clients.clientMessages],
    ['POST', '/clients/:id/messages', clients.clientMessageSend],
    ['POST', '/clients/:id/messages/settled', clients.messagesSettled],
    ['GET', '/clients/:id/tasks/done', clients.tasksDone],
    ['POST', '/clients/:id/tasks', clients.taskAdd],
    ['POST', '/clients/:id/tasks/:task', clients.taskDone],
    ['DELETE', '/clients/:id/tasks/:task', clients.taskRemove],
    ['GET', '/clients/:id/invoices', billing.ofClient],
    ['GET', '/staff', clients.staff],
    ['GET', '/clients/:id/notes', clients.notes],
    ['POST', '/clients/:id/notes', clients.noteAdd],
    ['DELETE', '/clients/:id/notes/:note', clients.noteRemove],
    ['GET', '/clients/:id/accounting', accounting.accounting],
    ['POST', '/clients/:id/accounting/close', accounting.monthClose],
    ['POST', '/clients/:id/accounting/open', accounting.monthOpen],
    ['GET', '/clients/:id/accounting/bank', bank.bank],
    ['GET', '/clients/:id/accounting/primanota', bank.primanota],
    ['POST', '/clients/:id/accounting/bank', bank.post],
    ['GET', '/clients/:id/accounting/accounts', accounting.accounts],
    ['GET', '/clients/:id/accounting/sheet', accounting.sheet],
    ['GET', '/clients/:id/accounting/ledger', accounting.ledger],
    ['GET', '/clients/:id/accounting/entry', accounting.entry],
    ['GET', '/clients/:id/accounting/transactions', accounting.transactions],
    ['POST', '/clients/:id/accounting/account', posting.accountAdd],
    ['GET', '/clients/:id/accounting/trade', accounting.trade],
    ['POST', '/clients/:id/accounting/category', accounting.categorySave],
    ['POST', '/clients/:id/accounting/question', accounting.questionAsk],
    ['POST', '/clients/:id/accounting/question/done', accounting.questionDone],
    ['GET', '/clients/:id/accounting/report', accounting.report],
    ['GET', '/clients/:id/accounting/choices', posting.choices],
    ['POST', '/clients/:id/accounting/entry', posting.entryAdd],
    ['POST', '/clients/:id/accounting/entry/undo', posting.entryUndo],
    ['GET', '/clients/:id/accounting/documents', documents.documents],
    ['POST', '/clients/:id/accounting/documents', documents.documentAdd],
    ['GET', '/clients/:id/accounting/documents/file', documents.documentFile],
    ['POST', '/clients/:id/accounting/documents/attach', documents.documentAttach],
    ['POST', '/clients/:id/accounting/documents/settle', documents.documentSettle],
    ['GET', '/clients/:id/quickbooks', quickbooks.ofClient],
    ['POST', '/clients/:id/quickbooks/sync', quickbooks.sync],
    ['POST', '/clients/:id/quickbooks/disconnect', quickbooks.disconnect],
    ['GET', '/quickbooks', quickbooks.list],
    ['POST', '/quickbooks/connect', quickbooks.connect],
    // Intuit sends the browser back here after the approval
    ['GET', '/quickbooks/callback', quickbooks.callback, true],
    // Intuit's own servers call this one; a signature proves it
    ['POST', '/quickbooks/notices', quickbooks.notice, 'signed'],
    ['GET', '/letters', letters.letters],
    ['POST', '/letters', letters.letterSave],
    ['POST', '/letters/letterhead', letters.letterheadSave],
    ['GET', '/letters/:id', letters.letter],
    ['POST', '/letters/:id', letters.letterSave],
    ['DELETE', '/letters/:id', letters.letterDelete],
    ['GET', '/team', admin.team],
    ['POST', '/team', admin.teamAdd],
    ['POST', '/team/:uid/link', admin.teamLink],
    ['POST', '/team/:uid/status', admin.teamStatus],
  ],
  portal: [
    ...SHARED,
    ['GET', '/counts', portal.counts],
    ['GET', '/overview', portal.overview],
    ['GET', '/messages', portal.messages],
    ['POST', '/messages', portal.messageSend],
    ['GET', '/documents', documents.ownDocuments],
    ['POST', '/documents', documents.ownDocumentAdd],
  ],
};
for (const routes of Object.values(ROUTES)) {
  routes.forEach(([method, path, handler, open], index) => {
    const names = [];
    const pattern = path.replace(/:(\w+)/g, (_, name) => { names.push(name); return '([^/]+)'; });
    routes[index] = { method, pattern: new RegExp(`^${pattern}$`), names, handler, open };
  });
}

function match(routes, method, path) {
  let known = false;
  for (const route of routes) {
    const found = route.pattern.exec(path);
    if (!found || !found.slice(1).every((value) => UUID.test(value))) continue;
    known = true;
    if (route.method === method) return { ...route, params: Object.fromEntries(route.names.map((name, index) => [name, found[index + 1]])) };
  }
  throw new HttpError(known ? 405 : 404);
}

const MESSAGES = {
  400: 'The page could not use what was sent.',
  401: 'Please sign in again.',
  403: 'This was not accepted. Please reload the page and try again.',
  404: 'This does not exist here, or it no longer does.',
  405: 'This address cannot be used this way.',
  413: 'What was sent is larger than allowed.',
  415: 'The page could not read what was sent.',
  500: 'Something went wrong on our side. Please try again in a moment.',
  503: 'Not available at the moment. Please try again in a little while.',
};

// On the portal and the admin host these are files of the website (styles, fonts, icons), not pages
const STATIC = /^\/(assets\/|favicon\.|apple-touch-icon)/;

async function answerApi(ctx, path, env) {
  const { request, url, area } = ctx;
  const route = match(ROUTES[area.key], request.method, path);
  // A change counts only when it was sent from a page of this site
  if (request.method !== 'GET' && route.open !== 'signed' && !sentFromThisSite(request, url)) throw new HttpError(403);
  if (!env.DATABASE_URL) throw new HttpError(503);
  ctx.user = await currentUser(ctx);
  if (!ctx.user && !route.open) throw new HttpError(401);
  ctx.params = route.params;
  const result = await route.handler(ctx);
  return result instanceof Response ? result : json(url, result);
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const hosts = hostsOf(url);
  const path = url.pathname.replace(/\/+$/, '') || '/';

  // Files whose name starts with a dot are not handed out, whatever ends up in the published folder;
  // /.well-known/ is the one public exception.
  if (/\/\./.test(url.pathname) && !url.pathname.startsWith('/.well-known/')) {
    return new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  }

  // The public website is finished pages. Only the two addresses people type to reach the portal
  // are answered here, and they lead to the portal's own host.
  if (hosts.area === 'site') {
    // Intuit accepts only plain "localhost" as the return address of a test app, so the local preview passes it on
    if (hosts.local && path === quickbooks.CALLBACK) return moved(`${hosts.admin}${path}${url.search}`);
    const first = path.split('/')[1];
    if (first === 'login') return moved(`${hosts.portal}/login/`);
    if (first === 'portal') return moved(`${hosts.portal}/`);
    return context.next();
  }
  if (STATIC.test(url.pathname)) return context.next();
  // Passwords and sessions travel over https only
  if (url.protocol !== 'https:' && !hosts.local) return moved(`https://${url.host}${url.pathname}${url.search}`, 308);

  const area = AREAS[hosts.area];
  const ctx = {
    request, url, env, area, hosts, user: null,
    db: env.DATABASE_URL ? createDb(env.DATABASE_URL) : null,
    waitUntil: (promise) => context.waitUntil(promise),
  };
  const log = (error) => console.error(`${area.key} ${request.method} ${path}: ${error?.code || ''} ${error?.message || error}`);

  if (path === '/api' || path.startsWith('/api/')) {
    try {
      return await answerApi(ctx, path.slice(4) || '/', env);
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      // Details stay in the log; database messages can contain data and never go to a page
      if (status === 500) log(error);
      return json(url, { error: (status !== 500 && error.message) || MESSAGES[status] || MESSAGES[500] }, status);
    }
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return json(url, { error: MESSAGES[405] }, 405);
  // The app starts with the answer to "who is signed in", so it never flashes the wrong page
  let available = Boolean(ctx.db);
  if (available) ctx.user = await currentUser(ctx).catch((error) => { log(error); available = false; return null; });
  return shellPage(url, area.key, { user: account.publicUser(ctx.user), available, site: hosts.site });
}
