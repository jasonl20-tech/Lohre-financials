// Writes the finished website: every page for every country version, sitemap.xml and llms.txt.
// scripts/build.mjs runs this after Vite has bundled it for Node.
//
// The three German pages (content/german.js) exist once, under /de/. Pages with only: 'us' (content/local.js)
// exist in that country version alone.
//
// The build stops with a message if a title or description is too long, if two pages share a title,
// if a link in the menu points nowhere, or if British spelling is left on a US page.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { Blocks } from './blocks.jsx';
import content from './content/index.js';
import german from './content/german.js';
import { Frame, GermanFrame, Html, Meta, SlimFrame } from './Document.jsx';
import fixed from './fixed/index.js';
import ownPages from './pages/index.js';
import { Site } from './parts.jsx';
import { SITE, americanSpelling, britishLeft, regions } from './regions.js';
import { alternates, descriptionOf, structuredData, titleOf } from './seo.js';
import { Contact } from './sections.jsx';
import { FOOTER, MENU, UPDATED } from './structure.js';
import { Article, FaqPage, Glossary, Hub, Sitemap } from './templates.jsx';
import { plain, textFor } from './texts.js';

const ORDER = ['home', 'hub', 'service', 'solution', 'industry', 'company', 'guide', 'resource'];
const TEMPLATES = { article: Article, faq: FaqPage, glossary: Glossary, hub: Hub, sitemap: Sitemap };

/** All pages of one country version, checked: every address once, every link in the menus leads somewhere. */
function collect() {
  const pages = [...ownPages, ...content].sort((a, b) => ORDER.indexOf(a.group) - ORDER.indexOf(b.group));
  const bySlug = new Map();
  for (const page of pages) {
    if (bySlug.has(page.slug)) throw new Error(`Two pages share the address ${page.slug}`);
    if (!ORDER.includes(page.group)) throw new Error(`${page.slug}: unknown group "${page.group}"`);
    if (!page.nav || !page.title || !page.description) throw new Error(`${page.slug}: nav, title and description are required`);
    if (americanSpelling(page.slug) !== page.slug) throw new Error(`${page.slug}: the address would change on the US version`);
    bySlug.set(page.slug, page);
  }
  const site = {
    pages,
    get(slug, soft = false) {
      const page = bySlug.get(slug);
      if (!page && !soft) throw new Error(`No page at ${slug}`);
      return page;
    },
  };
  for (const slug of [...MENU.flatMap((item) => [item.href, ...(item.cols || []).flatMap((col) => col.links)]), ...FOOTER.flatMap((col) => col.links || [])]) site.get(slug);
  return site;
}

function Content({ page }) {
  if (page.Component) return <page.Component />;
  const Template = TEMPLATES[page.type];
  return Template ? <Template page={page} /> : <Blocks blocks={page.blocks} />;
}

/** Whether a page is part of a country version. */
const isIn = (page, region) => !page.only || page.only === region.key;

const document = (element) => `<!DOCTYPE html>\n${renderToStaticMarkup(element)}\n`;

export function renderSite({ dist, files }) {
  const site = collect();
  const problems = [];
  const titles = new Map();
  const descriptions = new Map();
  let count = 0;
  const write = (path, data) => {
    mkdirSync(dirname(join(dist, path)), { recursive: true });
    writeFileSync(join(dist, path), data);
  };

  for (const region of regions) {
    const text = textFor(region);
    const own = { ...site, pages: site.pages.filter((page) => isIn(page, region)) };
    for (const page of own.pages) {
      const path = `${region.path}${page.slug}`;
      const url = `${SITE}${path}`;
      const title = titleOf(page, region, text);
      const description = descriptionOf(page, region, text);
      const cover = page.group === 'guide' && page.cover?.kind === 'sheet' ? `/assets/covers/${page.slug.split('/').filter(Boolean).pop()}.jpg` : null;
      if (cover && !existsSync(join(dist, cover))) problems.push(`${path}: cover image missing at public${cover}`);
      const image = cover && `${SITE}${cover}`;
      const data = structuredData({ region, page, site: own, text, url, title, description, image: image || `${SITE}/assets/og.jpg` });
      let html = document(
        <Site value={{ region, site: own, page, text }}>
          <Html lang={region.lang} title={title} description={description} files={files} head={<Meta title={title} description={description} url={url} image={image} data={data} />}>
            <Frame><Content page={page} /></Frame>
          </Html>
        </Site>,
      );
      if (region.key === 'us') {
        html = americanSpelling(html);
        const left = html.replace(/<script type="application\/ld\+json">.*?<\/script>/s, '').replace(/<[^>]+>/g, ' ').match(britishLeft);
        if (left) problems.push(`${path}: British spelling left on the US page: "${left[0]}"`);
      }
      if (title.length > 60) problems.push(`${path}: title has ${title.length} characters (60 at most): ${title}`);
      if (description.length > 160) problems.push(`${path}: description has ${description.length} characters (160 at most)`);
      if (description.length < 110) problems.push(`${path}: description has only ${description.length} characters (110 at least)`);
      if ((html.match(/<h1[ >]/g) || []).length !== 1) problems.push(`${path}: needs exactly one h1`);
      // Titles and descriptions are unique everywhere, also between the countries.
      if (titles.has(title)) problems.push(`${path}: same title as ${titles.get(title)}`);
      titles.set(title, path);
      if (descriptions.has(description)) problems.push(`${path}: same description as ${descriptions.get(description)}`);
      descriptions.set(description, path);
      write(`${path.slice(1)}index.html`, html);
      count += 1;
    }
  }

  // The German pages: each exists once and belongs to one country
  const germanSite = { pages: site.pages, get: (slug, soft) => german.find((page) => page.slug === slug) || site.get(slug, soft) };
  for (const page of german) {
    const { region, slug, title, description } = page;
    const text = textFor(region);
    const url = `${SITE}${slug}`;
    const data = structuredData({ region, page, site: germanSite, text, url, title, description, image: `${SITE}/assets/og.jpg` });
    const html = document(
      <Site value={{ region, site: germanSite, page, text }}>
        <Html lang="de" title={title} description={description} files={files} head={<Meta title={title} description={description} url={url} data={data} />}>
          <GermanFrame><Blocks blocks={page.blocks} /><Contact /></GermanFrame>
        </Html>
      </Site>,
    );
    if (title.length > 60) problems.push(`${slug}: title has ${title.length} characters (60 at most)`);
    if (description.length < 110 || description.length > 160) problems.push(`${slug}: description has ${description.length} characters (110 to 160)`);
    if (titles.has(title) || descriptions.has(description)) problems.push(`${slug}: title or description is used twice`);
    if ((html.match(/<h1[ >]/g) || []).length !== 1) problems.push(`${slug}: needs exactly one h1`);
    titles.set(title, slug);
    descriptions.set(description, slug);
    // A figure and its unit stay on one line
    write(`${slug.slice(1)}index.html`, html.replace(/(\d) (?=(?:AED|[$£%])(?![\w]))/g, '$1\u00a0'));
    count += 1;
  }

  for (const page of fixed) {
    write(page.path, document(
      <Html title={page.title} description={page.description} files={files} scripts={Boolean(page.scripts)} head={page.noindex && <meta name="robots" content="noindex" />}>
        <SlimFrame className={page.className} inner={page.inner} legal={page.className === 'legal'}><page.Component /></SlimFrame>
      </Html>,
    ));
    count += 1;
  }

  const urls = site.pages.flatMap((page) => regions.filter((region) => isIn(page, region)).map((region) => `  <url>
    <loc>${SITE}${region.path}${page.slug}</loc>
    <lastmod>${page.updated || UPDATED}</lastmod>
${alternates(page).map((link) => `    <xhtml:link rel="alternate" hreflang="${link.code}" href="${link.href}"/>`).join('\n')}
  </url>`));
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
${german.map(({ slug }) => `  <url>\n    <loc>${SITE}${slug}</loc>\n    <lastmod>${UPDATED}</lastmod>\n  </url>`).join('\n')}
</urlset>
`);
  write('llms.txt', summary(site));

  if (problems.length) throw new Error(`${problems.length} problems:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  console.log(`${count} pages (${site.pages.filter((page) => !page.only).length} in every country version, ${site.pages.filter((page) => page.only).length} in one country only), sitemap.xml and llms.txt written`);
}

/** Short description of the website for AI assistants (llms.txt convention). */
function summary(site) {
  const text = textFor(regions[0]);
  const list = (group) => site.pages.filter((page) => page.group === group && !page.only).map((page) => `- [${plain(text(page.nav))}](${SITE}${page.slug}): ${plain(text(page.card || page.description))}`).join('\n');
  return `# Lohre & Co. Financial Group

> Accounting firm that keeps the books of businesses in the United States, the United Arab Emirates (Dubai) and the United Kingdom in QuickBooks Online. Monthly bookkeeping, annual evaluations, setup and cleanup. More than 96 clients and three years of experience. Working languages: English and German. Contact: inquire@lohregroup.com

Country versions with local currency and wording: ${regions.filter((region) => region.path).map((region) => `${SITE}${region.path}/ (${region.label})`).join(', ')}.
The firm does not prepare tax returns and does not give tax advice; it hands the figures to the client's tax adviser.

## Services
${list('service')}

## Ways to work with us
${list('solution')}

## Pages in German
${german.map(({ slug, nav, description }) => `- [${nav}](${SITE}${slug}): ${description}`).join('\n')}

## Industries
${list('industry')}

## Company
${list('company')}

## Guides
${list('guide')}

## Rules and dates of one country, with official sources
${site.pages.filter((page) => page.only).map((page) => `- [${page.nav}](${SITE}${regions.find((region) => region.key === page.only).path}${page.slug}): ${page.card}`).join('\n')}
`;
}
