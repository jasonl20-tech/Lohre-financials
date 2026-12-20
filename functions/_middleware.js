// Runs before every other function. While the secret SITE_PASSWORD is set in the Pages project, the public
// website answers visitors from Germany with a plain error page. Whoever knows the password opens /unlock/
// once and then sees the website in that browser. Without the secret the website is open to everyone.
//
// The client portal and the admin area have their own sign-in and are never touched by this.
import { hostsOf } from './_app/hosts.js';
import { moved, readBody } from './_app/http.js';
import { keyedMark, readCookie } from './_app/security.js';

const CLOSED_COUNTRY = 'DE';
const COOKIE = 'site_open';
const DAYS = 180;

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const hosts = hostsOf(url);
  if (hosts.area !== 'site' || !env.SITE_PASSWORD) return context.next();

  const country = hosts.local ? request.headers.get('X-Test-Country') : request.cf?.country;
  const mark = await keyedMark(env.SITE_PASSWORD, 'website');
  const open = country !== CLOSED_COUNTRY || readCookie(request, COOKIE) === mark;

  if (url.pathname.replace(/\/$/, '') === '/unlock') {
    if (open) return moved('/', 303);
    if (request.method !== 'POST') return bare(request, 200, 'Passwort', form(''));
    let password = '';
    try {
      const bytes = await readBody(request, 4096);
      const sent = await new Response(bytes, { headers: { 'Content-Type': request.headers.get('Content-Type') || '' } }).formData();
      password = String(sent.get('password') || '').trim();
    } catch { /* not a form: counts as a wrong password */ }
    // Marks are compared, not the passwords: how long that takes says nothing about the password
    if (await keyedMark(password, 'website') !== mark) return bare(request, 403, 'Passwort', form('<p>Das Passwort stimmt nicht.</p>'));
    const answer = moved('/', 303);
    answer.headers.append('Set-Cookie', `${COOKIE}=${mark}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; SameSite=Lax${hosts.local ? '' : '; Secure'}`);
    return answer;
  }

  if (open) return context.next();
  return bare(request, 503, '503 Service Unavailable', '<h1>503 Service Unavailable</h1>\n<p>The server is not available.</p>');
}

const form = (message) => `<form method="post" action="/unlock/">
<p><label>Passwort <input name="password" type="password" autocomplete="current-password" maxlength="200" required autofocus></label> <button>OK</button></p>
${message}</form>`;

/** A page without any name, logo or style. The empty icon keeps browsers from asking for the one of the website. */
function bare(request, status, title, body) {
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="icon" href="data:,">
</head>
<body>
${body}
</body>
</html>
`;
  return new Response(request.method === 'HEAD' ? null : html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'Content-Security-Policy': "default-src 'none'; img-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
      'Referrer-Policy': 'same-origin',
    },
  });
}
