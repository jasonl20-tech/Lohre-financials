// Random tokens, hashes and cookies. Everything here uses the Web Crypto API of the runtime.

const encoder = new TextEncoder();

const toHex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
const toBase64 = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));

/** 32 random bytes as 43 URL-safe characters: session cookies and one-time links. */
export function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toBase64(bytes.buffer).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const isToken = (value) => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);

/** Tokens are stored as SHA-256 only, so a copy of the database signs nobody in. */
export async function sha256Hex(text) {
  return toHex(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
}

async function hmac(keyBytes, message) {
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', key, encoder.encode(message));
}

/**
 * What the database gets instead of the password itself: a fixed-length digest. The database then
 * hashes it with bcrypt (see auth.js). This keeps the password out of the database connection and
 * out of bcrypt's 72-byte limit.
 */
export async function passwordDigest(password) {
  return toBase64(await hmac(encoder.encode('lohre-portal/password/v1'), password.normalize('NFKC')));
}

/**
 * Hash of an email or network address for the attempt counters. The key comes from a secret the
 * app holds anyway, so the stored hashes cannot be turned back into addresses from the table alone.
 */
export async function keyedHash(env, label, value) {
  const secret = await crypto.subtle.digest('SHA-256', encoder.encode(`lohre-portal/hash-key/v1\n${env.APP_SECRET || env.DATABASE_URL}`));
  return toHex(await hmac(secret, `${label}\n${value}`));
}

/** A mark that only someone who knows the secret can make, for the cookie of the website's own password. */
export const keyedMark = async (secret, message) => toHex(await hmac(encoder.encode(`lohre-website/v1\n${secret.normalize('NFKC')}`), message));

/**
 * Encrypts a text that has to be read again later (the QuickBooks tokens), with AES-256-GCM. The key
 * comes from APP_SECRET, which lies outside the database. label says what the text belongs to: it
 * can only be opened with the same label, so entries cannot be swapped between rows.
 */
export async function seal(env, label, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(label) }, await sealKey(env), encoder.encode(text)));
  const bytes = new Uint8Array(iv.length + sealed.length);
  bytes.set(iv);
  bytes.set(sealed, iv.length);
  return `v1.${toBase64(bytes.buffer)}`;
}

export async function unseal(env, label, value) {
  const bytes = Uint8Array.from(atob(String(value).slice(3)), (char) => char.charCodeAt(0));
  const text = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: encoder.encode(label) }, await sealKey(env), bytes.slice(12));
  return new TextDecoder().decode(text);
}

async function sealKey(env) {
  if (!env.APP_SECRET) throw new Error('APP_SECRET is not set');
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(`lohre-portal/seal-key/v1\n${env.APP_SECRET}`));
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export function readCookie(request, name) {
  for (const part of (request.headers.get('Cookie') || '').split(';')) {
    const at = part.indexOf('=');
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return '';
}

/**
 * The network address of the visitor as Cloudflare reports it. An IPv6 address is cut to its /64
 * network: one connection owns that whole range and would otherwise look like endless visitors.
 */
export function clientAddress(request) {
  const address = (request.headers.get('CF-Connecting-IP') || '').trim().toLowerCase();
  if (!address) return 'unknown';
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(address);
  if (mapped) return mapped[1];
  if (!address.includes(':')) return address;
  const [head, tail = ''] = address.split('::');
  const before = head ? head.split(':') : [];
  const after = tail ? tail.split(':') : [];
  const groups = address.includes('::') ? [...before, ...Array(Math.max(0, 8 - before.length - after.length)).fill('0'), ...after] : before;
  return `${groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}
