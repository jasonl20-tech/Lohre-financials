// Cloudflare Pages Function: receives the contact form of the website (POST /contact).
//
// The inquiry is stored in the database and shown in the admin area under Inquiries.
// When email sending is set up, it is also emailed to the firm. One of the two is enough.
//
// Settings in the Pages project (Settings > Variables and secrets):
//   DATABASE_URL     secret, the Postgres connection the portal and the admin area use too
//   CF_ACCOUNT_ID    account that owns the sending domain
//   EMAIL_API_TOKEN  secret, API token with the permission "Email Sending Write"
//   CONTACT_FROM     sender on the onboarded domain, e.g. website@lohregroup.com
//   CONTACT_TO       inbox that receives the messages (on the free plan: a verified destination address)
//
// Form content is never written to the logs.
import { createDb } from './_app/db.js';
import { readBody } from './_app/http.js';
import { clientAddress, keyedHash } from './_app/security.js';

const LIMITS = { name: 120, company: 160, email: 254, phone: 40, message: 5000 };
const COUNTRIES = { us: 'United States', uk: 'United Kingdom', dubai: 'Dubai (UAE)' };
const COUNTRY_CODES = { us: 'us', uk: 'uk', dubai: 'uae' }; // as the database stores them
const PER_HOUR = 5; // inquiries one sender can leave in an hour
const PER_DAY = 300; // inquiries the website takes in a day altogether; beyond that people are asked to email
const BODY_LIMIT = 64 * 1024; // far more than the form can produce
const EMAIL = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/;
const FALLBACK = 'Please email us at inquire@lohregroup.com.';
const FALLBACK_DE = 'Bitte schreiben Sie an inquire@lohregroup.com.';
const FIELDS_DE = { name: 'Name', company: 'Firma', email: 'E-Mail', phone: 'Telefon', message: 'Nachricht' };

export async function onRequestPost({ request, env }) {
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json');
  const fail = (status, error) => reply(wantsJson, status, error);

  // Only accept submissions from this website
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return fail(403, `Your message could not be accepted. ${FALLBACK}`);
  }

  let form;
  try {
    // Read with a hard size limit, then let the runtime take the form apart
    const bytes = await readBody(request, BODY_LIMIT);
    form = await new Response(bytes, { headers: { 'Content-Type': request.headers.get('Content-Type') || '' } }).formData();
  } catch (error) {
    if (error?.status === 413) return fail(413, `Your message is too long. ${FALLBACK}`);
    return fail(400, `Your message could not be read. ${FALLBACK}`);
  }

  // Hidden field: people never see it, bots fill it in. Answer as if it had worked.
  if (text(form, 'website')) return success(wantsJson, request);

  // The German pages send lang=de along and get their answers in German
  const say = (english, german) => (text(form, 'lang') === 'de' ? german : english);

  const data = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = text(form, field);
    if (value.length > max) return fail(422, say(`The field "${field}" is too long (maximum ${max} characters).`, `Das Feld „${FIELDS_DE[field]}“ ist zu lang (höchstens ${max} Zeichen).`));
    data[field] = field === 'message' ? value : value.replace(/\s+/g, ' ');
  }
  if (!data.name) return fail(422, say('Please enter your name.', 'Bitte geben Sie Ihren Namen ein.'));
  if (!EMAIL.test(data.email)) return fail(422, say('Please enter a valid email address.', 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'));
  const countryKey = text(form, 'country');
  const country = COUNTRIES[countryKey] || 'Not given';

  // 1. Keep the inquiry for the admin area
  let stored = false;
  if (env.DATABASE_URL) {
    try {
      const db = createDb(env.DATABASE_URL);
      const sender = await keyedHash(env, 'address', clientAddress(request));
      const results = await db.batch([
        // The sender hash only limits floods and is forgotten after a day
        [`UPDATE portal.inquiries SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at < now() - interval '1 day'`],
        [`INSERT INTO portal.inquiries (name, company, email, phone, country, message, ip_hash)
          SELECT $1, $2, $3, $4, $5, $6, $7
          WHERE (SELECT count(*) FROM portal.inquiries WHERE ip_hash = $7 AND created_at > now() - interval '1 hour') < $8
            AND (SELECT count(*) FROM portal.inquiries WHERE created_at > now() - interval '1 day') < $9
          RETURNING id`,
          [data.name, data.company || null, data.email, data.phone || null, COUNTRY_CODES[countryKey] || null, data.message || null, sender, PER_HOUR, PER_DAY]],
      ]);
      if (!results[1].length) return fail(429, say(`Too many messages arrived in a short time. ${FALLBACK}`, `In kurzer Zeit kamen zu viele Nachrichten an. ${FALLBACK_DE}`));
      stored = true;
    } catch (error) {
      console.error('contact: storing failed', error?.code || '');
    }
  }

  // 2. Email it to the firm, when sending is set up
  const mailReady = env.CF_ACCOUNT_ID && env.EMAIL_API_TOKEN && env.CONTACT_FROM && env.CONTACT_TO;
  let mailed = false;
  if (mailReady) {
    const body = [
      `Name: ${data.name}`,
      `Company: ${data.company || '-'}`,
      `Email: ${data.email}`,
      `Phone: ${data.phone || '-'}`,
      `Country: ${country}`,
      '',
      data.message || '(no message)',
    ].join('\n');
    try {
      const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: { address: env.CONTACT_FROM, name: 'Lohre & Co. website' },
          to: env.CONTACT_TO,
          reply_to: data.email,
          subject: `Website inquiry from ${data.company || data.name}`,
          text: body,
        }),
      });
      const result = await res.json().catch(() => null);
      const sent = result?.result;
      const undelivered = (sent?.permanent_bounces?.length || 0) + (sent?.suppressed_recipients?.length || 0);
      if (res.ok && result?.success && !undelivered) mailed = true;
      else console.error('contact: sending failed', res.status, (result?.errors || []).map((e) => e.code).join(','));
    } catch {
      console.error('contact: email service not reachable');
    }
  }

  if (!stored && !mailed) {
    if (!env.DATABASE_URL && !mailReady) console.error('contact: neither the database nor email sending is set up');
    return fail(mailReady ? 502 : 503, say(`Your message could not be sent. ${FALLBACK}`, `Ihre Nachricht konnte nicht gesendet werden. ${FALLBACK_DE}`));
  }
  return success(wantsJson, request);
}

function text(form, field) {
  const value = form.get(field);
  return typeof value === 'string' ? value.trim() : '';
}

function success(wantsJson, request) {
  if (wantsJson) return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  return Response.redirect(new URL('/message-sent/', request.url).href, 303);
}

function reply(wantsJson, status, error) {
  const headers = { 'Cache-Control': 'no-store' };
  if (wantsJson) return Response.json({ ok: false, error }, { status, headers });
  return new Response(error, { status, headers: { ...headers, 'Content-Type': 'text/plain; charset=utf-8' } });
}
