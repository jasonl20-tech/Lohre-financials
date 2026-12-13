// The frame around every page: <head> with everything search engines read, the header with its
// menus, and the large footer. What the menus and the footer list is defined in site.mjs.

import { SITE, regions } from './regions.mjs';
import { EMAILS, FOOTER, MENU, UPDATED } from './site.mjs';

// Raise a number when the file changes, so browsers load the new version
const V = { css: 48, main: 9, carousel: 1, counter: 1, contact: 1, filter: 1 };

const FIRM = 'Lohre & Co. Financial Group';
const COUNTRY_NAMES = { US: 'United States', AE: 'United Arab Emirates', GB: 'United Kingdom' };

const globe = '<svg class="flag-globe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.300 6.400-3.900 9c-2.600-2.600-3.900-5.600-3.900-9s1.300-6.400 3.900-9z"/></svg>';
const chevron = '<svg class="nav-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const countries = regions.filter((r) => r.path);
const flag = (r) => (r.flag ? `<img class="flag" src="/assets/flags/${r.flag}.svg" width="60" height="30" alt="">` : globe);
const attr = (s) => String(s).replace(/"/g, '&quot;');
const text = (s) => String(s).replace(/&amp;/g, '&');

export const alternates = (slug) =>
  regions.flatMap((r) => r.hreflang.map((code) => ({ code, href: `${SITE}${r.path}${slug}` })));

// Home > Services > Bank reconciliation
export function trail(page, site) {
  if (page.slug === '/') return [];
  const steps = [site.get('/')];
  if (page.parent) steps.push(site.get(page.parent));
  let address = '/';
  for (const part of page.slug.split('/').filter(Boolean)) {
    address += `${part}/`;
    const step = site.get(address, true);
    if (step && !steps.includes(step)) steps.push(step);
  }
  return steps;
}

// Structured data (schema.org) for search engines: who we are, what this page is, where it sits
function structuredData({ region, page, url, title, description, steps, extra }) {
  const org = `${SITE}/#organization`;
  const areas = region.areaServed.map((c) => ({ '@type': 'Country', name: COUNTRY_NAMES[c] }));
  const pageType = { '/about/': 'AboutPage', '/contact/': 'ContactPage', '/guides/': 'CollectionPage', '/services/': 'CollectionPage', '/industries/': 'CollectionPage' }[page.slug] || 'WebPage';
  const graph = [
    {
      '@type': 'Organization', '@id': org, name: FIRM, url: `${SITE}/`,
      logo: { '@type': 'ImageObject', url: `${SITE}/assets/logo.svg` }, image: `${SITE}/assets/og.jpg`,
      email: 'inquire@lohregroup.com',
      description: 'Accounting firm that keeps the books of businesses in the United States, the United Arab Emirates and the United Kingdom in QuickBooks Online.',
      areaServed: Object.values(COUNTRY_NAMES).map((name) => ({ '@type': 'Country', name })),
      knowsLanguage: ['en', 'de'],
      knowsAbout: ['Accounting', 'Bookkeeping', 'QuickBooks Online', 'Bank reconciliation', 'Month-end close', 'Financial reporting'],
      contactPoint: EMAILS.map(([label, email]) => ({ '@type': 'ContactPoint', contactType: label, email, availableLanguage: ['English', 'German'] })),
    },
    { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: FIRM, publisher: { '@id': org }, inLanguage: 'en' },
    {
      '@type': pageType, '@id': `${url}#webpage`, url, name: text(title), description: text(description),
      isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': org }, inLanguage: region.lang, dateModified: UPDATED,
      primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/assets/og.jpg` },
      ...(steps.length ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    },
  ];
  if (steps.length) {
    graph.push({
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: steps.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: text(extra.text(s.nav)), item: `${SITE}${region.path}${s.slug}` })),
    });
  }
  if (['service', 'industry', 'solution'].includes(page.group)) {
    graph.push({
      '@type': 'Service', '@id': `${url}#service`, name: text(extra.text(page.nav)), serviceType: text(extra.text(page.serviceType || page.nav)),
      description: text(description), url, provider: { '@id': org }, areaServed: areas,
    });
  }
  if (page.group === 'guide') {
    graph.push({
      '@type': 'Article', '@id': `${url}#article`, headline: text(extra.headline), description: text(description),
      datePublished: page.published || UPDATED, dateModified: UPDATED, inLanguage: region.lang,
      author: { '@id': org }, publisher: { '@id': org }, mainEntityOfPage: { '@id': `${url}#webpage` },
      image: `${SITE}${extra.image}`,
    });
  }
  if (extra.faq.length) {
    graph.push({
      '@type': 'FAQPage', '@id': `${url}#faq`, isPartOf: { '@id': `${url}#webpage` },
      mainEntity: extra.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    });
  }
  if (extra.terms?.length) {
    graph.push({
      '@type': 'DefinedTermSet', '@id': `${url}#terms`, name: 'Accounting glossary',
      hasDefinedTerm: extra.terms.map(([name, definition]) => ({ '@type': 'DefinedTerm', name, description: definition, inDefinedTermSet: { '@id': `${url}#terms` } })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

export function layout({ region, page, title, description, main, site, extra }) {
  const { slug } = page;
  const url = `${SITE}${region.path}${slug}`;
  const steps = trail(page, site);
  const here = (address) => (address === slug ? ' aria-current="page"' : '');
  const link = (address, label) => `<a href="${region.path}${address}"${here(address)}>${label || extra.text(site.get(address).nav)}</a>`;
  const logo = `<a class="brand" href="${region.path}/" aria-label="Lohre &amp; Co. Financial Group — home">
        <img class="brand-logo" src="/assets/logo-white.svg?v=2" width="878" height="206" alt="">
      </a>`;
  const ogImage = `${SITE}${extra.image || '/assets/og.jpg'}`;

  const menu = MENU.map((item) => {
    const current = item.match.some((m) => (m === '/' ? slug === '/' : slug.startsWith(m)));
    if (!item.cols) return `          <li><a class="nav-top${current ? ' is-current' : ''}" href="${region.path}${item.href}"${here(item.href)}>${item.label}</a></li>`;
    return `          <li>
            <details class="nav-menu" name="site-menu">
              <summary class="nav-top${current ? ' is-current' : ''}">${item.label}${chevron}</summary>
              <div class="nav-panel">
                <div class="container nav-panel-inner">
                  <div class="nav-intro">
                    <p>${item.intro.text}</p>
                    <a class="text-link" href="${region.path}${item.href}">${item.intro.link}</a>
                  </div>
${item.cols.map((col) => `                  <div class="nav-col${col.describe ? ' nav-col--describe' : ''}">
                    <p class="nav-col-title">${col.title}</p>
                    <ul>
${col.links.map((address) => `                      <li>${col.describe
    ? `<a href="${region.path}${address}"${here(address)}><span>${extra.text(site.get(address).nav)}</span><small>${extra.text(site.get(address).card)}</small></a>`
    : link(address)}</li>`).join('\n')}
                    </ul>
                  </div>`).join('\n')}
                </div>
              </div>
            </details>
          </li>`;
  }).join('\n');

  const footerList = (col) => {
    const addresses = col.links || site.pages.filter((p) => p.group === col.group).map((p) => p.slug);
    return `        <div class="footer-col${col.wide ? ' footer-col--wide' : ''}">
          <h2>${col.title}</h2>
          <ul>
${addresses.map((address) => `            <li>${link(address)}</li>`).join('\n')}${col.all ? `\n            <li>${link(col.all, `All ${col.title.toLowerCase()}`)}</li>` : ''}
          </ul>
        </div>`;
  };

  return `<!DOCTYPE html>
<html lang="${region.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${attr(description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${url}">
${alternates(slug).map((a) => `  <link rel="alternate" hreflang="${a.code}" href="${a.href}">`).join('\n')}
  <meta name="theme-color" content="#2c2830">
  <meta property="og:type" content="${page.group === 'guide' ? 'article' : 'website'}">
  <meta property="og:site_name" content="Lohre &amp; Co. Financial Group">
  <meta property="og:locale" content="${region.ogLocale}">
  <meta property="og:title" content="${attr(title)}">
  <meta property="og:description" content="${attr(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="${extra.image ? 800 : 630}">
  <meta property="og:image:alt" content="Lohre &amp; Co. Financial Group">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${attr(title)}">
  <meta name="twitter:description" content="${attr(description)}">
  <meta name="twitter:image" content="${ogImage}">
  <link rel="icon" href="/favicon.ico" sizes="32x32">
  <link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preload" href="/assets/fonts/InterVariable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/styles.css?v=${V.css}">
  <script src="/assets/main.js?v=${V.main}" defer></script>
${(page.scripts || []).map((s) => `  <script src="/assets/${s}.js?v=${V[s]}" defer></script>\n`).join('')}  <script type="application/ld+json">${structuredData({ region, page, url, title, description, steps, extra })}</script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

  <header class="site-header">
    <div class="container header-inner">
      ${logo}

      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
        <svg class="icon icon-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        <svg class="icon icon-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>

      <nav class="nav" id="site-nav" aria-label="Main">
        <ul class="nav-links">
${menu}
        </ul>
        <div class="nav-actions">
          <details class="country" data-country>
            <summary class="country-toggle">
${region.path ? '              <span class="sr-only">Country:</span>\n' : ''}              <span class="country-flag">${flag(region)}</span>
              <span class="country-label">${region.label}</span>
              <svg class="country-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
            </summary>
            <ul class="country-list">
${countries.map((r) => `              <li><a class="country-option" href="${r.path}${slug}" hreflang="${r.lang}"${r === region ? ' aria-current="true"' : ''}>${flag(r)}${r.label}</a></li>`).join('\n')}
            </ul>
          </details>
          <a class="btn btn-accent btn-sm" href="${region.path}/contact/">Contact</a>
          <!-- Until the client portal is built, Login leads to the page about it -->
          <a class="btn btn-rose-outline btn-sm" href="${region.path}/client-portal/">Login</a>
        </div>
      </nav>
    </div>
  </header>

  <main id="main">
${main}
  </main>

  <footer class="site-footer">
    <div class="container">
${steps.length ? `      <nav class="crumbs" aria-label="Breadcrumb">
        <ol>
${steps.map((s, i) => `          <li>${i === steps.length - 1 ? `<span aria-current="page">${extra.text(s.nav)}</span>` : `<a href="${region.path}${s.slug}">${extra.text(s.nav)}</a>`}</li>`).join('\n')}
        </ol>
      </nav>
` : ''}      <div class="footer-top">
        <div class="footer-brand">
          ${logo}
          <p class="footer-about">${region.footerAbout} We work in English and German.</p>
        </div>
        <ul class="footer-emails">
${EMAILS.map(([label, email, note]) => `          <li>
            <span class="footer-email-label">${label}</span>
            <a href="mailto:${email}">${email}</a>
            <span class="footer-email-note">${note}</span>
          </li>`).join('\n')}
        </ul>
      </div>
      <div class="footer-menus">
${FOOTER.map(footerList).join('\n')}
        <div class="footer-col">
          <h2>Countries</h2>
          <ul class="footer-countries">
${countries.map((r) => `            <li><a href="${r.path}${slug}" hreflang="${r.lang}"${r === region ? ' aria-current="true"' : ''}>${flag(r)}${r.label}</a></li>`).join('\n')}
          </ul>
        </div>
        <div class="footer-col">
          <h2>Legal</h2>
          <ul>
            <li><a href="/legal-notice/">Legal notice</a></li>
            <li><a href="/privacy/">Privacy policy</a></li>
            <li>${link('/sitemap/')}</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© <span data-year>2026</span> Lohre &amp; Co. Financial Group</p>
        <p>Accounting in QuickBooks Online ${region.forBusinesses}.</p>
      </div>
      <img class="footer-mark" src="/assets/logo-wordmark-white.svg?v=2" width="782" height="86" alt="">
    </div>
  </footer>
</body>
</html>
`;
}
