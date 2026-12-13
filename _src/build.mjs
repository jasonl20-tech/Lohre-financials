// Builds every page for every country version. Run from the project folder:  node _src/build.mjs
//
// The finished pages are written to the project root, because Cloudflare Pages publishes the root
// as it is. Edit the files in _src, never the generated pages. Not generated: 404.html,
// legal-notice/, privacy/ and message-sent/, which exist once for all countries.
//
// Two kinds of sources:
//   _src/pages/*.html     pages with their own layout (home, pricing, contact ...)
//   _src/content/*.mjs    pages made of building blocks (services, industries, guides ...)
//
// The build stops with a message if a title or description is too long, if two pages share a
// title, if a link in the menu points nowhere, or if British spelling is left on a US page.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, americanSpelling, britishLeft, regions } from './regions.mjs';
import { alternates, layout } from './layout.mjs';
import { figures } from './figures.mjs';
import { FOOTER, MENU, UPDATED } from './site.mjs';
import { cta, money, plain, renderArticle, renderBlocks, renderFaqPage, renderGlossary, renderHub, renderSheet, renderSitemap } from './blocks.mjs';
import content from './content/index.mjs';

const src = dirname(fileURLToPath(import.meta.url));
const root = join(src, '..');
const read = (path) => readFileSync(join(src, path), 'utf8');
const coversDir = process.argv.includes('--covers') ? join(root, '_covers') : null;

// ---------- Sources ----------

const partials = Object.fromEntries(
  readdirSync(join(src, 'partials')).map((f) => [f.replace('.html', ''), read(`partials/${f}`).trimEnd()]),
);
const templates = readdirSync(join(src, 'pages')).filter((f) => f.endsWith('.html')).map((f) => {
  const [head, ...rest] = read(`pages/${f}`).split('\n---\n');
  const meta = Object.fromEntries(head.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]));
  if (!meta.slug) throw new Error(`${f}: slug missing`);
  return { ...meta, scripts: (meta.scripts || '').split(' ').filter(Boolean), template: rest.join('\n---\n').trimEnd(), file: f };
});

const ORDER = ['home', 'hub', 'service', 'solution', 'industry', 'company', 'guide', 'resource'];
const pages = [...templates, ...content].sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group));
const bySlug = new Map();
for (const p of pages) {
  if (bySlug.has(p.slug)) throw new Error(`Two pages share the address ${p.slug}`);
  if (!ORDER.includes(p.group)) throw new Error(`${p.slug}: unknown group "${p.group}"`);
  if (!p.nav || !p.title || !p.description) throw new Error(`${p.slug}: nav, title and description are required`);
  if (americanSpelling(p.slug) !== p.slug) throw new Error(`${p.slug}: the address would change on the US version`);
  bySlug.set(p.slug, p);
}
const site = {
  pages,
  get(slug, soft = false) {
    const p = bySlug.get(slug);
    if (!p && !soft) throw new Error(`No page at ${slug}`);
    return p;
  },
};
for (const address of [...MENU.flatMap((m) => [m.href, ...(m.cols || []).flatMap((c) => c.links)]), ...FOOTER.flatMap((c) => c.links || [])]) site.get(address);

// ---------- Images ----------

// Photos written as a plain <img> in a template are served as WebP in two sizes where those files exist
// (assets/name-600.webp, assets/name-1200.webp); the JPEG stays as the fallback.
const webpSizes = {};
for (const f of readdirSync(join(root, 'assets'))) {
  const m = f.match(/^(.+)-(\d+)\.webp$/);
  if (m) (webpSizes[m[1]] ||= []).push(Number(m[2]));
}
function responsiveImages(html) {
  return html
    .replace(/(<picture>\s*(?:<source[^>]*>\s*)*)?<img([^>]*?) src="\/assets\/([\w-]+)\.jpg"([^>]*)>/g, (all, inPicture, before, name, after) => {
      const sizes = (webpSizes[name] || []).sort((x, y) => x - y);
      if (inPicture || !sizes.length) return all;
      const shown = /pillar-photo/.test(before + after) ? '(max-width: 880px) 100vw, 33vw' : '(max-width: 980px) 100vw, 50vw';
      return `<picture><source type="image/webp" srcset="${sizes.map((w) => `/assets/${name}-${w}.webp ${w}w`).join(', ')}" sizes="${shown}"><img${before} src="/assets/${name}.jpg"${after}></picture>`;
    })
    // The large screenshot of the client portal has a half-size version for small screens
    .replace(/<img([^>]*?) src="\/assets\/client-portal\.webp"([^>]*)>/g, (all, before, after) => (/srcset=/.test(all) ? all
      : `<img${before} src="/assets/client-portal.webp" srcset="/assets/client-portal-1200.webp 1200w, /assets/client-portal.webp 2400w" sizes="(max-width: 1200px) 100vw, 1152px"${after}>`));
}

// ---------- Texts ----------

const pick = (value, region) => (value && typeof value === 'object' && !Array.isArray(value) && 'default' in value ? (value[region.key] ?? value.default) : value);

function tokens(template, values, cur) {
  return String(template)
    // {{> pillars}} inserts a partial; {{> pillars h2}} also turns its h3 headings into h2,
    // for a page where the partial comes straight after the h1
    .replace(/\{\{> ([\w-]+)(?: (h[2-4]))?\}\}/g, (_, name, tag) => {
      if (!(name in partials)) throw new Error(`Unknown partial: ${name}`);
      return tag ? partials[name].replace(/<(\/?)h3>/g, `<$1${tag}>`) : partials[name];
    })
    .replace(/\{\{money (\d+)\}\}/g, (_, amount) => cur(Number(amount)))
    .replace(/\{\{([\w.]+)\}\}/g, (_, path) => {
      const value = path.split('.').reduce((o, k) => o?.[k], values);
      if (value === undefined) throw new Error(`Unknown value: ${path}`);
      return value;
    });
}

// "Revenue" -> "revenue", but "VAT control account" stays as it is
const lowerTerms = (region) => Object.fromEntries(Object.entries(region.terms).map(([k, v]) => [k, /^[A-Z]{2}/.test(v) ? v : v[0].toLowerCase() + v.slice(1)]));
const length = (html) => plain(html).length;
const BRAND = ' | Lohre &amp; Co.';
function seoTitle(page, region, text) {
  const raw = pick(page.title, region);
  if (raw.includes('{{in}}')) {
    const fits = region.inVariants.map((v) => text(raw.replace('{{in}}', v)) + BRAND);
    return fits.find((t) => length(t) <= 60) || fits[0];
  }
  const title = text(raw);
  return title.includes('Lohre') ? title : `${title} | ${region.brand}`;
}

// The country is written out ("in the United Kingdom") unless that makes the description too long
function seoDescription(page, region, text) {
  const raw = pick(page.description, region);
  const fits = [region.inCountry, ...region.inShort].map((v) => text(raw.replaceAll('{{inCountry}}', v)));
  return fits.find((d) => length(d) <= 160) || fits[0];
}

// ---------- Pages ----------

const problems = [];
const seen = { title: new Map(), description: new Map() };
const written = new Set();
const write = (path, data) => {
  const out = join(root, path);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, data);
  written.add(path);
};

const industries = pages.filter((p) => p.group === 'industry');

for (const region of regions) {
  const cur = money({ region }).cur;
  const selected = Object.fromEntries(['us', 'uk', 'dubai'].map((c) => [c, c === region.formCountry]));
  const values = {
    ...region,
    base: region.path,
    selected,
    formCountryLabel: { us: 'United States', uk: 'United Kingdom', dubai: 'Dubai (UAE)' }[region.formCountry] || 'Select country',
    figure: figures(region),
    lower: lowerTerms(region),
  };
  const text = (value) => tokens(pick(value, region), values, cur);
  const entry = (tag, cls) => industries.map((i) => `        <li class="${cls}">
          <${tag}><a href="${region.path}${i.slug}">${text(i.nav)}</a></${tag}>
          <p>${text(i.card)}</p>
        </li>`).join('\n');
  values.cta = cta({ region }, 'section-paper');
  values.ctaWhite = cta({ region }, '');
  values.industrySlides = entry('h3', 'slide');
  values.industryRows = entry('h2', 'industry');
  values.serviceGroups = MENU[0].cols.map((col) => `          <div class="link-group">
            <h3>${col.title}</h3>
            <ul>
${col.links.map((address) => `              <li><a href="${region.path}${address}"><span>${text(site.get(address).nav)}</span><small>${text(site.get(address).card)}</small></a></li>`).join('\n')}
            </ul>
          </div>`).join('\n');

  for (const page of pages) {
    const ctx = { region, site, text, faq: [], terms: null, updated: UPDATED };
    let main;
    if (page.template) {
      main = tokens(page.template, values, cur);
      // Questions on pages with their own layout also go into the structured data
      for (const [, q, a] of main.matchAll(/<details>\s*<summary>(.*?)<\/summary>\s*<p>(.*?)<\/p>\s*<\/details>/gs)) ctx.faq.push([plain(q), plain(a)]);
    } else {
      const render = { article: renderArticle, glossary: renderGlossary, faq: renderFaqPage, hub: renderHub, sitemap: renderSitemap }[page.type];
      main = render ? render(page, ctx) : renderBlocks(page.blocks, ctx);
    }
    const title = seoTitle(page, region, text);
    const description = seoDescription(page, region, text);
    const name = page.slug.split('/').filter(Boolean).pop();
    const image = page.group === 'guide' && page.cover?.kind === 'sheet' ? `/assets/covers/${name}.jpg` : null;
    let html = layout({
      region, page, title, description, main, site,
      extra: { faq: ctx.faq, terms: ctx.terms, headline: plain(text(page.h1 || page.nav)), image, text },
    });
    html = responsiveImages(html);
    if (region.key === 'us') {
      html = americanSpelling(html);
      const left = html.replace(/<script type="application\/ld\+json">.*?<\/script>/s, '').replace(/<[^>]+>/g, ' ').match(britishLeft);
      if (left) problems.push(`${region.path}${page.slug}: British spelling left on the US page: "${left[0]}"`);
    }
    const where = `${region.path}${page.slug}`;
    if (length(title) > 60) problems.push(`${where}: title has ${length(title)} characters (60 at most): ${plain(title)}`);
    if (length(description) > 160) problems.push(`${where}: description has ${length(description)} characters (160 at most)`);
    if (length(description) < 110) problems.push(`${where}: description has only ${length(description)} characters (110 at least)`);
    if ((html.match(/<h1[ >]/g) || []).length !== 1) problems.push(`${where}: needs exactly one h1`);
    // Titles are unique everywhere. A description may repeat only on the same page of another country.
    if (seen.title.has(title)) problems.push(`${where}: same title as ${seen.title.get(title)}`);
    seen.title.set(title, where);
    if (seen.description.has(description) && seen.description.get(description) !== page.slug) problems.push(`${where}: same description as ${seen.description.get(description)}`);
    seen.description.set(description, page.slug);
    write(join(region.path.slice(1), page.slug.slice(1), 'index.html'), html);

    // Cover images of the guides are rendered from these pages (node _src/build.mjs --covers), then deleted
    if (coversDir && region.key === 'default' && image) {
      const tone = ['ink', 'rose', 'paper'][pages.filter((p) => p.group === 'guide').indexOf(page) % 3];
      mkdirSync(join(coversDir, name), { recursive: true });
      writeFileSync(join(coversDir, name, 'index.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Cover</title>
<link rel="stylesheet" href="/assets/styles.css"><link rel="stylesheet" href="/_covers/cover.css"></head>
<body class="cover cover--${tone}"><div class="cover-stage">${renderSheet({ ...page.cover, note: false }, ctx, { stage: false })}</div></body></html>`);
    }
  }
}

if (coversDir) {
  // Image shown when a page is shared (assets/og.jpg, 1200 x 630)
  mkdirSync(join(coversDir, 'og'), { recursive: true });
  writeFileSync(join(coversDir, 'og', 'index.html'), `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Share image</title>
<link rel="stylesheet" href="/assets/styles.css"><link rel="stylesheet" href="/_covers/cover.css"></head>
<body class="og"><img class="og-logo" src="/assets/logo-white.svg?v=2" alt=""><p class="og-line">Accounting you can <span>rely on.</span></p><p class="og-foot">QuickBooks Online accounting for businesses in the US, the UK and the UAE</p></body></html>`);
  writeFileSync(join(coversDir, 'cover.css'), `html, body { margin: 0; }
.og { display: flex; flex-direction: column; box-sizing: border-box; width: 1200px; height: 630px; overflow: hidden; padding: 72px 84px 68px; background: #2c2830; }
.og-logo { width: auto; height: 78px; align-self: flex-start; }
.og-line { margin: auto 0 28px; color: #fff; font-size: 104px; font-weight: 500; line-height: 1; letter-spacing: -0.045em; }
.og-line span { color: rgba(255, 255, 255, 0.5); }
.og-foot { margin: 0; color: #e6c3b5; font-size: 27px; letter-spacing: -0.01em; }
.cover { display: grid; place-items: center; width: 1200px; height: 800px; overflow: hidden; }
.cover--ink { background: #2c2830; } .cover--rose { background: #e6c3b5; } .cover--paper { background: #e9e2dc; }
.cover-stage { width: 860px; }
.cover .sheet { max-width: none; padding: 44px 48px; box-shadow: 0 24px 64px rgba(20, 17, 23, 0.28); }
.cover .sheet-title { font-size: 30px; } .cover .sheet-sub { font-size: 19px; }
.cover .sheet table { font-size: 21px; } .cover .sheet thead th { font-size: 18px; }
.cover .sheet th, .cover .sheet td { padding-top: 16px; padding-bottom: 16px; }
.cover:has(tbody tr:nth-child(8)) .sheet { padding: 34px 44px; }
.cover:has(tbody tr:nth-child(8)) .sheet th, .cover:has(tbody tr:nth-child(8)) .sheet td { padding-top: 10px; padding-bottom: 10px; }
`);
}

// ---------- Files for search engines ----------

const urls = pages.flatMap((page) => regions.map((r) => `  <url>
    <loc>${SITE}${r.path}${page.slug}</loc>
    <lastmod>${UPDATED}</lastmod>
${alternates(page.slug).map((a) => `    <xhtml:link rel="alternate" hreflang="${a.code}" href="${a.href}"/>`).join('\n')}
  </url>`));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`);

// Short description of the website for AI assistants (llms.txt convention)
const defaults = regions[0];
const say = (value) => plain(tokens(pick(value, defaults), { ...defaults, base: '', lower: lowerTerms(defaults) }, money({ region: defaults }).cur));
const listOf = (group) => pages.filter((p) => p.group === group).map((p) => `- [${say(p.nav)}](${SITE}${p.slug}): ${say(p.card || p.description)}`).join('\n');
write('llms.txt', `# Lohre & Co. Financial Group

> Accounting firm that keeps the books of businesses in the United States, the United Arab Emirates (Dubai) and the United Kingdom in QuickBooks Online. Monthly bookkeeping, annual evaluations, setup and cleanup. More than 96 clients and three years of experience. Working languages: English and German. Contact: inquire@lohregroup.com

Country versions with local currency and wording: ${regions.filter((r) => r.path).map((r) => `${SITE}${r.path}/ (${r.label})`).join(', ')}.
The firm does not prepare tax returns and does not give tax advice; it hands the figures to the client's tax adviser.

## Services
${listOf('service')}

## Ways to work with us
${listOf('solution')}

## Industries
${listOf('industry')}

## Company
${listOf('company')}

## Guides
${listOf('guide')}
`);

// Remove pages that an earlier build wrote and this one no longer does
const listFile = join(src, 'generated.txt');
if (existsSync(listFile)) {
  for (const path of readFileSync(listFile, 'utf8').split('\n').filter(Boolean)) {
    if (written.has(path)) continue;
    rmSync(join(root, path), { force: true });
    try { rmdirSync(dirname(join(root, path))); } catch { /* folder still has other pages */ }
  }
}
writeFileSync(listFile, `${[...written].sort().join('\n')}\n`);

if (problems.length) {
  console.error(`${problems.length} problems:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`${written.size - 2} pages (${pages.length} per country version), sitemap.xml and llms.txt written`);
