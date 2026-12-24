// Pages that share a layout and get their texts from src/site/content: guides, the glossary,
// the questions page, the overview of guides and the sitemap.
import { Blocks, CardList, Cta, Questions } from './blocks.jsx';
import { A, Button, HeadSplit, PhotoFrame, Section, Sheet, Text, TextLink, Title, useSite } from './parts.jsx';
import { UPDATED } from './structure.js';
import { slugify } from './texts.js';

const List = ({ as: Tag = 'ul', items }) => <Tag>{items.map((item, index) => <li key={index}><Text>{item}</Text></li>)}</Tag>;

/** One part of a guide: a paragraph, a list, steps, a heading, a box or an example document. */
function Part({ item }) {
  if (Array.isArray(item)) return <List items={item} />;
  // A paragraph, also one that differs by country: R('...', { uk: '...' })
  if (typeof item === 'string' || 'default' in item) return <p><Text>{item}</Text></p>;
  if (item.kind === 'sheet') return <figure className="prose-figure"><Sheet sheet={item} /></figure>;
  if (item.h3) return <h3><Text>{item.h3}</Text></h3>;
  if (item.steps) return <List as="ol" items={item.steps} />;
  if (item.box) return <div className="prose-box">{item.title && <p className="prose-box-title"><Text>{item.title}</Text></p>}<p><Text>{item.box}</Text></p></div>;
  throw new Error('Unknown part in a guide');
}

const monthOf = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

/** A guide: title, cover, contents list on the left, text on the right. */
export function Article({ page }) {
  const { site } = useSite();
  const sections = page.sections.map((section) => ({ ...section, id: section.id || slugify(section.h) }));
  const service = page.service || '/services/bookkeeping/';
  return (
    <>
      <article>
        <header className="section article-head">
          <div className="container">
            <div className="head">
              <h1><Title faded={page.faded}>{page.h1}</Title></h1>
              <p className="lead"><Text>{page.lead}</Text></p>
              <p className="article-meta">Updated {monthOf(page.updated || UPDATED)} · {page.minutes} minute read</p>
            </div>
            {page.cover && (page.cover.kind === 'photo' ? <PhotoFrame className=" article-photo" name={page.cover.name} eager sizes="100vw" /> : <Sheet sheet={page.cover} />)}
          </div>
        </header>
        <div className="section article-main">
          <div className="container article-grid">
            <nav className="toc" aria-label="On this page">
              <p className="toc-title">On this page</p>
              <ol>
                {sections.map((section) => <li key={section.id}><a href={`#${section.id}`}><Text>{section.short || section.h}</Text></a></li>)}
                {page.faq && <li><a href="#faq">Questions and answers</a></li>}
              </ol>
            </nav>
            <div className="prose">
              {sections.map((section) => (
                <section id={section.id} key={section.id}>
                  <h2><Text>{section.h}</Text></h2>
                  {section.body.map((item, index) => <Part key={index} item={item} />)}
                </section>
              ))}
              <aside className="prose-cta">
                <h2><Text>{page.ask?.[0] || 'Would you rather hand this over?'}</Text></h2>
                <p><Text>{page.ask?.[1] || 'We keep the books of businesses{{inCountry}} in QuickBooks Online and check every month before it closes.'}</Text></p>
                <div className="cta-actions">
                  <Button kind="accent" to="/contact/">Schedule a consultation</Button>
                  <Button kind="light" to={service}><Text>{site.get(service).nav}</Text></Button>
                </div>
              </aside>
              {page.faq && <section id="faq" className="prose-faq"><h2>Questions and answers</h2><div className="faq-list"><Questions items={page.faq} /></div></section>}
            </div>
          </div>
        </div>
      </article>
      <Section tone="section-paper">
        <div className="container">
          <HeadSplit title="Keep reading." lead="More guides on the same subject."><TextLink to="/guides/">All guides</TextLink></HeadSplit>
          <CardList links={page.related} />
        </div>
      </Section>
      <Cta tone="" />
    </>
  );
}

const Filter = ({ id, label, placeholder }) => (
  <>
    <label className="sr-only" htmlFor={id}>{label}</label>
    <input className="filter-input" id={id} type="search" placeholder={placeholder} autoComplete="off" data-filter-input="" />
  </>
);

/** The terms of the glossary from A to Z. */
export const sortedTerms = (page) => [...page.terms].sort((a, b) => a[0].localeCompare(b[0], 'en', { sensitivity: 'base' }));

/** The glossary: terms from A to Z with a letter bar and a filter field. */
export function Glossary({ page }) {
  const { site, text } = useSite();
  const terms = sortedTerms(page);
  const letters = [...new Set(terms.map(([term]) => term[0].toUpperCase()))];
  return (
    <>
      <Section tone="page-top">
        <div className="container">
          <HeadSplit level="h1" title={page.h1} faded={page.faded} lead={page.lead} />
          <div className="glossary-tools">
            <Filter id="glossary-filter" label="Filter the glossary" placeholder="Filter terms, for example accrual" />
            <nav className="letters" aria-label="Letters">{letters.map((letter) => <a key={letter} href={`#letter-${letter.toLowerCase()}`}>{letter}</a>)}</nav>
          </div>
          <div className="glossary" data-filter-list="">
            {letters.map((letter) => (
              <section className="glossary-group" id={`letter-${letter.toLowerCase()}`} key={letter} data-filter-group="">
                <h2>{letter}</h2>
                <dl>
                  {terms.filter(([term]) => term[0].toUpperCase() === letter).map(([term, definition, link]) => (
                    <div className="term" id={slugify(text(term))} key={term} data-filter-item="">
                      <dt><Text>{term}</Text></dt>
                      <dd><Text>{definition}</Text>{link && <> <TextLink to={link}><Text>{site.get(link).nav}</Text></TextLink></>}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
            <p className="filter-empty" hidden data-filter-empty="">No term matches. <TextLink to="/contact/">Ask us</TextLink> and we will explain it.</p>
          </div>
        </div>
      </Section>
      <Blocks blocks={page.blocks} />
      <Cta tone={page.blocks?.length ? '' : 'section-paper'} />
    </>
  );
}

/** The page with all questions, in groups. */
export const FaqPage = ({ page }) => (
  <>
    <Section tone="page-top">
      <div className="container">
        <div className="head center"><h1><Title faded={page.faded}>{page.h1}</Title></h1><p className="lead"><Text>{page.lead}</Text></p></div>
        <div className="faq-tools"><Filter id="faq-filter" label="Search the answers" placeholder="Search, for example quote or portal" /></div>
        <div className="faq-groups" data-filter-list="">
          {page.groups.map((group) => (
            <section className="faq-group" id={slugify(group.h)} key={group.h} data-filter-group="">
              <div className="faq-group-head"><h2><Text>{group.h}</Text></h2><p><Text>{group.lead}</Text></p></div>
              <div className="faq-list faq-list--two"><Questions items={group.items} data-filter-item="" /></div>
            </section>
          ))}
          <p className="filter-empty" hidden data-filter-empty="">No answer matches. <TextLink to="/contact/">Ask us</TextLink> and we will reply personally.</p>
        </div>
      </div>
    </Section>
    <Blocks blocks={page.blocks} />
    <Cta />
  </>
);

/** An overview with a heading and link cards in groups (guides). A country lists its own pages, the default version those of all countries. */
export function Hub({ page }) {
  const { region, site } = useSite();
  const shown = (links) => links.filter((slug) => !region.path || [undefined, region.key].includes(site.get(slug).only));
  return (
  <>
    <Section tone="page-top"><div className="container"><HeadSplit level="h1" title={page.h1} faded={page.faded} lead={page.lead} /><CardList links={page.featured} level="h2" /></div></Section>
    {page.groups.map((group, index) => (
      <Section tone={index % 2 ? '' : 'section-paper'} key={index}><div className="container"><HeadSplit title={group.h2} faded={group.faded} lead={group.lead} /><CardList links={shown(group.links)} /></div></Section>
    ))}
    <Blocks blocks={page.blocks} />
    <Cta tone={page.groups.length % 2 ? '' : 'section-paper'} />
  </>
  );
}

/** Every page of the website on one page, for people and for search engines. */
export function Sitemap({ page }) {
  const { site } = useSite();
  const group = (name) => site.pages.filter((item) => item.group === name);
  const hub = (slug) => group('hub').filter((item) => item.slug === slug);
  const lists = [
    ['Start', [...group('home'), ...group('company')]],
    ['Services', [...hub('/services/'), ...group('service')]],
    ['Ways to work with us', group('solution')],
    ['Industries', [...hub('/industries/'), ...group('industry')]],
    ['Guides', [...hub('/guides/'), ...group('guide')]],
    ['More', [...group('resource'), { slug: '/legal-notice/', nav: 'Legal notice', fixed: true }, { slug: '/privacy/', nav: 'Privacy policy', fixed: true }, { slug: '/terms/', nav: 'Terms of use', fixed: true }]],
  ];
  return (
    <>
      <Section tone="page-top">
        <div className="container">
          <HeadSplit level="h1" title={page.h1} faded={page.faded} lead={page.lead} />
          <div className="sitemap">
            {lists.map(([title, pages]) => (
              <section className="sitemap-group" key={title}>
                <h2>{title}</h2>
                <ul>{pages.map((item) => <li key={item.slug}><A to={item.slug} everywhere={item.fixed}><Text>{item.nav}</Text></A></li>)}</ul>
              </section>
            ))}
          </div>
        </div>
      </Section>
      <Cta />
    </>
  );
}
