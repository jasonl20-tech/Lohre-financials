// The whole page around the content: <head>, the header with its menus and the large footer.
// What the menus and the footer list is defined in structure.js.
import german from './content/german.js';
import { A, Button, Text, useSite } from './parts.jsx';
import { SITE, regions } from './regions.js';
import { alternates, trailOf } from './seo.js';
import { EMAILS, FOOTER, MENU } from './structure.js';

const FIRM = 'Lohre & Co. Financial Group';
const countries = regions.filter((region) => region.path);
/** This page in another country. A page that exists in one country only leads to the overview above it. */
const sameIn = (region, page) => `${region.path}${page.only && page.only !== region.key ? page.parent : page.slug}`;

const Flag = ({ region }) => (region.flag ? <img className="flag" src={`/assets/flags/${region.flag}.svg`} width={60} height={30} alt="" loading="lazy" /> : (
  <svg className="flag-globe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.300 6.400-3.900 9c-2.600-2.600-3.900-5.600-3.900-9s1.300-6.400 3.900-9z" /></svg>
));
const Chevron = ({ className }) => <svg className={className} viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;
const Logo = ({ href, lazy = false }) => (
  <a className="brand" href={href} aria-label={`${FIRM} — home`}><img className="brand-logo" src="/assets/logo-white.svg" width={878} height={206} alt="" loading={lazy ? 'lazy' : undefined} /></a>
);
const FooterMark = () => <img className="footer-mark" src="/assets/logo-wordmark-white.svg" width={782} height={86} alt="" loading="lazy" />;

/** A link in the menu or the footer, marked when it leads to the page that is open. */
function NavLink({ to, children }) {
  const { page, site } = useSite();
  return <A to={to} aria-current={to === page.slug ? 'page' : undefined}>{children || <Text>{site.get(to).nav}</Text>}</A>;
}

/** <html> and <head>. files: the built style sheet and script. */
export function Html({ lang = 'en', title, description, files, scripts = true, head, children }) {
  return (
    <html lang={lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        {head}
        <meta name="theme-color" content="#2c2830" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preload" href="/assets/fonts/InterVariable.woff2" as="font" type="font/woff2" crossOrigin="" />
        {files.css.map((file) => <link rel="stylesheet" href={file} key={file} />)}
        {scripts && <script type="module" src={files.js} />}
      </head>
      <body>{children}</body>
    </html>
  );
}

/** What search engines and social networks read in the <head>. */
export function Meta({ title, description, url, image, data }) {
  const { page, region } = useSite();
  const guide = page.group === 'guide';
  const og = { type: guide ? 'article' : 'website', site_name: FIRM, locale: region.ogLocale, title, description, url, image: image || `${SITE}/assets/og.jpg`, 'image:width': 1200, 'image:height': image ? 800 : 630, 'image:alt': FIRM };
  const twitter = { card: 'summary_large_image', title, description, image: og.image };
  return (
    <>
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
      <link rel="canonical" href={url} />
      {(region.lang === 'de' ? [] : alternates(page)).map(({ code, href }) => <link rel="alternate" hrefLang={code} href={href} key={code} />)}
      {Object.entries(og).map(([name, value]) => <meta property={`og:${name}`} content={value} key={name} />)}
      {Object.entries(twitter).map(([name, value]) => <meta name={`twitter:${name}`} content={value} key={name} />)}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: data }} />
    </>
  );
}

function MenuItem({ item }) {
  const { page, site } = useSite();
  const current = item.match.some((match) => page.slug.startsWith(match));
  const className = `nav-top${current ? ' is-current' : ''}`;
  if (!item.cols) return <li><A className={className} to={item.href} aria-current={item.href === page.slug ? 'page' : undefined}>{item.label}</A></li>;
  return (
    <li>
      <details className="nav-menu" name="site-menu">
        <summary className={className}>{item.label}<Chevron className="nav-chevron" /></summary>
        <div className="nav-panel">
          <div className="container nav-panel-inner">
            <div className="nav-intro"><p>{item.intro.text}</p><A className="text-link" to={item.href}>{item.intro.link}</A></div>
            {item.cols.map((col) => (
              <div className={`nav-col${col.describe ? ' nav-col--describe' : ''}`} key={col.title}>
                <p className="nav-col-title">{col.title}</p>
                <ul>
                  {col.links.map((to) => (
                    <li key={to}><NavLink to={to}>{col.describe && <><span><Text>{site.get(to).nav}</Text></span><small><Text>{site.get(to).card}</Text></small></>}</NavLink></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </details>
    </li>
  );
}

function Header() {
  const { page, region } = useSite();
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo href={`${region.path}/`} />
        <button className="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
          <svg className="icon icon-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          <svg className="icon icon-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <nav className="nav" id="site-nav" aria-label="Main">
          <ul className="nav-links">{MENU.map((item) => <MenuItem item={item} key={item.label} />)}</ul>
          <div className="nav-actions">
            <details className="country" data-country="">
              <summary className="country-toggle">
                {region.path && <span className="sr-only">Country: </span>}
                <span className="country-flag"><Flag region={region} /></span>
                <span className="country-label">{region.label}</span>
                <Chevron className="country-chevron" />
              </summary>
              <ul className="country-list">
                {countries.map((item) => <li key={item.key}><a className="country-option" href={sameIn(item, page)} hrefLang={item.lang} aria-current={item === region ? 'true' : undefined}><Flag region={item} />{item.label}</a></li>)}
              </ul>
            </details>
            <Button kind="accent" className="btn-sm" to="/contact/">Contact</Button>
            {/* Sign-in of the client portal; one address for every country version */}
            <Button kind="rose-outline" className="btn-sm" to="/login/" everywhere>Login</Button>
          </div>
        </nav>
      </div>
    </header>
  );
}

const FooterColumn = ({ title, wide, children }) => <div className={`footer-col${wide ? ' footer-col--wide' : ''}`}><h2>{title}</h2>{children}</div>;
const Copyright = () => <p>© <span data-year="">{new Date().getFullYear()}</span> {FIRM}</p>;

function Footer() {
  const { page, region, site } = useSite();
  const steps = trailOf(page, site);
  return (
    <footer className="site-footer">
      <div className="container">
        {steps.length > 0 && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>{steps.map((step, index) => <li key={step.slug}>{index === steps.length - 1 ? <span aria-current="page"><Text>{step.nav}</Text></span> : <A to={step.slug}><Text>{step.nav}</Text></A>}</li>)}</ol>
          </nav>
        )}
        <div className="footer-top">
          <div className="footer-brand"><Logo href={`${region.path}/`} lazy /><p className="footer-about">{region.footerAbout} We work in English and German.</p></div>
          <ul className="footer-emails">
            {EMAILS.map(([label, email, note]) => <li key={email}><span className="footer-email-label">{label}</span><a href={`mailto:${email}`}>{email}</a><span className="footer-email-note">{note}</span></li>)}
          </ul>
        </div>
        <div className="footer-menus">
          {FOOTER.map((col) => (
            <FooterColumn title={col.title} wide={col.wide} key={col.title}>
              <ul>
                {(col.links || site.pages.filter((item) => item.group === col.group).map((item) => item.slug)).map((to) => <li key={to}><NavLink to={to} /></li>)}
                {col.all && <li><NavLink to={col.all}>All {col.title.toLowerCase()}</NavLink></li>}
              </ul>
            </FooterColumn>
          ))}
          <FooterColumn title="Countries">
            <ul className="footer-countries">
              {countries.map((item) => <li key={item.key}><a href={sameIn(item, page)} hrefLang={item.lang} aria-current={item === region ? 'true' : undefined}><Flag region={item} />{item.label}</a></li>)}
              {german.map(({ slug, nav }) => <li key={slug}><a href={slug} hrefLang="de" lang="de">{nav}</a></li>)}
            </ul>
          </FooterColumn>
          <FooterColumn title="Legal">
            <ul><li><a href="/legal-notice/">Legal notice</a></li><li><a href="/privacy/">Privacy policy</a></li><li><a href="/terms/">Terms of use</a></li><li><NavLink to="/sitemap/" /></li></ul>
          </FooterColumn>
        </div>
        <div className="footer-bottom"><Copyright /><p>Accounting in QuickBooks Online {region.forBusinesses}.</p></div>
        <FooterMark />
      </div>
    </footer>
  );
}

const Skip = () => <a className="skip-link" href="#main">Skip to content</a>;

export const Frame = ({ children }) => <><Skip /><Header /><main id="main">{children}</main><Footer /></>;

/** The frame of the German pages: the same header and footer, with the few links that exist in German. */
export function GermanFrame({ children }) {
  const { page } = useSite();
  const links = german.map(({ slug, label, nav }) => ({ slug, label, nav, current: slug === page.slug ? 'page' : undefined }));
  return (
    <>
      <a className="skip-link" href="#main">Zum Inhalt</a>
      <header className="site-header">
        <div className="container header-inner">
          <Logo href={page.english} />
          <button className="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menü öffnen">
            <svg className="icon icon-open" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            <svg className="icon icon-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <nav className="nav" id="site-nav" aria-label="Hauptmenü">
            <ul className="nav-links">
              {links.map(({ slug, label, current }) => <li key={slug}><a className={`nav-top${current ? ' is-current' : ''}`} href={slug} aria-current={current}>{label}</a></li>)}
              <li><a className="nav-top" href={page.english} hrefLang="en" lang="en">English</a></li>
            </ul>
            <div className="nav-actions">
              <Button kind="accent" className="btn-sm" to="#contact-form">Kontakt</Button>
              <Button kind="rose-outline" className="btn-sm" to="/login/" everywhere>Login</Button>
            </div>
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand"><Logo href={page.english} lazy /><p className="footer-about">Laufende Buchhaltung in QuickBooks Online für Firmen in den USA, in Großbritannien und in den Vereinigten Arabischen Emiraten. Auf Deutsch und Englisch.</p></div>
            <ul className="footer-emails"><li><span className="footer-email-label">Anfragen</span><a href={`mailto:${EMAILS[0][1]}`}>{EMAILS[0][1]}</a><span className="footer-email-note">Neue Mandanten, Angebote und allgemeine Fragen.</span></li></ul>
          </div>
          <div className="footer-menus">
            <FooterColumn title="Auf Deutsch"><ul>{links.map(({ slug, nav, current }) => <li key={slug}><a href={slug} aria-current={current}>{nav}</a></li>)}</ul></FooterColumn>
            <FooterColumn title="Auf Englisch"><ul>{[['Leistungen', 'services/'], ['Preise', 'pricing/'], ['Ablauf', 'how-it-works/'], ['Über uns', 'about/']].map(([name, path]) => <li key={path}><a href={`${page.english}${path}`} hrefLang="en">{name}</a></li>)}</ul></FooterColumn>
            <FooterColumn title="Rechtliches"><ul><li><a href="/legal-notice/" hrefLang="en">Impressum</a></li><li><a href="/privacy/" hrefLang="en">Datenschutz</a></li><li><a href="/terms/" hrefLang="en">Nutzungsbedingungen</a></li></ul></FooterColumn>
          </div>
          <div className="footer-bottom"><Copyright /><p>Keine Steuerberatung und keine Hilfe in deutschen Steuersachen.</p></div>
          <FooterMark />
        </div>
      </footer>
    </>
  );
}

/** The slim frame of the pages that exist once for all countries. */
export const SlimFrame = ({ className, inner, legal, children }) => (
  <>
    <Skip />
    <header className="site-header"><div className="container header-inner"><Logo href="/" /><a className="btn btn-light btn-sm" href="/">Back to website</a></div></header>
    <main id="main" className={className}><div className={`container${inner ? ` ${inner}` : ''}`}>{children}</div></main>
    {legal && (
      <footer className="site-footer"><div className="container">
        <div className="footer-bottom"><Copyright /><p><a href="/legal-notice/">Legal notice</a> · <a href="/privacy/">Privacy policy</a> · <a href="/terms/">Terms of use</a></p></div>
        <FooterMark />
      </div></footer>
    )}
  </>
);
