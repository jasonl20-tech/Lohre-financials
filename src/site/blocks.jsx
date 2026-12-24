// Building blocks of the pages: each one is a section. Pages in src/site/content list them as data,
// pages in src/site/pages use them directly. The look of every block is in styles.css.
// tone: 'section-paper' for a paper background, '' for white.
import { A, Button, HeadSplit, Paragraphs, Photo, PhotoFrame, PortalShot, Section, Sheet, Text, Ticks, Title, useSite } from './parts.jsx';
import { RULES as SERVICE_RULES } from './content/rules.js';
import { INDUSTRY_RULES } from './content/industry-rules.js';
import { regions } from './regions.js';
import { EMAILS } from './structure.js';

// The rules of a country, by topic: the service pages use the first set, the industry pages the second.
const RULES = { ...SERVICE_RULES, ...INDUSTRY_RULES };

const CONSULT = ['Schedule a consultation', '/contact/'];

/** Top of the page: h1 and lead on the left; a photo, an example document or the portal on the right. */
export const Hero = ({ h1, faded, lead, button = CONSULT, sheet, portal, photo = 'charts' }) => (
  <Section tone="page-hero">
    <div className="container meet">
      <div className="meet-text">
        <h1><Title faded={faded}>{h1}</Title></h1>
        <p className="lead"><Text>{lead}</Text></p>
        {button && <Button to={button[1]}>{button[0]}</Button>}
      </div>
      {sheet && <div className="hero-figure"><Sheet sheet={sheet} /></div>}
      {portal && <div className="hero-figure"><PortalShot small eager /></div>}
      {!sheet && !portal && <PhotoFrame name={photo} eager />}
    </div>
  </Section>
);

/** Heading on the left, a grid of short points on the right. */
export const Reasons = ({ tone, h2, faded, lead, button, items, ordered = false, id }) => {
  const List = ordered ? 'ol' : 'ul';
  return (
    <Section tone={tone} id={id}>
      <div className="container split-reasons">
        <div className="split-intro">
          <h2><Title faded={faded}>{h2}</Title></h2>
          <p className="lead"><Text>{lead}</Text></p>
          {button && <Button className="split-cta" to={button[1]}>{button[0]}</Button>}
        </div>
        <List className="reasons">
          {items.map(([title, text], index) => <li className="reason" key={index}><h3><Text>{title}</Text></h3><p><Text>{text}</Text></p></li>)}
        </List>
      </div>
    </Section>
  );
};

/** An example document on ink, with a split heading above it. */
export const Figure = ({ tone, h2, faded, lead, sheet }) => (
  <Section tone={tone}><div className="container"><HeadSplit title={h2} faded={faded} lead={lead} /><Sheet sheet={sheet} /></div></Section>
);

/** A photo in the brand duotone next to a text. */
export const PhotoText = ({ tone, photo, h2, faded, lead, ticks, button, flip, id }) => (
  <Section tone={tone} id={id}>
    <div className={`container meet${flip ? ' meet--flip' : ''}`}>
      <PhotoFrame name={photo} />
      <div className="meet-text">
        <h2><Title faded={faded}>{h2}</Title></h2>
        <Paragraphs>{lead}</Paragraphs>
        <Ticks items={ticks} />
        {button && <Button to={button[1]} everywhere={button[2]}>{button[0]}</Button>}
      </div>
    </div>
  </Section>
);

/** Steps in a row, in the order they happen. */
export const Steps = ({ tone, h2, faded, lead, items }) => (
  <Section tone={tone}>
    <div className="container">
      <HeadSplit title={h2} faded={faded} lead={lead} />
      <ol className={`steps${items.length === 3 ? ' steps--three' : ''}`}>
        {items.map(([title, text], index) => <li className="step" key={index}><h3><Text>{title}</Text></h3><p><Text>{text}</Text></p></li>)}
      </ol>
    </div>
  </Section>
);

/** Longer explanation in two columns. */
export const Prose = ({ tone, h2, faded, lead, cols, lang }) => (
  <Section tone={tone} lang={lang}>
    <div className="container">
      <div className="head"><h2><Title faded={faded}>{h2}</Title></h2>{lead && <p className="lead"><Text>{lead}</Text></p>}</div>
      <div className="prose-cols">
        {cols.map((col, index) => <div key={index}><h3><Text>{col.h3}</Text></h3><Paragraphs className="prose-p">{col.p}</Paragraphs><Ticks items={col.ticks} /></div>)}
      </div>
    </div>
  </Section>
);

/** What the law of this country asks of the books (content/rules.js). Nothing on the version without a country. */
export function Rules({ topic, tone }) {
  const { region } = useSite();
  const found = RULES[topic][region.key];
  return found ? <Prose tone={tone} {...found} /> : null;
}

/** One question that opens. The same questions also go to search engines, see faqOf in render.jsx. */
export const Questions = ({ items, ...rest }) => items.map(([question, answer], index) => (
  <details key={index} {...rest}><summary><Text>{question}</Text></summary>{[].concat(answer).map((text, i) => <p key={i}><Text>{text}</Text></p>)}</details>
));
export const Faq = ({ tone, h2 = 'Questions and answers.', faded, lead = 'Can\'t find your answer? Write to us and we will reply personally.', button = ['Ask a question', '/contact/'], items, id = 'faq' }) => (
  <Section tone={tone} id={id}>
    <div className="container faq-grid">
      <div className="faq-side">
        <h2><Title faded={faded}>{h2}</Title></h2>
        <p className="lead"><Text>{lead}</Text></p>
        <Button kind="outline" to={button[1]}>{button[0]}</Button>
      </div>
      <div className="faq-list"><Questions items={items} /></div>
    </div>
  </Section>
);

/** Three links to related pages. */
export function Related({ tone, h2 = 'More of what we do.', faded, links }) {
  const { site } = useSite();
  return (
    <Section tone={tone}>
      <div className="container">
        <div className="head"><h2><Title faded={faded}>{h2}</Title></h2></div>
        <ul className="portal-points more-links" role="list">
          {links.map((slug) => {
            const page = site.get(slug);
            return <li key={slug}><h3><A to={slug}><Text>{page.nav}</Text></A></h3><p><Text>{page.card}</Text></p></li>;
          })}
        </ul>
      </div>
    </Section>
  );
}

/** Link cards with an image. */
export function CardList({ links, level: H = 'h3' }) {
  const { region, site } = useSite();
  return (
    <ul className="cards" role="list">
      {links.map((slug) => {
        const page = site.get(slug);
        const withPhoto = page.cover?.kind === 'photo';
        // A page that exists in one country only is linked there, also from the default version
        const home = page.only && page.only !== region.key && regions.find((item) => item.key === page.only);
        return (
          <li className="card" key={slug}>
            <A className="card-link" to={home ? `${home.path}${slug}` : slug} everywhere={Boolean(home)}>
              <div className={`card-img${withPhoto ? ' card-img--photo' : ''}`}>
                {withPhoto ? <Photo name={page.cover.name} sizes="(max-width: 760px) 100vw, 33vw" />
                  : <img src={`/assets/covers/${slug.split('/').filter(Boolean).pop()}.webp`} width={1200} height={800} alt="" loading="lazy" />}
              </div>
              <H><Text>{page.h1 || page.nav}</Text></H>
              <p><Text>{page.card}</Text></p>
            </A>
          </li>
        );
      })}
    </ul>
  );
}
export const Cards = ({ tone, h2, faded, lead, links }) => (
  <Section tone={tone}><div className="container"><HeadSplit title={h2} faded={faded} lead={lead} /><CardList links={links} /></div></Section>
);

/** Closing contact block, the same on almost every page. */
export const Cta = ({ tone = 'section-paper', lead = 'Tell us briefly about your business. We reply personally, usually within one business day, and arrange a free 30-minute intro call.', id, emails = EMAILS.slice(0, 2), children }) => (
  <Section tone={tone} id={id}>
    <div className="container">
      <div className="cta-box">
        <div className="cta-main">
          <h2>Let's talk about your books.</h2>
          <p className="lead">{lead}</p>
          <div className="cta-actions">{children || <><Button kind="accent" to="/contact/">Contact us</Button><Button kind="light" to="/pricing/">See pricing</Button></>}</div>
        </div>
        <div className="cta-side">
          <dl className="contact-list">{emails.map(([label, mail]) => <div key={mail}><dt>{label}</dt><dd><a href={`mailto:${mail}`}>{mail}</a></dd></div>)}</dl>
        </div>
      </div>
    </div>
  </Section>
);

const BLOCKS = { hero: Hero, reasons: Reasons, figure: Figure, photo: PhotoText, steps: Steps, prose: Prose, rules: Rules, faq: Faq, related: Related, cards: Cards, cta: Cta };

/** The blocks of a page. White and paper sections take turns below the top of the page. */
export function Blocks({ blocks = [] }) {
  const { region } = useSite();
  let paper = true;
  return blocks.filter(({ type, topic }) => type !== 'rules' || RULES[topic][region.key]).map(({ type, ...props }, index) => {
    const Block = BLOCKS[type];
    if (!Block) throw new Error(`Unknown block: ${type}`);
    if (type === 'hero') return <Block key={index} {...props} />;
    const tone = props.tone ?? (paper ? 'section-paper' : '');
    paper = tone !== 'section-paper';
    return <Block key={index} {...props} tone={tone} />;
  });
}
