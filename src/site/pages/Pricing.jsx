import { Faq, Reasons } from '../blocks.jsx';
import { Button, Section, Text } from '../parts.jsx';
import { Center } from '../sections.jsx';

const FAQ = [
  ['What does it cost?', 'Our smallest package starts from {{price}} per month, in {{currencyName}}. Beyond that, every offer is set up for the business: we look at your company, your transactions and your accounts, and then make you an offer.'],
  ['Why should I send a request first?', 'So we can see what we are working with: what kind of business you run, how many transactions you have each month and how many bank and card accounts. With that, we set up an offer that fits your business and work with you on that basis.'],
  ['Do you offer special terms for startups?', 'Yes. We want to support startups and are open to ideas that help businesses. Startups can start with us right away, on very fair terms.'],
  ['Do you help us switch from our current software?', 'Yes. We transfer your books from your old accounting software or spreadsheets, check them and set up QuickBooks Online. We tell you exactly what you need to do and help with the technical side, from bank connections to user access. If you are starting from scratch, we can begin right away.'],
  ['How quickly do I get a quote?', 'We reply within one business day. After a short intro call, you receive a written quote.'],
];

export const meta = {
  slug: '/pricing/', nav: 'Pricing', group: 'company', faq: FAQ,
  card: 'Pricing on request, with fair terms for startups.',
  title: 'Accounting and bookkeeping pricing{{in}}',
  description: 'Pricing on request, with fair terms for startups. Our smallest package for QuickBooks Online accounting starts from {{price}} per month in {{currencyName}}.',
};

const PLANS = [
  {
    name: 'Startup', price: 'Fair terms', featured: true,
    text: 'We want to support startups. New businesses can start with us right away on very fair terms, and we are open to ideas that help businesses grow.',
    items: ['QuickBooks Online set up for your new company', 'Clean books from the first month', 'Monthly bookkeeping on startup terms'],
  },
  {
    name: 'Bookkeeping', price: 'On request',
    text: 'Ongoing bookkeeping in QuickBooks Online, set up around your business, your transactions and your accounts.',
    items: ['Transactions recorded and categorised every month', 'Bank and card accounts reconciled', 'Number checks before each close'],
  },
];
const SHAPES = [
  ['Bank and card accounts', 'How many accounts and cards we reconcile each month.'],
  ['Transaction volume', 'A few dozen transactions a month, or thousands from an online shop.'],
  ['Entities and countries', 'One company, or several entities across the US, the UAE and the UK.'],
  ['Scope', 'Monthly bookkeeping only, or also the transfer from your old software, year-end evaluation and cleanup of earlier months.'],
];

export default function Pricing() {
  return (
    <>
      <Section tone="pricing-intro">
        <div className="container"><Center level="h1" title="Pricing on request." lead="Every offer is set up for your business. Our smallest package starts from {{price}} per month, in {{currencyName}}." /></div>
      </Section>
      <Section tone="section-paper pricing-plans" id="plans">
        <div className="container">
          <div className="plans-grid">
            {PLANS.map((plan) => (
              <article className={`plan${plan.featured ? ' plan--featured' : ''}`} key={plan.name}>
                <h2>{plan.name}</h2>
                <p className="plan-price plan-price--quote"><strong>{plan.price}</strong></p>
                <p className="plan-desc">{plan.text}</p>
                <Button kind={plan.featured ? 'accent' : 'primary'} to="/contact/">Get in touch</Button>
                <p className="plan-included">What you get</p>
                <ul className="plan-list">{plan.items.map((item) => <li key={item}>{item}</li>)}</ul>
              </article>
            ))}
          </div>
          <div className="plan-switch">
            <div><h3>Coming from other software</h3><p>We transfer your books from your old accounting software or spreadsheets, check them and set up QuickBooks Online. We tell you exactly what we need from you and help with the technical side.</p></div>
            <div><h3>Starting from scratch</h3><p>We set everything up for you and can start right away.</p></div>
          </div>
          <p className="plan-note"><Text>{'All prices are in {{currencyName}} ({{currencyCode}}).'}</Text></p>
        </div>
      </Section>
      <Reasons ordered h2="What shapes your quote." lead="Four things decide where an engagement lands in price." items={SHAPES} />
      <Faq tone="section-paper" id="pricing-faq" h2="Questions about pricing." items={FAQ} />
      <Section>
        <div className="container"><Center title="Get a quote." lead="Send a short message and we will reply with a quote within one business day." button={['Request a quote', '/contact/']} /></div>
      </Section>
    </>
  );
}
