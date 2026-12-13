import { Cta, Figure, Hero, Reasons, Related } from '../blocks.jsx';
import { T, sheet } from '../texts.js';

export const meta = {
  slug: '/services/annual-evaluations/', nav: 'Annual evaluations', group: 'service',
  card: 'Your year in numbers, with a short written summary.',
  title: 'Year-end reports and evaluation{{in}}',
  description: 'Year-end profit and loss, balance sheet and a short written summary for businesses{{inCountry}}, prepared from your books in QuickBooks Online.',
};

const RECEIVE = [
  ['Profit and loss', 'Income, costs and result for the full year, compared with the year before.'],
  ['Balance sheet', 'What your business owns and owes on the last day of the year.'],
  ['Written summary', 'The most important changes in plain words, on one or two pages.'],
  ['Review call', 'We go through the numbers with you on Zoom and answer your questions.'],
  ['Figures for your {{adviser}}', '{{adviserText}}'],
];

const PROFIT_AND_LOSS = sheet('Profit and loss', 'Brightline Studio, full year 2025', ['', '2025', '2024', 'Change'], ({ m, t }) => {
  const year = (...amounts) => { const [income, cost, overheads] = amounts.map(m); return { income, cost, gross: income - cost, overheads, net: income - cost - overheads }; };
  const now = year(486200, 171400, 198300);
  const before = year(421700, 158900, 187600);
  const change = (a, b) => `${a >= b ? '+' : '−'}${Math.abs(((a - b) / b) * 100).toFixed(1)}%`;
  const line = (key, sign = 1) => [t[key], sign * now[key], sign * before[key], change(now[key], before[key])];
  return [line('income'), line('cost', -1), T(...line('gross')), line('overheads', -1), T(...line('net'))];
});

export default function AnnualEvaluations() {
  return (
    <>
      <Hero h1="Your year in numbers, explained." photo="annual" lead="You get a profit and loss and a balance sheet for the full year, with a short written summary of what changed and why." />
      <Figure tone="section-paper" h2="This year" faded="next to last year." lead="We put both years side by side, so you see at a glance where your business grew and where costs went up." sheet={PROFIT_AND_LOSS} />
      <Reasons h2="What you receive." lead="Everything is prepared from your books in QuickBooks Online and checked before you get it." items={RECEIVE} />
      <Related tone="section-paper" links={['/services/bookkeeping/', '/services/setup-and-cleanup/', '/industries/']} />
      <Cta />
    </>
  );
}
