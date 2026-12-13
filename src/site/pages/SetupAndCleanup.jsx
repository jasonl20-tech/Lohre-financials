import { Cta, Figure, Hero, Reasons, Related } from '../blocks.jsx';
import { sheet } from '../texts.js';

export const meta = {
  slug: '/services/setup-and-cleanup/', nav: 'Setup and cleanup', group: 'service',
  card: 'A clean start in QuickBooks Online, or a tidy-up of what is there.',
  title: 'QuickBooks Online setup and cleanup{{in}}',
  description: 'QuickBooks Online setup, transfer from old software or spreadsheets and cleanup of earlier months for businesses{{inCountry}}.',
};

const WAYS = [
  ['New company', 'We set everything up for you: accounts, categories, bank connections and user access. We can start right away.'],
  ['Moving from other software', 'We transfer your books from QuickBooks Desktop, other accounting software or spreadsheets, and check them before you switch.'],
  ['Books that fell behind', 'We work through the open months, record what is missing and correct wrong categories.'],
];
const NEEDED = [
  ['Bank and card statements', 'For the months we set up or clean up.'],
  ['Your old books', 'An export or access to your current software, or your spreadsheets.'],
  ['Open invoices', 'What customers still owe you and what you still have to pay.'],
  ['Company details', 'Legal form, start of your financial year and tax registrations.'],
];
const TRANSFER = sheet('Transfer to QuickBooks', 'Brightline Studio, opening month', ['Your old list', 'Account in QuickBooks', 'Amount'], ({ m, t }) => [
  ['Card payouts', 'Sales, with fees split out', m(18460)],
  ['Online ads', 'Advertising', -m(2150)],
  ['New laptop', 'Office equipment', -m(1890)],
  ['Tax on sales', t.taxAccount, m(1540)],
  ['Transfer to owner', t.owner, -m(3000)],
]);

export default function SetupAndCleanup() {
  return (
    <>
      <Hero h1="A clean start in QuickBooks Online." photo="setup" lead="We set up your books, transfer them from your old software or spreadsheets, and catch up on months that fell behind." />
      <Reasons h2="Three ways to start." lead="We tell you exactly what we need from you and help with the technical side." items={WAYS} />
      <Figure tone="section-paper" h2="From your list" faded="to the right account." lead="We go through your old records and give every entry its place in QuickBooks, so your reports are right from the first month." sheet={TRANSFER} />
      <Reasons h2="What we need from you." lead="A short list. If something is missing, we help you find it." items={NEEDED} />
      <Related tone="section-paper" links={['/services/bookkeeping/', '/services/annual-evaluations/', '/industries/']} />
      <Cta />
    </>
  );
}
