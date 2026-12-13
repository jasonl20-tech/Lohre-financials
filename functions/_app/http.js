// Responses, headers and request reading shared by the client portal and the admin area.

/** Thrown anywhere in the API to answer with that status. The message is shown to the person. */
export class HttpError extends Error {
  constructor(status, message = '') {
    super(message);
    this.status = status;
  }
}

// Nothing loads from other sites, nothing runs inline, nobody may frame these pages. They frame only documents of ours.
const CSP = "default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

/** Headers of everything the portal and the admin area send. It is never cached and never indexed. */
function headersFor(url, type) {
  const headers = new Headers({
    'Content-Type': type,
    // no-transform: Cloudflare must not rewrite these pages (it would hide email addresses behind a script)
    'Cache-Control': 'no-store, no-transform',
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  if (url.protocol === 'https:') headers.set('Strict-Transport-Security', 'max-age=31536000');
  return headers;
}

export const page = (url, document) => new Response(document, { headers: headersFor(url, 'text/html; charset=utf-8') });

export function json(url, data, status = 200, cookie = '') {
  const headers = headersFor(url, 'application/json; charset=utf-8');
  if (cookie) headers.append('Set-Cookie', cookie);
  return new Response(JSON.stringify(data), { status, headers });
}

// What a browser shows without running anything in it. Every other file is only offered for download.
const SHOWN = ['application/pdf', 'image/png', 'image/jpeg', 'image/gif'];

/** A document of a client, for the preview in our pages. */
export function fileAnswer(url, { body, type, name }) {
  const shown = SHOWN.includes(type);
  const headers = headersFor(url, shown ? type : 'application/octet-stream');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  // Browsers show a PDF with a viewer of their own, which does not work under the policy of our pages
  headers.set('Content-Security-Policy', "frame-ancestors 'self'");
  headers.set('Content-Disposition', `${shown ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name)}`);
  return new Response(body, { headers });
}

/** Sends the browser to another address. Nothing is looked up for it. */
export const moved = (location, status = 302) => new Response(null, {
  status, headers: { Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow' },
});

/** A change counts only if the browser says it was sent from a page of this very site. */
export const sentFromThisSite = (request, url) => request.headers.get('Origin') === url.origin;

export const FORM_LIMIT = 64 * 1024;

/**
 * The body of a request as bytes. Reading stops with a 413 as soon as it grows past the limit,
 * also when the sender did not say how much is coming.
 */
export async function readBody(request, limit = FORM_LIMIT) {
  if (Number(request.headers.get('Content-Length') || 0) > limit) throw new HttpError(413);
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => {});
      throw new HttpError(413);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.byteLength; }
  return bytes;
}

/** The JSON object of a request. */
export async function readJson(request) {
  if (!/^application\/json\b/i.test(request.headers.get('Content-Type') || '')) throw new HttpError(415);
  const bytes = await readBody(request);
  if (!bytes.length) return {};
  let data;
  try { data = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw new HttpError(400); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new HttpError(400);
  return data;
}

/** The fields and files of a form. */
export async function readForm(request, limit) {
  const type = request.headers.get('Content-Type') || '';
  if (!/^multipart\/form-data\b/i.test(type)) throw new HttpError(415);
  const bytes = await readBody(request, limit);
  try { return await new Response(bytes, { headers: { 'Content-Type': type } }).formData(); } catch { throw new HttpError(400); }
}

/** One line of text: trimmed, inner whitespace collapsed. */
export const line = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
/** Several lines of text: trimmed, line ends unified. */
export const lines = (value) => String(value ?? '').replace(/\r\n?/g, '\n').trim();

export const EMAIL = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
