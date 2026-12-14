// One walk through the admin area and the client portal against the local preview (see
// scripts/db/connect.mjs for how to start it):   npm run check
// It creates a colleague and two companies, uses them, tries what must not work, and removes them again.
// Never run it against the live site: it writes test data into the database.
import { monthOf, shiftMonth, today } from '../../functions/_app/books.js';
import { passwordDigest, randomToken } from '../../functions/_app/security.js';
import { connect } from '../db/connect.mjs';

const db = connect();
const run = Date.now().toString(36);
const mail = (name) => `${name}-${run}@example.test`;
const password = `${randomToken().slice(0, 20)} aB3`;
const ids = { staff: crypto.randomUUID(), clients: [] };
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed += 1; console.log(`${ok ? 'ok     ' : 'FAILED '} ${name}${ok ? '' : `  ${JSON.stringify(detail)}`}`); };

function visitor(area) {
  const origin = `http://${area}.localhost:8788`;
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    const response = await fetch(`${origin}/api${path}`, {
      method, body: body && JSON.stringify(body), redirect: 'manual',
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), Origin: origin, Cookie: cookie, ...headers },
    });
    for (const line of response.headers.getSetCookie()) cookie = line.split(';')[0];
    return { status: response.status, ...(await response.json().catch(() => ({}))) };
  };
}

try {
  await db.query(`INSERT INTO portal.users (id, role, email, name, password_hash, password_set_at) VALUES ($1, 'staff', $2, 'Test Colleague', crypt($3, gen_salt('bf', 12)), now())`,
    [ids.staff, mail('staff'), await passwordDigest(password)]);

  const admin = visitor('admin');
  check('data needs a sign-in', (await admin('GET', '/clients')).status === 401);
  check('a wrong password is refused', (await admin('POST', '/login', { email: mail('staff'), password: 'wrong password' })).status === 401);
  check('a request from another site is refused', (await admin('POST', '/login', { email: mail('staff'), password }, { Origin: 'https://example.test' })).status === 403);
  check('sign-in works', (await admin('POST', '/login', { email: mail('staff'), password })).ok);
  for (const path of ['/counts', '/overview', '/inquiries', '/letters', '/clients', '/staff', '/team', '/account/devices']) check(`admin ${path}`, (await admin('GET', path)).status === 200);

  const people = [];
  for (const name of ['one', 'two']) {
    const made = await admin('POST', '/clients', { name: `Test ${name} ${run}`, country: 'uk', location: 'London', manager: ids.staff, person: `Person ${name}`, person_email: mail(name) });
    check(`client ${name} is created with a link to the portal`, /^http:\/\/portal\.localhost:8788\/invite\/\?token=/.test(made.link?.url), made);
    ids.clients.push(made.id);
    const token = new URL(made.link.url).searchParams.get('token');
    const client = visitor('portal');
    check('the link does not work on the admin host', (await visitor('admin')('POST', '/link', { token })).status === 410);
    check('the link greets the person', (await client('POST', '/link', { token })).name === `Person ${name}`);
    check('the link sets the password and signs in', (await client('POST', '/link/use', { token, password, repeat: password })).ok);
    check('the link works only once', (await client('POST', '/link', { token })).status === 410);
    people.push(client);
  }
  const [one, two] = people;
  const base = `/clients/${ids.clients[0]}`;
  const month = shiftMonth(monthOf(today()), -1);
  const record = { name: `Test one ${run}`, country: 'uk', manager: ids.staff, stage: 'active', monthly_fee: '1,450', services: ['accounting', 'annual', 'nonsense'], client_since: '2025-03-01', year_end: '3', website: 'example.test', basis: 'accrual', books_from: month, books_due_day: '28' };
  check('the record is saved', (await admin('POST', base, record)).ok);
  const read = await admin('GET', base);
  check('the record reads back', read.monthly_fee === '1450.00' && read.services.join() === 'accounting,annual' && read.client_since === '2025-03-01' && read.year_end === 3 && read.website === 'https://example.test', read);
  const terms = { accounting: { fee: '400', every: 'month', since: '2026-01-01' }, annual: { fee: '1,200', every: 'year' }, nonsense: { fee: '9' } };
  await admin('POST', base, { ...record, service_terms: terms, billing_name: 'Holding', billing_email: 'bills@example.test', billing_address: 'One\nTwo' });
  const agreed = await admin('GET', base);
  check('services keep their fee, and the monthly ones add up', agreed.monthly_fee === '400.00' && agreed.service_terms.accounting.since === '2026-01-01' && agreed.service_terms.annual.fee === '1200' && !agreed.service_terms.nonsense && agreed.billing_name === 'Holding' && agreed.billing_address === 'One\nTwo', agreed);
  check('a wrong fee of a service is refused', (await admin('POST', base, { ...record, service_terms: { accounting: { fee: 'much' } } })).status === 422);
  check('a wrong fee is refused', (await admin('POST', base, { ...record, monthly_fee: 'much' })).status === 422);

  check('the list knows which month is to close', (await admin('GET', '/clients')).clients.find((client) => client.id === ids.clients[0])?.books.first?.month === month);
  const books = `${base}/accounting`;
  check('a wrong amount is refused', (await admin('POST', `${books}/close`, { month, revenue: 'a lot' })).status === 422);
  check('a running month cannot be closed', (await admin('POST', `${books}/close`, { month: monthOf(today()) })).status === 422);
  check('a month is closed', (await admin('POST', `${books}/close`, { month, revenue: '18,640.50', expenses: '9100', summary: 'All accounts reconciled' })).ok);
  const first = await one('GET', '/overview');
  check('the client sees the month', first.periods?.length === 1 && first.periods[0].revenue === '18640.50', first);
  check('the other client does not', (await two('GET', '/overview')).periods?.length === 0);
  check('clients cannot reach the accounting', (await one('GET', books)).status === 404);
  check('a month is opened again', (await admin('POST', `${books}/open`, { month })).ok && (await admin('GET', base)).books.waiting === 1);

  const tasks = async () => (await admin('GET', base)).todos.filter((todo) => todo.kind === 'task');
  check('a task is added', (await admin('POST', `${base}/tasks`, { title: 'VAT return', due: '2027-01-31', repeat: 'month' })).ok && (await tasks()).length === 1);
  const [task] = await tasks();
  check('a finished task leaves the next one', (await admin('POST', `${base}/tasks/${task.id}`, { done: true })).ok && (await tasks())[0]?.due === '2027-02-28');
  check('and can be opened again', (await admin('POST', `${base}/tasks/${task.id}`, { done: false })).ok && (await tasks()).map((todo) => todo.due).join() === '2027-01-31');
  check('a note is saved', (await admin('POST', `${base}/notes`, { body: 'Internal' })).ok && (await admin('GET', `${base}/notes`)).notes?.length === 1);
  check('clients cannot read notes', (await one('GET', `${base}/notes`)).status === 404);
  check('without QuickBooks a client cannot send documents yet', (await one('GET', '/documents')).open === false);
  check('QuickBooks shows no connection', (await admin('GET', `${base}/quickbooks`)).connection === null);
  const bare = await admin('POST', '/clients', { name: `Test bare ${run}`, country: 'us' });
  ids.clients.push(bare.id);
  check('a client without portal access is created', Boolean(bare.id) && bare.link === null, bare);
  check('the client writes a message', (await one('POST', '/messages', { body: 'Hello from the test' })).ok);
  check('the team sees that it waits for an answer', (await admin('GET', base)).unanswered === 1);
  check('reading alone does not change that', (await admin('GET', `${base}/messages`)).messages?.length === 1 && (await admin('GET', base)).unanswered === 1);
  check('the team answers', (await admin('POST', `${base}/messages`, { body: 'Hello back' })).ok && (await admin('GET', base)).unanswered === 0);
  const history = (await admin('GET', `${base}/history`)).events;
  check('the history shows what happened', ['message', 'month_closed', 'client_created'].every((kind) => history.some((event) => event.kind === kind)), history);
  check('the client reads both', (await one('GET', '/messages')).messages?.length === 2);
  check('the other client reads none', (await two('GET', '/messages')).messages?.length === 0);
  check('clients cannot reach admin data', (await one('GET', '/clients')).status === 404);
  check('a client cannot sign in as admin', (await visitor('admin')('POST', '/login', { email: mail('one'), password })).status === 401);
  check('archiving signs the client out', (await admin('POST', `${base}/archive`, { archived: true })).ok && (await one('GET', '/overview')).status === 401);
  const owner = (await admin('GET', '/team')).people.find((person) => person.is_owner);
  check('the owner cannot be disabled', !owner || (await admin('POST', `/team/${owner.id}/status`, { status: 'disabled' })).status === 403);
  check('signing out works', (await admin('POST', '/logout', {})).ok && (await admin('GET', '/clients')).status === 401);
} finally {
  await db.batch([
    ['DELETE FROM portal.audit_log WHERE actor_id = $1 OR client_id = ANY($2::uuid[])', [ids.staff, ids.clients]],
    ['DELETE FROM portal.clients WHERE id = ANY($1::uuid[])', [ids.clients]],
    ['DELETE FROM portal.users WHERE id = $1', [ids.staff]],
    [`DELETE FROM portal.login_attempts WHERE at > now() - interval '10 minutes'`],
  ]);
}
console.log(failed ? `${failed} checks failed` : 'All checks passed');
process.exit(failed ? 1 : 0);
