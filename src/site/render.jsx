// Writes the finished website: every page for every country version, sitemap.xml and llms.txt.
// scripts/build.mjs runs this after Vite has bundled it for Node.
//
// The build stops with a message if a title or description is too long, if two pages share a title,
// if a link in the menu points nowhere, or if British spelling is left on a US page.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { Blocks } from './blocks.jsx';
import content from './content/index.js';
import { Frame, Html, Meta, SlimFrame } from './Document.jsx';
import fixed from './fixed/index.js';
import ownPages from './pages/index.js';
import { Site } from './parts.jsx';
import { SITE, americanSpelling, britishLeft, regions } from './regions.js';
import { alternates, descriptionOf, structuredData, titleOf } from './seo.js';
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
    for (const page of site.pages) {
      const path = `${region.path}${page.slug}`;
      const url = `${SITE}${path}`;
      const title = titleOf(page, region, text);
      const description = descriptionOf(page, region, text);
      const cover = page.group === 'guide' && page.cover?.kind === 'sheet' ? `/assets/covers/${page.slug.split('/').filter(Boolean).pop()}.jpg` : null;
      if (cover && !existsSync(join(dist, cover))) problems.push(`${path}: cover image missing at public${cover}`);
      const image = cover && `${SITE}${cover}`;
      const data = structuredData({ region, page, site, text, url, title, description, image: image || `${SITE}/assets/og.jpg` });
      let html = document(
        <Site value={{ region, site, page, text }}>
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
      // Titles are unique everywhere. A description may repeat only on the same page of another country.
      if (titles.has(title)) problems.push(`${path}: same title as ${titles.get(title)}`);
      titles.set(title, path);
      if (descriptions.has(description) && descriptions.get(description) !== page.slug) problems.push(`${path}: same description as ${descriptions.get(description)}`);
      descriptions.set(description, page.slug);
      write(`${path.slice(1)}index.html`, html);
      count += 1;
    }
  }

  for (const page of fixed) {
    write(page.path, document(
      <Html title={page.title} description={page.description} files={files} scripts={Boolean(page.scripts)} head={page.noindex && <meta name="robots" content="noindex" />}>
        <SlimFrame className={page.className} inner={page.inner} legal={page.className === 'legal'}><page.Component /></SlimFrame>
      </Html>,
    ));
    count += 1;
  }

  const urls = site.pages.flatMap((page) => regions.map((region) => `  <url>
    <loc>${SITE}${region.path}${page.slug}</loc>
    <lastmod>${UPDATED}</lastmod>
${alternates(page.slug).map((link) => `    <xhtml:link rel="alternate" hreflang="${link.code}" href="${link.href}"/>`).join('\n')}
  </url>`));
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`);
  write('llms.txt', summary(site));

  if (problems.length) throw new Error(`${problems.length} problems:\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  console.log(`${count} pages (${site.pages.length} per country version), sitemap.xml and llms.txt written`);
}

/** Short description of the website for AI assistants (llms.txt convention). */
function summary(site) {
  const text = textFor(regions[0]);
  const list = (group) => site.pages.filter((page) => page.group === group).map((page) => `- [${plain(text(page.nav))}](${SITE}${page.slug}): ${plain(text(page.card || page.description))}`).join('\n');
  return `# Lohre & Co. Financial Group

> Accounting firm that keeps the books of businesses in the United States, the United Arab Emirates (Dubai) and the United Kingdom in QuickBooks Online. Monthly bookkeeping, annual evaluations, setup and cleanup. More than 96 clients and three years of experience. Working languages: English and German. Contact: inquire@lohregroup.com

Country versions with local currency and wording: ${regions.filter((region) => region.path).map((region) => `${SITE}${region.path}/ (${region.label})`).join(', ')}.
The firm does not prepare tax returns and does not give tax advice; it hands the figures to the client's tax adviser.

## Services
${list('service')}

## Ways to work with us
${list('solution')}

## Industries
${list('industry')}

## Company
${list('company')}

## Guides
${list('guide')}
`;
}
