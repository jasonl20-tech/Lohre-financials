import { Cta, PhotoText, Reasons } from '../blocks.jsx';
import { HeadSplit, PortalShot, Section } from '../parts.jsx';

export const meta = {
  slug: '/client-portal/', nav: 'Client portal', group: 'company',
  card: 'Upload documents, download reports and write to your account manager with one login.',
  title: 'Client portal for documents and reports',
  description: 'The client portal for our clients{{inCountry}}: upload documents, download your reports and write to your account manager with one login.',
};

const FEATURES = [
  ['Upload documents', 'Receipts, bank statements and contracts, from your computer or your phone.'],
  ['Download reports', 'Your profit and loss, balance sheet and annual evaluation.'],
  ['Write to your account manager', 'Ask a question and read the answer in the same place.'],
  ['See where your books stand', 'Which month is closed, which is in progress and which documents are still missing.'],
];

export default function ClientPortal() {
  return (
    <>
      <Section>
        <div className="container">
          <HeadSplit level="h1" title="Your client portal." faded="Everything in one place." lead="Upload documents, download your reports and write to your account manager, all with one login." />
          <PortalShot eager />
        </div>
      </Section>
      <Reasons tone="section-paper" h2="What you can do in the portal." lead="One place for your documents, your numbers and your questions." button={['Become a client', '/contact/']} items={FEATURES} />
      <PhotoText photo="call" h2="Your account manager" faded="sets it up with you." button={['Sign in to the portal', '/login/', true]}
        lead="You get your login when we start working together. On a first call we show you where everything is and which documents we need." />
      <Cta />
    </>
  );
}
