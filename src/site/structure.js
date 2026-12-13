// The structure of the website: what the menu and the footer list, and in which order.
// Every address here must exist as a page (in src/site/pages or src/site/content); the build checks that.
// Labels and one-line descriptions come from the pages themselves (nav and card).

export const MENU = [
  {
    label: 'Services', href: '/services/', match: ['/services/', '/small-business-accounting/', '/outsourced-accounting/', '/online-accounting/', '/switching-accountants/', '/german-speaking-accountants/'],
    intro: { text: 'Day-to-day accounting in QuickBooks Online, from clean categories to the annual numbers.', link: 'All services' },
    cols: [
      { title: 'Every month', links: ['/services/bookkeeping/', '/services/bank-reconciliation/', '/services/month-end-close/', '/services/monthly-reports/', '/services/accounts-receivable-and-payable/', '/services/sales-tax-and-vat-records/'] },
      { title: 'Year-end and more', links: ['/services/annual-evaluations/', '/services/year-end-close/', '/services/multi-entity-accounting/', '/services/catch-up-bookkeeping/'] },
      { title: 'QuickBooks Online', links: ['/services/quickbooks-online-accounting/', '/services/quickbooks-online-setup/', '/services/quickbooks-migration/', '/services/quickbooks-cleanup/', '/services/setup-and-cleanup/'] },
      { title: 'Ways to work with us', links: ['/small-business-accounting/', '/outsourced-accounting/', '/online-accounting/', '/switching-accountants/', '/german-speaking-accountants/'] },
    ],
  },
  {
    label: 'Industries', href: '/industries/', match: ['/industries/'],
    intro: { text: 'We set up QuickBooks around how your business actually earns and spends.', link: 'All industries' },
    cols: [
      { title: 'Selling and building', links: ['/industries/online-shops/', '/industries/software-and-saas/', '/industries/startups/', '/industries/creators-and-media/'] },
      { title: 'Service businesses', links: ['/industries/agencies-and-consultancies/', '/industries/professional-services/', '/industries/private-practices-and-clinics/', '/industries/nonprofits-and-associations/'] },
      { title: 'Places and projects', links: ['/industries/real-estate/', '/industries/restaurants-and-hospitality/', '/industries/construction-and-trades/', '/industries/logistics-and-transport/'] },
    ],
  },
  { label: 'Pricing', href: '/pricing/', match: ['/pricing/'] },
  {
    label: 'Resources', href: '/guides/', match: ['/guides/', '/glossary/', '/faq/', '/sitemap/'],
    intro: { text: 'Plain explanations of the reports and routines behind clean books.', link: 'All guides' },
    cols: [
      { title: 'Understand your numbers', links: ['/guides/how-to-read-a-profit-and-loss-statement/', '/guides/how-to-read-a-balance-sheet/', '/guides/cash-flow-vs-profit/', '/guides/cash-vs-accrual-accounting/'] },
      { title: 'Keep the books clean', links: ['/guides/what-is-bank-reconciliation/', '/guides/month-end-close-checklist/', '/guides/chart-of-accounts-explained/', '/guides/how-to-clean-up-quickbooks-online/'] },
      { title: 'Look it up', links: ['/guides/', '/glossary/', '/faq/'] },
    ],
  },
  {
    label: 'Company', href: '/about/', match: ['/about/', '/how-it-works/', '/client-portal/', '/contact/'],
    intro: { text: 'An accounting firm with a permanent team and a named account manager for every client.', link: 'About the firm' },
    cols: [
      { title: 'The firm', links: ['/about/', '/how-it-works/', '/client-portal/', '/contact/'], describe: true },
    ],
  },
];

// The large footer: two rows of link lists. "wide" lists run in two columns.
export const FOOTER = [
  { title: 'Every month', links: MENU[0].cols[0].links },
  { title: 'Year-end and QuickBooks', links: [...MENU[0].cols[1].links, ...MENU[0].cols[2].links.slice(0, 4)] },
  { title: 'Ways to work with us', links: [...MENU[0].cols[3].links, '/services/setup-and-cleanup/', '/services/'] },
  { title: 'Industries', wide: true, group: 'industry', all: '/industries/' },
  { title: 'Guides', wide: true, group: 'guide', all: '/guides/' },
  { title: 'Company', links: ['/about/', '/how-it-works/', '/client-portal/', '/pricing/', '/faq/', '/glossary/', '/contact/'] },
];

export const EMAILS = [
  ['Inquiries', 'inquire@lohregroup.com', 'New clients, quotes and general questions.'],
  ['Accounting', 'accounting@lohregroup.com', 'Bookkeeping, reports and questions about your books.'],
  ['Support', 'support@lohregroup.com', 'Access to QuickBooks and technical help.'],
];

// Shown as the date of the guides and in the data for search engines. Change it when the texts change.
export const UPDATED = '2026-12-13';
