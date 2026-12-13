// Cloudflare Pages Function: receives the contact form (POST /contact) and emails it to the firm.
//
// Settings in the Pages project (Settings > Variables and secrets):
//   CF_ACCOUNT_ID    account that owns the sending domain
//   EMAIL_API_TOKEN  secret, API token with the permission "Email Sending Write"
//   CONTACT_FROM     sender on the onboarded domain, e.g. website@lohregroup.com
//   CONTACT_TO       inbox that receives the messages (on the free plan: a verified destination address)
//
// Nothing is stored. Form content is never written to the logs.

const LIMITS = { name: 120, company: 160, email: 254, phone: 40, message: 5000 };
const COUNTRIES = { us: 'United States', uk: 'United Kingdom', dubai: 'Dubai (UAE)' };
const EMAIL = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/;
const FALLBACK = 'Please email us at inquire@lohregroup.com.';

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
    form = await request.formData();
  } catch {
    return fail(400, `Your message could not be read. ${FALLBACK}`);
  }

  // Hidden field: people never see it, bots fill it in. Answer as if it had worked.
  if (text(form, 'website')) return success(wantsJson, request);

  const data = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = text(form, field);
    if (value.length > max) return fail(422, `The field "${field}" is too long (maximum ${max} characters).`);
    data[field] = field === 'message' ? value : value.replace(/\s+/g, ' ');
  }
  if (!data.name) return fail(422, 'Please enter your name.');
  if (!EMAIL.test(data.email)) return fail(422, 'Please enter a valid email address.');
  const country = COUNTRIES[text(form, 'country')] || 'Not given';

  if (!env.CF_ACCOUNT_ID || !env.EMAIL_API_TOKEN || !env.CONTACT_FROM || !env.CONTACT_TO) {
    console.error('contact: email settings are missing');
    return fail(503, `Your message could not be sent. ${FALLBACK}`);
  }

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
    if (!res.ok || !result?.success || undelivered) {
      console.error('contact: sending failed', res.status, (result?.errors || []).map((e) => e.code).join(','));
      return fail(502, `Your message could not be sent. ${FALLBACK}`);
    }
  } catch {
    console.error('contact: email service not reachable');
    return fail(502, `Your message could not be sent. ${FALLBACK}`);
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
