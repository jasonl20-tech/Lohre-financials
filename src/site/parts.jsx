// The smallest parts of every page: texts, links, buttons, photos and example documents.
import { createContext, use } from 'react';
import { T, money } from './texts.js';

/** What every part may need: { region, site, page, text }. */
export const Site = createContext(null);
export const useSite = () => use(Site);

// [label](/address/) becomes a link inside the current country version, **text** becomes bold
const MARKS = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;

/** A text from the content: filled in for this country, with its links and bold words. */
export function Text({ children }) {
  const { text } = useSite();
  const source = text(children);
  const parts = [];
  let at = 0;
  for (const found of source.matchAll(MARKS)) {
    if (found.index > at) parts.push(source.slice(at, found.index));
    parts.push(found[3] ? <strong key={found.index}>{found[3]}</strong> : <TextLink key={found.index} to={found[2]}>{found[1]}</TextLink>);
    at = found.index + found[0].length;
  }
  if (at < source.length) parts.push(source.slice(at));
  return parts;
}

/** A link. Addresses that start with "/" stay inside the country version, unless it says everywhere. The German pages exist once. */
export function A({ to, everywhere = false, ...rest }) {
  const { region } = useSite();
  return <a href={to.startsWith('/') && !to.startsWith('/de/') && !everywhere ? `${region.path}${to}` : to} {...rest} />;
}
export const TextLink = (props) => <A className="text-link" {...props} />;
export const Button = ({ kind = 'primary', className = '', ...rest }) => <A className={`btn btn-${kind}${className ? ` ${className}` : ''}`} {...rest} />;

/** "Bank reconciliation, done every month." with the second part faded. */
export const Title = ({ children, faded }) => <><Text>{children}</Text>{faded && <> <span className="faded"><Text>{faded}</Text></span></>}</>;

/** One paragraph, or several when the content is a list. */
export const Paragraphs = ({ className = 'lead', children }) => [].concat(children).map((text, index) => <p key={index} className={className}><Text>{text}</Text></p>);
export const Ticks = ({ items }) => items?.length > 0 && <ul className="ticks">{items.map((item, index) => <li key={index}><Text>{item}</Text></li>)}</ul>;

export const Section = ({ tone = '', children, ...rest }) => (
  <section className={`section${tone ? ` ${tone}` : ''}`} {...rest}>{children}</section>
);
/** Heading on the left, introduction on the right. */
export const HeadSplit = ({ level: H = 'h2', title, faded, lead, children }) => (
  <div className="head-split">
    <H><Title faded={faded}>{title}</Title></H>
    {(lead || children) && <p className="lead">{lead && <Text>{lead}</Text>}{children && <> {children}</>}</p>}
  </div>
);

// ---------- Photos ----------
// [file, description, width, height, widths of the WebP versions]
const PHOTOS = {
  bookkeeping: ['service-bookkeeping', 'Desk with a calculator, printed charts and a laptop'],
  annual: ['service-annual', 'Laptop showing a revenue dashboard, with hands on the keyboard'],
  setup: ['service-setup', 'Binders, a calculator and a pie chart on a desk'],
  charts: ['review-charts', 'Hands holding a printed report with charts next to a laptop'],
  reports: ['photo-reports', 'Laptop on a desk showing a dashboard with charts'],
  desk: ['photo-desk', 'Desk with a notebook, a phone calculator and printed charts'],
  calculator: ['photo-calculator', 'Hands typing figures into a desk calculator'],
  call: ['meeting-call', 'Accountant on a video call with a client, going through figures on a laptop', 2000, 1125, [800, 1600]],
};

/** A photo as WebP in two sizes with a JPEG behind it. eager: for the photo at the top of a page. */
export function Photo({ name, eager = false, sizes = '(max-width: 980px) 100vw, 55vw', className }) {
  if (!PHOTOS[name]) throw new Error(`Unknown photo: ${name}`);
  const [file, alt, width = 1200, height = 800, widths = [600, 1200]] = PHOTOS[name];
  return (
    <picture>
      <source type="image/webp" srcSet={widths.map((w) => `/assets/${file}-${w}.webp ${w}w`).join(', ')} sizes={sizes} />
      <img className={className} src={`/assets/${file}.jpg`} width={width} height={height} alt={alt} {...(eager ? { fetchPriority: 'high' } : { loading: 'lazy' })} />
    </picture>
  );
}
export const PhotoFrame = ({ className = '', ...photo }) => <div className={`meet-photo${className}`}><Photo {...photo} /></div>;

/** The screenshot of the client portal on ink. */
export function PortalShot({ small = false, eager = false }) {
  return (
    <div className={`portal-stage${small ? ' portal-stage--small' : ''}`}>
      <img className="portal-shot" alt="The Lohre & Co. client portal with the status of the books, a revenue chart, reports, messages and document upload"
        {...(small ? { src: '/assets/client-portal-1200.webp', width: 1200, height: 750 } : {
          src: '/assets/client-portal.webp', srcSet: '/assets/client-portal-1200.webp 1200w, /assets/client-portal.webp 2400w', sizes: '(max-width: 1200px) 100vw, 1152px', width: 2400, height: 1500,
        })}
        {...(eager ? { fetchPriority: 'high' } : { loading: 'lazy' })} />
    </div>
  );
}

// ---------- Example documents ----------
/** A small table that looks like a report. stage: on ink, with a note below. */
export function Sheet({ sheet, stage = true }) {
  const { region, text } = useSite();
  const { m, fmt } = money(region);
  const rows = (typeof sheet.rows === 'function' ? sheet.rows({ m, t: region.terms, region, T }) : sheet.rows).map((row) => (row.total ? row : { cells: row }));
  const head = typeof sheet.head === 'function' ? sheet.head(region) : sheet.head;
  const cell = (value) => (typeof value === 'number' ? fmt(value) : <Text>{value}</Text>);
  // A column that holds no amounts at all is a column of words and reads from the left
  const words = head.map((_, i) => i > 0 && rows.every((row) => typeof row.cells[i] !== 'number'));
  const table = (
    <div className={`sheet${head.length > 3 ? ' sheet--wide' : ''}`}>
      <div className="sheet-head">
        <p className="sheet-title"><Text>{sheet.title}</Text></p>
        <p className="sheet-sub"><Text>{sheet.sub}</Text></p>
      </div>
      <table>
        <thead><tr>{head.map((label, i) => (text(label) ? <th key={i} scope="col" className={words[i] ? 'is-text' : undefined}><Text>{label}</Text></th> : <td key={i} />))}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className={row.total ? 'is-total' : undefined}>
              <th scope="row">{cell(row.cells[0])}</th>
              {row.cells.slice(1).map((value, i) => <td key={i} className={words[i + 1] ? 'is-text' : undefined}>{cell(value)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  if (!stage) return table;
  return (
    <div className="sheet-stage">
      {table}
      {sheet.note !== false && <p className="sheet-note"><Text>{sheet.note === true ? 'Example with made-up figures, in {{currencyName}}.' : sheet.note}</Text></p>}
    </div>
  );
}
