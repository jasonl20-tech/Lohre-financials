// The small picture of a client: the Gravatar of its email address, otherwise the icon of its website. Our server
// fetches it and keeps a copy, so the admin area loads nothing from other servers. Gmail offers no public way to
// read somebody's profile picture.
import { HttpError } from './http.js';
import { sha256Hex } from './security.js';

const LARGEST = 300 * 1024;
const AGENT = 'Mozilla/5.0 (compatible; client-icon/1.0)';
// Addresses at these providers say nothing about a company's website
const MAILBOXES = /^(gmail|googlemail|outlook|hotmail|live|msn|yahoo|ymail|icloud|me|mac|aol|gmx|web|proton|protonmail|btinternet)\./;

/** A public https address, or null: no IP addresses, ports, sign-ins or names that exist only in examples. */
export function publicAddress(value, base) {
  let url;
  try { url = new URL(value, base); } catch { return null; }
  if (url.protocol === 'http:') url.protocol = 'https:';
  const host = url.hostname;
  if (url.protocol !== 'https:' || url.port || url.username || url.password) return null;
  if (!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/i.test(host) || /(^|\.)(example\.(com|org|net)|example|test|invalid|local|localhost|internal|arpa)$/i.test(host)) return null;
  return url;
}

/** Fetches an address with at most four redirects, each checked like the first. Returns { url, bytes } or null. */
async function load(address, accept) {
  let url = publicAddress(address);
  for (let hop = 0; url && hop < 5; hop += 1) {
    const response = await fetch(url, { redirect: 'manual', headers: { Accept: accept, 'User-Agent': AGENT }, signal: AbortSignal.timeout(6000) });
    if (response.status >= 300 && response.status < 400) { url = publicAddress(response.headers.get('Location') || '', url); continue; }
    if (!response.ok || !response.body) return null;
    const parts = [];
    let size = 0;
    for await (const part of response.body) {
      parts.push(part);
      size += part.length;
      if (size > LARGEST) break;
    }
    return { url, size, bytes: new Uint8Array(await new Blob(parts).arrayBuffer()) };
  }
  return null;
}

/** What kind of picture these bytes are. SVG is left out, because it can carry scripts. */
export function pictureType(bytes) {
  const starts = (...codes) => codes.every((code, index) => bytes[index] === code);
  if (starts(0x89, 0x50, 0x4e, 0x47)) return 'image/png';
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(0x47, 0x49, 0x46, 0x38)) return 'image/gif';
  if (starts(0x00, 0x00, 0x01, 0x00)) return 'image/x-icon';
  if (starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45) return 'image/webp';
  return null;
}

async function picture(address) {
  const file = await load(address, 'image/png,image/webp,image/jpeg,image/x-icon').catch(() => null);
  const type = file && file.size <= LARGEST && pictureType(file.bytes);
  return type ? { type, bytes: file.bytes } : null;
}

/** The icons a page names, the large ones for phones first. */
export function iconsOf(html) {
  const found = [];
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const value = (name) => { const hit = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag); return (hit?.[1] ?? hit?.[2] ?? hit?.[3] ?? '').replace(/&amp;/g, '&'); };
    const rel = value('rel').toLowerCase();
    const href = value('href');
    if (!href || !/\bicon\b|apple-touch-icon/.test(rel) || /mask-icon/.test(rel) || /\.svg(\?|$)/i.test(href)) continue;
    found.push({ href, size: rel.includes('apple') ? 180 : parseInt(value('sizes'), 10) || 16 });
  }
  return found.sort((a, b) => b.size - a.size).map(({ href }) => href);
}

async function websiteIcon(site) {
  const page = await load(site, 'text/html').catch(() => null);
  const base = page?.url || publicAddress(site);
  if (!base) return null;
  for (const href of [...(page ? iconsOf(new TextDecoder().decode(page.bytes)).slice(0, 3) : []), '/favicon.ico']) {
    const address = publicAddress(href, base);
    const found = address && await picture(address);
    if (found) return found;
  }
  return null;
}

/** emails: the company's own address and that of its contact. */
export async function findPicture({ emails, website }) {
  const known = emails.filter(Boolean).map((email) => email.trim().toLowerCase()).filter((email) => publicAddress(`https://${email.split('@')[1]}`));
  for (const email of known) {
    const found = await picture(`https://www.gravatar.com/avatar/${await sha256Hex(email)}?s=96&d=404`);
    if (found) return found;
  }
  const domain = known.map((email) => email.split('@')[1]).find((name) => !MAILBOXES.test(name));
  const site = website || (domain && `https://${domain}`);
  return site ? websiteIcon(site) : null;
}

/** After the answer of the client list: looks for the pictures of two clients that are new, changed or a month old. */
export function refreshPictures({ db, waitUntil }) {
  waitUntil((async () => {
    const due = await db.query(
      `SELECT c.id, c.email, c.website, x.email AS contact, concat_ws(' ', c.email, x.email, c.website) AS made_from
       FROM portal.clients c
       LEFT JOIN LATERAL (SELECT u.email FROM portal.users u WHERE u.client_id = c.id AND u.status = 'active' ORDER BY u.created_at LIMIT 1) x ON true
       LEFT JOIN portal.client_pictures p ON p.client_id = c.id
       WHERE c.archived_at IS NULL AND (p.client_id IS NULL OR p.looked_at < now() - interval '30 days' OR p.made_from <> concat_ws(' ', c.email, x.email, c.website))
       ORDER BY p.looked_at NULLS FIRST LIMIT 2`);
    for (const client of due) {
      const found = await findPicture({ emails: [client.email, client.contact], website: client.website });
      await db.query(
        `INSERT INTO portal.client_pictures (client_id, type, data, made_from) VALUES ($1, $2, decode($3, 'base64'), $4)
         ON CONFLICT (client_id) DO UPDATE SET type = EXCLUDED.type, data = EXCLUDED.data, made_from = EXCLUDED.made_from, looked_at = now()`,
        [client.id, found?.type || null, found ? btoa(Array.from(found.bytes, (byte) => String.fromCharCode(byte)).join('')) : null, client.made_from]);
    }
  })().catch((error) => console.error(`pictures: ${error.message}`)));
}

export async function ofClient({ db, params }) {
  const row = await db.one(`SELECT type, encode(data, 'base64') AS data FROM portal.client_pictures WHERE client_id = $1 AND data IS NOT NULL`, [params.id]);
  if (!row) throw new HttpError(404);
  return new Response(Uint8Array.from(atob(row.data.replace(/\s/g, '')), (char) => char.charCodeAt(0)), {
    headers: { 'Content-Type': row.type, 'Cache-Control': 'private, max-age=604800', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'X-Robots-Tag': 'noindex' },
  });
}
