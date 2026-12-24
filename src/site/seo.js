// Everything search engines read besides the text: addresses of the country versions, titles,
// descriptions and the structured data (schema.org) of each page.
import { sortedTerms } from './templates.jsx';
import { SITE, regions } from './regions.js';
import { EMAILS, UPDATED } from './structure.js';
import { pick, plain } from './texts.js';

const FIRM = 'Lohre & Co. Financial Group';
const COUNTRY_NAMES = { US: 'United States', AE: 'United Arab Emirates', GB: 'United Kingdom' };

/** The same page in the other countries. A page of one country only (only: 'uk') has none. */
export const alternates = (page) => (page.only ? [] : regions.flatMap((r) => r.hreflang.map((code) => ({ code, href: `${SITE}${r.path}${page.slug}` }))));

/** "Topic in the UK | Lohre & Co." with the longest wording of the country that fits into 60 characters. */
export function titleOf(page, region, text) {
  const raw = pick(page.title, region);
  if (raw.includes('{{in}}')) {
    const fits = region.inVariants.map((variant) => `${text(raw.replace('{{in}}', variant))} | Lohre & Co.`);
    return fits.find((title) => title.length <= 60) || fits[0];
  }
  const title = text(raw);
  return title.includes('Lohre') ? title : `${title} | ${region.brand}`;
}

/** The country is written out ("in the United Kingdom") unless that makes the description too long. */
export function descriptionOf(page, region, text) {
  const raw = pick(page.description, region);
  const fits = [region.inCountry, ...region.inShort].map((variant) => text(raw.replaceAll('{{inCountry}}', variant)));
  return fits.find((description) => description.length <= 160) || fits[0];
}

/** Home > Services > Bank reconciliation */
export function trailOf(page, site) {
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

/** All questions of a page: its own, those in its blocks and those of the questions page. */
const questionsOf = (page) => [...(page.faq || []), ...(page.blocks || []).filter((block) => block.type === 'faq').flatMap((block) => block.items), ...(page.type === 'faq' ? page.groups.flatMap((group) => group.items) : [])];

const PAGE_TYPES = { '/about/': 'AboutPage', '/contact/': 'ContactPage', '/guides/': 'CollectionPage', '/services/': 'CollectionPage', '/industries/': 'CollectionPage' };

/** Who we are, what this page is and where it sits, as JSON for search engines. */
export function structuredData({ region, page, site, text, url, title, description, image }) {
  const org = `${SITE}/#organization`;
  const steps = trailOf(page, site);
  const say = (value) => plain(text(value));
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
      '@type': PAGE_TYPES[page.slug] || 'WebPage', '@id': `${url}#webpage`, url, name: title, description,
      isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': org }, inLanguage: region.lang, dateModified: page.updated || UPDATED,
      primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/assets/og.jpg` },
      ...(steps.length ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
    },
  ];
  if (steps.length) {
    graph.push({
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: steps.map((step, i) => ({ '@type': 'ListItem', position: i + 1, name: say(step.nav), item: `${SITE}${region.path}${step.slug}` })),
    });
  }
  if (['service', 'industry', 'solution'].includes(page.group)) {
    graph.push({
      '@type': 'Service', '@id': `${url}#service`, name: say(page.nav), serviceType: say(page.serviceType || page.nav), description, url,
      provider: { '@id': org }, areaServed: region.areaServed.map((code) => ({ '@type': 'Country', name: COUNTRY_NAMES[code] })),
    });
  }
  if (page.group === 'guide') {
    graph.push({
      '@type': 'Article', '@id': `${url}#article`, headline: say(page.h1 || page.nav), description,
      datePublished: page.published || UPDATED, dateModified: page.updated || UPDATED, inLanguage: region.lang,
      author: { '@id': org }, publisher: { '@id': org }, mainEntityOfPage: { '@id': `${url}#webpage` }, image,
    });
  }
  const questions = questionsOf(page);
  if (questions.length) {
    graph.push({
      '@type': 'FAQPage', '@id': `${url}#faq`, isPartOf: { '@id': `${url}#webpage` },
      mainEntity: questions.map(([q, a]) => ({ '@type': 'Question', name: say(q), acceptedAnswer: { '@type': 'Answer', text: [].concat(a).map(say).join(' ') } })),
    });
  }
  if (page.type === 'glossary') {
    graph.push({
      '@type': 'DefinedTermSet', '@id': `${url}#terms`, name: 'Accounting glossary',
      hasDefinedTerm: sortedTerms(page).map(([name, definition]) => ({ '@type': 'DefinedTerm', name: say(name), description: say(definition), inDefinedTermSet: { '@id': `${url}#terms` } })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
