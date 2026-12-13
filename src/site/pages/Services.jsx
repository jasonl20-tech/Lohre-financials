import { Cta, PhotoText, Reasons } from '../blocks.jsx';
import { A, HeadSplit, Section, Text, useSite } from '../parts.jsx';
import { Pillars } from '../sections.jsx';
import { MENU } from '../structure.js';

export const meta = {
  slug: '/services/', nav: 'Services', group: 'hub',
  card: 'Day-to-day accounting in QuickBooks Online, from clean categories to the annual numbers.',
  title: 'Accounting and bookkeeping services{{in}}',
  description: 'Accounting services in QuickBooks Online for businesses{{inCountry}}: monthly bookkeeping, bank reconciliation, reports, annual evaluations, setup and cleanup.',
};

const INCLUDED = [
  ['A named account manager', 'One person knows your books and stays your contact from setup to year-end.'],
  ['Calls on Zoom', 'We set up your books with you, answer questions during the year and walk you through your year-end numbers.'],
  ['Technical help', 'Bank connections, user access and QuickBooks questions are part of our support.'],
  ['{{taxTitle}}', '{{taxText}}'],
];

export default function Services() {
  const { site } = useSite();
  return (
    <>
      <Section>
        <div className="container"><HeadSplit level="h1" title="Accounting services{{inCountry}}." lead={meta.card} /><Pillars level="h2" /></div>
      </Section>
      <Section tone="section-paper">
        <div className="container">
          <HeadSplit title="Every service" faded="in detail." lead="Each part of the work has its own page, with an example document and answers to common questions." />
          <div className="link-groups">
            {MENU[0].cols.map((col) => (
              <div className="link-group" key={col.title}>
                <h3>{col.title}</h3>
                <ul>{col.links.map((slug) => <li key={slug}><A to={slug}><span><Text>{site.get(slug).nav}</Text></span><small><Text>{site.get(slug).card}</Text></small></A></li>)}</ul>
              </div>
            ))}
          </div>
        </div>
      </Section>
      <Reasons h2="Included in every engagement." lead="Whichever service you start with, you work with the same people in the same way." items={INCLUDED} />
      <PhotoText tone="section-paper" photo="charts" h2="Set up around" faded="your industry." button={['See industries', '/industries/']}
        lead="An online shop needs different accounts than a clinic or a building company. We set up QuickBooks around how your business earns and spends." />
      <Cta tone="" />
    </>
  );
}
