import { Cta, Figure, Hero, Reasons, Related, Rules } from '../blocks.jsx';
import { T, sheet } from '../texts.js';

export const meta = {
  slug: '/services/bookkeeping/', nav: 'Bookkeeping', group: 'service',
  card: 'Your transactions recorded, reconciled and checked every month.',
  title: 'Monthly bookkeeping services{{in}}',
  description: 'Monthly bookkeeping in QuickBooks Online for businesses{{inCountry}}: transactions categorised, accounts reconciled, every month checked before it closes.',
};

const WORK = [
  ['Transactions', 'Every payment in and out recorded in QuickBooks Online and put in the right category.'],
  ['Bank and card accounts', 'Each account compared with its statement every month, so nothing is missing and nothing is counted twice.'],
  ['Receipts and invoices', 'Documents matched to the transactions they belong to. If one is missing, we ask you for it.'],
  ['{{taxTitle}}', '{{taxText}}'],
  ['Checks before each close', 'Unusual amounts, open items and duplicate entries reviewed before the month is closed.'],
  ['Monthly reports', 'Profit and loss and balance sheet for the closed month, in {{currencyName}}.'],
];

// Statement − payments not yet cleared + deposits not yet cleared = books
const RECONCILIATION = sheet('Bank reconciliation', 'Brightline Studio, November 2026', ['', 'Amount'], ({ m }) => {
  const [bank, out, inn] = [m(48210), m(1940), m(620)];
  return [
    ['Balance on the bank statement', bank],
    ['Payments not yet cleared', -out],
    ['Deposits not yet cleared', inn],
    T('Balance in QuickBooks', bank - out + inn),
    T('Difference', 0),
  ];
});

export default function Bookkeeping() {
  return (
    <>
      <Hero h1="Monthly bookkeeping in QuickBooks Online." photo="bookkeeping" lead="We record and categorise your transactions every month, reconcile your accounts and check the numbers before we close the month." />
      <Reasons h2="What we take care of." lead="The regular work that keeps your books complete and up to date." items={WORK} />
      <Figure tone="section-paper" h2="Every account" faded="matched to the bank." lead="We compare your books with the bank statement line by line. A month is closed only when the difference is zero." sheet={RECONCILIATION} />
      <Rules topic="records" />
      <Related links={['/services/annual-evaluations/', '/services/setup-and-cleanup/', '/industries/']} />
      <Cta />
    </>
  );
}
