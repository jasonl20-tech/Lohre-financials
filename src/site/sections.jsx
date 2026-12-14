// Sections that several pages in src/site/pages share, or that need more than a building block.
import { Button, Photo, Section, Text, TextLink, useSite } from './parts.jsx';
import { EMAILS } from './structure.js';

/** The office photo across the whole width with the h1 on it. */
export const PhotoHero = ({ title, children }) => (
  <section className="hero-wrap">
    <div className="hero">
      <picture>
        <source type="image/webp" srcSet="/assets/hero-office.webp" />
        <img className="hero-bg" src="/assets/hero-office.jpg" width={1024} height={683} alt="Office building of Lohre & Co. Financial Group at dusk" fetchPriority="high" />
      </picture>
      <div className="hero-shade" aria-hidden="true" />
      <div className="container hero-grid"><h1>{title}</h1>{children && <div className="hero-actions">{children}</div>}</div>
    </div>
  </section>
);

/** One large statement with a short text below. */
export const Statement = ({ title, faded, lead, id }) => (
  <Section id={id}>
    <div className="container">
      <h2 className="statement-title">{title} <span className="faded"><Text>{faded}</Text></span></h2>
      <div className="statement-foot"><p className="lead"><Text>{lead}</Text></p></div>
    </div>
  </Section>
);

const PILLARS = [
  ['bookkeeping', 'Bookkeeping', '/services/bookkeeping/', 'Transactions recorded and categorised every month in QuickBooks Online. Bank and card accounts reconciled, and number checks before each close.'],
  ['annual', 'Annual evaluations', '/services/annual-evaluations/', 'Year-end profit and loss and balance sheet with a short written summary, so you see what changed and why.'],
  ['setup', 'Setup and cleanup', '/services/setup-and-cleanup/', 'QuickBooks setup, migration from QuickBooks Desktop or spreadsheets, and catch-up work for books that fell behind.'],
];
/** The three main services with a photo; the text opens on request. */
export const Pillars = ({ level: H = 'h3' }) => (
  <div className="pillars">
    {PILLARS.map(([photo, title, to, text]) => (
      <article className="pillar" key={to}>
        <div className="pillar-img"><Photo className="pillar-photo" name={photo} sizes="(max-width: 880px) 100vw, 33vw" /></div>
        <details className="pillar-more">
          <summary><H>{title}</H><span className="pillar-toggle" aria-hidden="true" /></summary>
          <p>{text}</p>
          <p><TextLink to={to}>More about {title[0].toLowerCase() + title.slice(1)}</TextLink></p>
        </details>
      </article>
    ))}
  </div>
);

/** The firm in two figures. They count up once when they come into view (main.js). */
export const Figures = () => (
  <Section tone="section-dark" id="facts" aria-label="The firm in figures">
    <div className="container big-figures">
      <div className="big-figure">
        <p className="big-figure-number"><span className="sr-only">96+</span><span aria-hidden="true"><span className="count" data-count-to="96">96</span>+</span></p>
        <h2 className="big-figure-label">Clients trust us with their accounting.</h2>
      </div>
      <div className="big-figure">
        <p className="big-figure-number"><span className="sr-only">3</span><span className="count count--one" data-count-to="3" aria-hidden="true">3</span></p>
        <h2 className="big-figure-label">Years of experience.</h2>
      </div>
    </div>
  </Section>
);

// What the form says, also after sending (browser/contact.js)
const FORM = {
  en: {
    title: 'Tell us about your books.', lead: 'Send a short message and we will reply within one business day.',
    name: 'Name', company: 'Company', email: 'Email', phone: 'Phone (optional)', country: 'Country', choose: 'Select country', message: 'Message', send: 'Send message',
    countries: { us: 'United States', uk: 'United Kingdom', dubai: 'Dubai (UAE)' },
    note: <>We use your details only to answer this message. Read our <a href="/privacy/">privacy policy</a>.</>,
    direct: 'Direct contact', emails: [EMAILS[1], EMAILS[0], EMAILS[2]],
    sending: 'Sending your message.', sent: 'Thank you. Your message has been sent, and we will reply within one business day.',
    failed: 'Your message could not be sent. Please email us at inquire@lohregroup.com.',
  },
  de: {
    title: 'Erzählen Sie uns von Ihrer Firma.', lead: 'Schreiben Sie uns kurz auf Deutsch oder Englisch. Wir antworten innerhalb eines Werktags.',
    name: 'Name', company: 'Firma', email: 'E-Mail', phone: 'Telefon (optional)', country: 'Land', choose: 'Land auswählen', message: 'Nachricht', send: 'Nachricht senden',
    countries: { us: 'USA', uk: 'Großbritannien', dubai: 'Dubai (VAE)' },
    note: <>Wir nutzen Ihre Angaben nur, um Ihnen zu antworten. Mehr dazu in der <a href="/privacy/" hrefLang="en">Datenschutzerklärung (Englisch)</a>.</>,
    direct: 'Direkt per E-Mail', emails: [['Anfragen', EMAILS[0][1], 'Neue Mandanten, Angebote und allgemeine Fragen.']],
    sending: 'Ihre Nachricht wird gesendet.', sent: 'Danke. Ihre Nachricht ist angekommen. Wir antworten innerhalb eines Werktags.',
    failed: 'Ihre Nachricht konnte nicht gesendet werden. Bitte schreiben Sie an inquire@lohregroup.com.',
  },
};
const Field = ({ label, as: Tag = 'input', wide, ...input }) => <label className={`field${wide ? ' field-wide' : ''}`}><span>{label}</span><Tag {...input} /></label>;

/** Contact form on the left, direct contact on the right. Sent by functions/contact.js; works without scripts, too. */
export function Contact({ level: H = 'h2' }) {
  const { region } = useSite();
  const Sub = H === 'h1' ? 'h2' : 'h3';
  const say = FORM[region.lang] || FORM.en;
  return (
    <Section tone="section-dark" id="contact-form">
      <div className="container">
        <div className="head center"><H>{say.title}</H><p className="lead">{say.lead}</p></div>
        <div className="contact-layout">
          <form className="contact-form" action="/contact" method="post" data-sending={say.sending} data-sent={say.sent} data-failed={say.failed}>
            {region.lang === 'de' && <input type="hidden" name="lang" value="de" />}
            <Field label={say.name} type="text" name="name" maxLength={120} autoComplete="name" required />
            <Field label={say.company} type="text" name="company" maxLength={160} autoComplete="organization" />
            <Field label={say.email} type="email" name="email" maxLength={254} autoComplete="email" required />
            <Field label={say.phone} type="tel" name="phone" maxLength={40} autoComplete="tel" />
            <div className="field">
              <span className="field-label" id="form-country-label">{say.country}</span>
              <div className="dd" data-dd="">
                <input type="hidden" name="country" value={region.formCountry} />
                <button className="dd-toggle" type="button" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="form-country-label form-country-value">
                  <span id="form-country-value">{say.countries[region.formCountry] || say.choose}</span>
                  <svg className="dd-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </button>
                <ul className="dd-list" role="listbox" aria-labelledby="form-country-label" hidden>
                  {Object.entries(say.countries).map(([key, label]) => <li className="dd-option" role="option" tabIndex={-1} aria-selected={key === region.formCountry} data-value={key} key={key}>{label}</li>)}
                </ul>
              </div>
            </div>
            <Field label={say.message} as="textarea" wide name="message" rows={5} maxLength={5000} />
            <div className="field-trap" aria-hidden="true"><label>Website <input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <button className="btn btn-accent" type="submit">{say.send}</button>
            <p className="form-status" role="status" />
            <p className="form-note">{say.note}</p>
          </form>
          <aside className="direct">
            <Sub>{say.direct}</Sub>
            <ul className="email-list">
              {say.emails.map(([label, email, note]) => <li key={email}><span className="email-label">{label}</span><a href={`mailto:${email}`}>{email}</a><span className="email-note">{note}</span></li>)}
            </ul>
          </aside>
        </div>
      </div>
    </Section>
  );
}

export const Center = ({ level: H = 'h2', title, lead, button }) => (
  <div className="head center"><H>{title}</H><p className="lead"><Text>{lead}</Text></p>{button && <Button to={button[1]}>{button[0]}</Button>}</div>
);
