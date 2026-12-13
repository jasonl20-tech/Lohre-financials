// Building blocks for the pages in _src/content. A page there is a list of blocks; each block
// becomes one section of the finished page. The look of every block is defined in assets/styles.css.

import { EMAILS } from './site.mjs';

// ---------- Helpers for writing content ----------

// A text that differs by country: R('Default text', { us: '...', uk: '...', uae: '...' })
export const R = (standard, byRegion = {}) => ({ default: standard, ...byRegion });
// An example document. rows is a list of rows, or a function ({ m, t, region, T }) => rows, where
// m(1200) scales an amount to the local currency, t holds the local terms and T(...) marks a total row.
export const sheet = (title, sub, head, rows, note = true) => ({ kind: 'sheet', title, sub, head, rows, note });
export const T = (...cells) => ({ total: true, cells });
export const photo = (name) => ({ kind: 'photo', name });

const PHOTOS = {
  bookkeeping: ['service-bookkeeping', 'Desk with a calculator, printed charts and a laptop'],
  annual: ['service-annual', 'Laptop showing a revenue dashboard, with hands on the keyboard'],
  setup: ['service-setup', 'Binders, a calculator and a pie chart on a desk'],
  charts: ['review-charts', 'Hands holding a printed report with charts next to a laptop'],
  reports: ['photo-reports', 'Laptop on a desk showing a dashboard with charts'],
  desk: ['photo-desk', 'Desk with a notebook, a phone calculator and printed charts'],
  calculator: ['photo-calculator', 'Hands typing figures into a desk calculator'],
  call: ['meeting-call', 'Accountant on a video call with a client, going through figures on a laptop'],
};

// ---------- Text ----------

const escapeAmp = (s) => s.replace(/&(?!#?\w+;)/g, '&amp;');
// [label](/address/) becomes a link inside the current country version, **text** becomes bold
export const inline = (text, ctx) => escapeAmp(String(ctx.text(text)))
  .replace(/\[([^\]]+)\]\((\/[^)]*)\)/g, (_, label, href) => `<a class="text-link" href="${ctx.region.path}${href}">${label}</a>`)
  .replace(/\[([^\]]+)\]\((mailto:[^)]*)\)/g, (_, label, href) => `<a class="text-link" href="${href}">${label}</a>`)
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
// The same text without any markup, for the data search engines read
export const plain = (text) => String(text)
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&rarr;/g, '→').replace(/&larr;/g, '←');
export const slugify = (text) => plain(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const heading = (text, faded, ctx) => `${inline(text, ctx)}${faded ? ` <span class="faded">${inline(faded, ctx)}</span>` : ''}`;
const button = (b, ctx, cls = 'btn-primary') => (b ? `<a class="btn ${cls}" href="${b[1].startsWith('/') ? ctx.region.path : ''}${b[1]}">${b[0]}</a>` : '');
const CONSULT = ['Schedule a consultation', '/contact/'];

// ---------- Images and example documents ----------

export function picture(name, { eager = false, sizes = '(max-width: 980px) 100vw, 55vw' } = {}) {
  const [file, alt] = PHOTOS[name] || (() => { throw new Error(`Unknown photo: ${name}`); })();
  const wide = file === 'meeting-call';
  const [w, h, small, large] = wide ? [2000, 1125, 800, 1600] : [1200, 800, 600, 1200];
  return `<picture>
            <source type="image/webp" srcset="/assets/${file}-${small}.webp ${small}w, /assets/${file}-${large}.webp ${large}w" sizes="${sizes}">
            <img src="/assets/${file}.jpg" width="${w}" height="${h}" alt="${alt}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>
          </picture>`;
}

export function money(ctx) {
  const { factor, locale, symbol } = ctx.region;
  const m = (v) => Math.round((v * factor) / 10) * 10;
  const fmt = (v) => (v < 0 ? `(${Math.abs(v).toLocaleString(locale)})` : v.toLocaleString(locale));
  return { m, fmt, cur: (v) => `${symbol}${m(v).toLocaleString(locale)}` };
}

export function renderSheet(s, ctx, { stage = true } = {}) {
  const { m, fmt } = money(ctx);
  const rows = typeof s.rows === 'function' ? s.rows({ m, t: ctx.region.terms, region: ctx.region, T }) : s.rows;
  const head = typeof s.head === 'function' ? s.head(ctx.region) : s.head;
  const cell = (c) => (typeof c === 'number' ? fmt(c) : inline(ctx.text(c), ctx));
  const cellsOf = (r) => (r.total ? r.cells : r);
  // A column that holds no amounts at all is a column of words and reads from the left
  const words = head.map((_, i) => rows.every((r) => typeof cellsOf(r)[i] !== 'number'));
  const body = rows.map((r) => `              <tr${r.total ? ' class="is-total"' : ''}><th scope="row">${cell(cellsOf(r)[0])}</th>${cellsOf(r).slice(1).map((c, i) => `<td${words[i + 1] ? ' class="is-text"' : ''}>${cell(c)}</td>`).join('')}</tr>`).join('\n');
  const table = `<div class="sheet${head.length > 3 ? ' sheet--wide' : ''}">
            <div class="sheet-head">
              <p class="sheet-title">${inline(ctx.text(s.title), ctx)}</p>
              <p class="sheet-sub">${inline(ctx.text(s.sub), ctx)}</p>
            </div>
            <table>
              <thead><tr>${head.map((h, i) => (h ? `<th scope="col"${i && words[i] ? ' class="is-text"' : ''}>${inline(ctx.text(h), ctx)}</th>` : '<td></td>')).join('')}</tr></thead>
              <tbody>
${body}
              </tbody>
            </table>
          </div>`;
  const note = s.note === false ? '' : `\n          <p class="sheet-note">${s.note === true ? `Example with made-up figures, in ${ctx.region.currencyName}.` : inline(ctx.text(s.note), ctx)}</p>`;
  return stage ? `<div class="sheet-stage">
          ${table}${note}
        </div>` : table;
}

const figure = (b, ctx, eager) => {
  if (b.sheet) return `        <div class="hero-figure">
        ${renderSheet(b.sheet, ctx)}
        </div>`;
  if (b.portal) return `        <div class="hero-figure">
          <div class="portal-stage portal-stage--small"><img class="portal-shot" src="/assets/client-portal-1200.webp" width="1200" height="750" alt="The Lohre &amp; Co. client portal with the status of the books, a revenue chart, reports, messages and document upload"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></div>
        </div>`;
  return `        <div class="meet-photo">
          ${picture(b.photo || 'charts', { eager })}
        </div>`;
};

// ---------- Sections ----------

const section = (cls, inner, id, lang) => `    <section class="section${cls ? ` ${cls}` : ''}"${id ? ` id="${id}"` : ''}${lang ? ` lang="${lang}"` : ''}>
${inner}
    </section>`;
const ticks = (items, ctx) => (items?.length ? `\n          <ul class="ticks">\n${items.map((i) => `            <li>${inline(i, ctx)}</li>`).join('\n')}\n          </ul>` : '');
const paragraphs = (p, ctx, cls = 'lead') => [].concat(p).map((t) => `<p class="${cls}">${inline(t, ctx)}</p>`).join('\n          ');

const BLOCKS = {
  // Top of the page: h1 and lead on the left, a photo or an example document on the right
  hero: (b, ctx) => section('page-hero', `      <div class="container meet">
        <div class="meet-text">
          <h1>${heading(b.h1, b.faded, ctx)}</h1>
          <p class="lead">${inline(b.lead, ctx)}</p>
          ${button(b.button === undefined ? CONSULT : b.button, ctx)}
        </div>
${figure(b, ctx, true)}
      </div>`),

  // Heading on the left, a grid of short points on the right
  reasons: (b, ctx, tone) => section(tone, `      <div class="container split-reasons">
        <div class="split-intro">
          <h2>${heading(b.h2, b.faded, ctx)}</h2>
          <p class="lead">${inline(b.lead, ctx)}</p>${b.button ? `\n          ${button(b.button, ctx, 'btn-primary split-cta')}` : ''}
        </div>
        <ul class="reasons">
${b.items.map(([h, p]) => `          <li class="reason">
            <h3>${inline(h, ctx)}</h3>
            <p>${inline(p, ctx)}</p>
          </li>`).join('\n')}
        </ul>
      </div>`),

  // An example document on ink, with a split heading above it
  figure: (b, ctx, tone) => section(tone, `      <div class="container">
        <div class="head-split">
          <h2>${heading(b.h2, b.faded, ctx)}</h2>
          <p class="lead">${inline(b.lead, ctx)}</p>
        </div>
        ${renderSheet(b.sheet, ctx)}
      </div>`),

  // A photo in the brand duotone next to a text
  photo: (b, ctx, tone) => section(tone, `      <div class="container meet${b.flip ? ' meet--flip' : ''}">
        <div class="meet-photo">
          ${picture(b.photo, {})}
        </div>
        <div class="meet-text">
          <h2>${heading(b.h2, b.faded, ctx)}</h2>
          ${paragraphs(b.lead, ctx)}${ticks(b.ticks, ctx)}${b.button ? `\n          ${button(b.button, ctx)}` : ''}
        </div>
      </div>`),

  // Steps in a row, in the order they happen
  steps: (b, ctx, tone) => section(tone, `      <div class="container">
        <div class="head-split">
          <h2>${heading(b.h2, b.faded, ctx)}</h2>
          <p class="lead">${inline(b.lead, ctx)}</p>
        </div>
        <ol class="steps${b.items.length === 3 ? ' steps--three' : ''}">
${b.items.map(([h, p]) => `          <li class="step">
            <h3>${inline(h, ctx)}</h3>
            <p>${inline(p, ctx)}</p>
          </li>`).join('\n')}
        </ol>
      </div>`),

  // Longer explanation in two columns
  prose: (b, ctx, tone) => section(tone, `      <div class="container">
        <div class="head">
          <h2>${heading(b.h2, b.faded, ctx)}</h2>
          ${b.lead ? `<p class="lead">${inline(b.lead, ctx)}</p>` : ''}
        </div>
        <div class="prose-cols">
${b.cols.map((c) => `          <div>
            <h3>${inline(c.h3, ctx)}</h3>
            ${paragraphs(c.p, ctx, 'prose-p')}${ticks(c.ticks, ctx)}
          </div>`).join('\n')}
        </div>
      </div>`, null, b.lang),

  // Questions and answers; also handed to search engines as structured data
  faq: (b, ctx, tone) => {
    addFaq(ctx, b.items);
    return section(tone, `      <div class="container faq-grid">
        <div class="faq-side">
          <h2>${heading(b.h2 || 'Questions and answers.', b.faded, ctx)}</h2>
          <p class="lead">${inline(b.lead || 'Can\'t find your answer? Write to us and we will reply personally.', ctx)}</p>
          ${button(['Ask a question', '/contact/'], ctx, 'btn-outline')}
        </div>
        <div class="faq-list">
${faqItems(b.items, ctx)}
        </div>
      </div>`, 'faq');
  },

  // Three links to related pages
  related: (b, ctx, tone) => section(tone, `      <div class="container">
        <div class="head"><h2>${heading(b.h2 || 'More of what we do.', b.faded, ctx)}</h2></div>
        <ul class="portal-points more-links" role="list">
${b.links.map((slug) => {
    const p = ctx.site.get(slug);
    return `          <li>
            <h3><a href="${ctx.region.path}${slug}">${ctx.text(p.nav)}</a></h3>
            <p>${inline(ctx.text(p.card), ctx)}</p>
          </li>`;
  }).join('\n')}
        </ul>
      </div>`),

  // Link cards with an image
  cards: (b, ctx, tone) => section(tone, `      <div class="container">
        <div class="head-split">
          <h2>${heading(b.h2, b.faded, ctx)}</h2>
          ${b.lead ? `<p class="lead">${inline(b.lead, ctx)}</p>` : ''}
        </div>
${cards(b.links, ctx)}
      </div>`),

  // Dark band with one message and two buttons
  band: (b, ctx) => section('section-dark', `      <div class="container">
        <div class="head center band">
          <h2>${heading(b.h2, b.faded, ctx)}</h2>
          <p class="lead">${inline(b.lead, ctx)}</p>
          <div class="cta-actions">
            ${button(b.button || CONSULT, ctx, 'btn-accent')}
            ${button(b.second || ['See pricing', '/pricing/'], ctx, 'btn-light')}
          </div>
        </div>
      </div>`),

  // Closing contact block, the same on every page
  cta: (b, ctx, tone) => cta(ctx, tone),
};

// Questions and answers as plain text, for the structured data of the page
const addFaq = (ctx, items) => ctx.faq.push(...items.map(([q, a]) => [plain(ctx.text(q)), [].concat(a).map((x) => plain(ctx.text(x))).join(' ')]));

export const faqItems = (items, ctx) => items.map(([q, a]) => `          <details>
            <summary>${inline(q, ctx)}</summary>
            ${[].concat(a).map((p) => `<p>${inline(p, ctx)}</p>`).join('\n            ')}
          </details>`).join('\n');

export function cards(links, ctx, level = 'h3') {
  return `        <ul class="cards" role="list">
${links.map((slug) => {
    const p = ctx.site.get(slug);
    const img = p.cover?.kind === 'photo'
      ? picture(p.cover.name, { sizes: '(max-width: 760px) 100vw, 33vw' })
      : `<img src="/assets/covers/${slug.split('/').filter(Boolean).pop()}.webp" width="1200" height="800" alt="" loading="lazy">`;
    return `          <li class="card">
            <a class="card-link" href="${ctx.region.path}${slug}">
              <div class="card-img${p.cover?.kind === 'photo' ? ' card-img--photo' : ''}">${img}</div>
              <${level}>${inline(p.h1 || p.nav, ctx)}</${level}>
              <p>${inline(ctx.text(p.card), ctx)}</p>
            </a>
          </li>`;
  }).join('\n')}
        </ul>`;
}

export const cta = (ctx, tone = 'section-paper') => section(tone, `      <div class="container">
        <div class="cta-box">
          <div class="cta-main">
            <h2>Let's talk about your books.</h2>
            <p class="lead">Tell us briefly about your business. We reply personally, usually within one business day, and arrange a free 30-minute intro call.</p>
            <div class="cta-actions">
              <a class="btn btn-accent" href="${ctx.region.path}/contact/">Contact us</a>
              <a class="btn btn-light" href="${ctx.region.path}/pricing/">See pricing</a>
            </div>
          </div>
          <div class="cta-side">
            <dl class="contact-list">
${EMAILS.slice(0, 2).map(([label, mail]) => `              <div>
                <dt>${label}</dt>
                <dd><a href="mailto:${mail}">${mail}</a></dd>
              </div>`).join('\n')}
            </dl>
          </div>
        </div>
      </div>`);

// White and paper sections take turns below the top of the page; dark bands sit in between
export function renderBlocks(blocks, ctx) {
  let paper = true;
  return blocks.map((b) => {
    const render = BLOCKS[b.type] || (() => { throw new Error(`Unknown block: ${b.type}`); })();
    if (b.type === 'hero' || b.type === 'band') return render(b, ctx);
    const tone = b.tone !== undefined ? b.tone : (paper ? 'section-paper' : '');
    paper = tone !== 'section-paper';
    return render(b, ctx, tone);
  }).join('\n');
}

// ---------- Whole pages with their own layout ----------

// A guide: title, cover, contents list on the left, text on the right
export function renderArticle(page, ctx) {
  const sections = page.sections.map((s) => ({ ...s, id: s.id || slugify(s.h) }));
  const part = (item) => {
    if (Array.isArray(item)) return `<ul>\n${item.map((i) => `              <li>${inline(i, ctx)}</li>`).join('\n')}\n            </ul>`;
    // A paragraph, also one that differs by country: R('...', { uk: '...' })
    if (typeof item === 'string' || 'default' in item) return `<p>${inline(item, ctx)}</p>`;
    if (item.kind === 'sheet') return `<figure class="prose-figure">\n        ${renderSheet(item, ctx)}\n            </figure>`;
    if (item.h3) return `<h3>${inline(item.h3, ctx)}</h3>`;
    if (item.steps) return `<ol>\n${item.steps.map((i) => `              <li>${inline(i, ctx)}</li>`).join('\n')}\n            </ol>`;
    if (item.box) return `<div class="prose-box">${item.title ? `\n              <p class="prose-box-title">${inline(item.title, ctx)}</p>` : ''}
              <p>${inline(item.box, ctx)}</p>
            </div>`;
    throw new Error(`Unknown part in guide ${page.slug}`);
  };
  const cover = !page.cover ? '' : page.cover.kind === 'photo'
    ? `        <div class="meet-photo article-photo">
          ${picture(page.cover.name, { eager: true, sizes: '100vw' })}
        </div>`
    : `        ${renderSheet(page.cover, ctx)}`;
  if (page.faq) addFaq(ctx, page.faq);
  const updated = new Date(`${ctx.updated}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `    <article>
      <header class="section article-head">
        <div class="container">
          <div class="head">
            <h1>${heading(page.h1, page.faded, ctx)}</h1>
            <p class="lead">${inline(page.lead, ctx)}</p>
            <p class="article-meta">Updated ${updated} · ${page.minutes} minute read</p>
          </div>
${cover}
        </div>
      </header>
      <div class="section article-main">
        <div class="container article-grid">
          <nav class="toc" aria-label="On this page">
            <p class="toc-title">On this page</p>
            <ol>
${sections.map((s) => `              <li><a href="#${s.id}">${inline(s.short || s.h, ctx)}</a></li>`).join('\n')}${page.faq ? '\n              <li><a href="#faq">Questions and answers</a></li>' : ''}
            </ol>
          </nav>
          <div class="prose">
${sections.map((s) => `            <section id="${s.id}">
            <h2>${inline(s.h, ctx)}</h2>
            ${s.body.map(part).join('\n            ')}
            </section>`).join('\n')}
            <aside class="prose-cta">
              <h2>${inline(page.ask?.[0] || 'Would you rather hand this over?', ctx)}</h2>
              <p>${inline(page.ask?.[1] || 'We keep the books of businesses{{inCountry}} in QuickBooks Online and check every month before it closes.', ctx)}</p>
              <div class="cta-actions">
                <a class="btn btn-accent" href="${ctx.region.path}/contact/">Schedule a consultation</a>
                <a class="btn btn-light" href="${ctx.region.path}${page.service || '/services/bookkeeping/'}">${ctx.text(ctx.site.get(page.service || '/services/bookkeeping/').nav)}</a>
              </div>
            </aside>${page.faq ? `
            <section id="faq" class="prose-faq">
            <h2>Questions and answers</h2>
            <div class="faq-list">
${faqItems(page.faq, ctx)}
            </div>
            </section>` : ''}
          </div>
        </div>
      </div>
    </article>
${section('section-paper', `      <div class="container">
        <div class="head-split">
          <h2>Keep reading.</h2>
          <p class="lead">More guides on the same subject. <a class="text-link" href="${ctx.region.path}/guides/">All guides</a></p>
        </div>
${cards(page.related, ctx)}
      </div>`)}
${cta(ctx, '')}`;
}

// The glossary: terms from A to Z with a letter bar and a filter field
export function renderGlossary(page, ctx) {
  const terms = [...page.terms].sort((a, b) => a[0].localeCompare(b[0], 'en', { sensitivity: 'base' }));
  const letters = [...new Set(terms.map(([t]) => t[0].toUpperCase()))];
  ctx.terms = terms.map(([t, d]) => [plain(ctx.text(t)), plain(ctx.text(d))]);
  return `${section('page-top', `      <div class="container">
        <div class="head-split">
          <h1>${heading(page.h1, page.faded, ctx)}</h1>
          <p class="lead">${inline(page.lead, ctx)}</p>
        </div>
        <div class="glossary-tools">
          <label class="sr-only" for="glossary-filter">Filter the glossary</label>
          <input class="filter-input" id="glossary-filter" type="search" placeholder="Filter terms, for example accrual" autocomplete="off" data-filter-input>
          <nav class="letters" aria-label="Letters">
${letters.map((l) => `            <a href="#letter-${l.toLowerCase()}">${l}</a>`).join('\n')}
          </nav>
        </div>
        <div class="glossary" data-filter-list>
${letters.map((l) => `          <section class="glossary-group" id="letter-${l.toLowerCase()}" data-filter-group>
            <h2>${l}</h2>
            <dl>
${terms.filter(([t]) => t[0].toUpperCase() === l).map(([t, d, link]) => `              <div class="term" id="${slugify(ctx.text(t))}" data-filter-item>
                <dt>${inline(ctx.text(t), ctx)}</dt>
                <dd>${inline(ctx.text(d), ctx)}${link ? ` <a class="text-link" href="${ctx.region.path}${link}">${ctx.text(ctx.site.get(link).nav)}</a>` : ''}</dd>
              </div>`).join('\n')}
            </dl>
          </section>`).join('\n')}
          <p class="filter-empty" hidden data-filter-empty>No term matches. <a class="text-link" href="${ctx.region.path}/contact/">Ask us</a> and we will explain it.</p>
        </div>
      </div>`)}
${renderBlocks(page.blocks || [], ctx)}
${cta(ctx, page.blocks?.length ? '' : 'section-paper')}`;
}

// The page with all questions, in groups
export function renderFaqPage(page, ctx) {
  for (const g of page.groups) addFaq(ctx, g.items);
  return `${section('page-top', `      <div class="container">
        <div class="head center">
          <h1>${heading(page.h1, page.faded, ctx)}</h1>
          <p class="lead">${inline(page.lead, ctx)}</p>
        </div>
        <div class="faq-tools">
          <label class="sr-only" for="faq-filter">Search the answers</label>
          <input class="filter-input" id="faq-filter" type="search" placeholder="Search, for example quote or portal" autocomplete="off" data-filter-input>
        </div>
        <div class="faq-groups" data-filter-list>
${page.groups.map((g) => `          <section class="faq-group" id="${slugify(g.h)}" data-filter-group>
            <div class="faq-group-head">
              <h2>${inline(g.h, ctx)}</h2>
              <p>${inline(g.lead, ctx)}</p>
            </div>
            <div class="faq-list faq-list--two">
${g.items.map(([q, a]) => `          <details data-filter-item>
            <summary>${inline(q, ctx)}</summary>
            ${[].concat(a).map((p) => `<p>${inline(p, ctx)}</p>`).join('\n            ')}
          </details>`).join('\n')}
            </div>
          </section>`).join('\n')}
          <p class="filter-empty" hidden data-filter-empty>No answer matches. <a class="text-link" href="${ctx.region.path}/contact/">Ask us</a> and we will reply personally.</p>
        </div>
      </div>`)}
${renderBlocks(page.blocks || [], ctx)}
${cta(ctx, 'section-paper')}`;
}

// An overview with a heading and link cards in groups (guides)
export function renderHub(page, ctx) {
  return `${section('page-top', `      <div class="container">
        <div class="head-split">
          <h1>${heading(page.h1, page.faded, ctx)}</h1>
          <p class="lead">${inline(page.lead, ctx)}</p>
        </div>
${cards(page.featured, ctx, 'h2')}
      </div>`)}
${page.groups.map((g, i) => section(i % 2 ? '' : 'section-paper', `      <div class="container">
        <div class="head-split">
          <h2>${heading(g.h2, g.faded, ctx)}</h2>
          <p class="lead">${inline(g.lead, ctx)}</p>
        </div>
${cards(g.links, ctx)}
      </div>`)).join('\n')}
${renderBlocks(page.blocks || [], ctx)}
${cta(ctx, page.groups.length % 2 ? '' : 'section-paper')}`;
}

// Every page of the website on one page, for people and for search engines
export function renderSitemap(page, ctx) {
  const list = (title, pages) => `          <section class="sitemap-group">
            <h2>${title}</h2>
            <ul>
${pages.map((p) => `              <li><a href="${p.fixed ? '' : ctx.region.path}${p.slug}">${ctx.text(p.nav)}</a></li>`).join('\n')}
            </ul>
          </section>`;
  const g = (name) => ctx.site.pages.filter((p) => p.group === name);
  return `${section('page-top', `      <div class="container">
        <div class="head-split">
          <h1>${heading(page.h1, page.faded, ctx)}</h1>
          <p class="lead">${inline(page.lead, ctx)}</p>
        </div>
        <div class="sitemap">
${list('Start', [...g('home'), ...g('company')])}
${list('Services', [...g('hub').filter((p) => p.slug === '/services/'), ...g('service')])}
${list('Ways to work with us', g('solution'))}
${list('Industries', [...g('hub').filter((p) => p.slug === '/industries/'), ...g('industry')])}
${list('Guides', [...g('hub').filter((p) => p.slug === '/guides/'), ...g('guide')])}
${list('More', [...g('resource'), { slug: '/legal-notice/', nav: 'Legal notice', fixed: true }, { slug: '/privacy/', nav: 'Privacy policy', fixed: true }])}
        </div>
      </div>`)}
${cta(ctx, 'section-paper')}`;
}
