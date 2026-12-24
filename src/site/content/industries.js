// One page per industry. All of them follow the same order: what the books of that industry need,
// an example document, the reports the owner gets, how QuickBooks is set up, questions.
// nav and card also feed the industry lists on the home page and on /industries/.

import { R, T, sheet } from '../texts.js';

const perLine = (label, rows, m) => {
  const scaled = rows.map(([name, a, b]) => [name, m(a), m(b)]);
  const total = (i) => scaled.reduce((x, r) => x + r[i], 0);
  return [...scaled.map(([name, a, b]) => [name, a, -b, a - b]), T(label, total(1), -total(2), total(1) - total(2))];
};

const industry = (id, d) => ({
  slug: `/industries/${id}/`, group: 'industry', nav: d.nav, card: d.card, title: d.title, description: d.description,
  blocks: [
    { type: 'hero', h1: d.h1, faded: d.faded, lead: d.lead, sheet: d.sheet },
    { type: 'reasons', h2: d.needs[0], lead: d.needs[1], items: d.needs[2] },
    { type: 'photo', photo: d.photo, h2: 'Reports that answer', faded: 'your questions.', lead: d.reports[0], ticks: d.reports[1], button: ['See monthly reports', '/services/monthly-reports/'] },
    { type: 'prose', h2: d.setup[0], cols: d.setup[1] },
    { type: 'rules', topic: id },
    { type: 'faq', h2: d.faqTitle, items: d.faq },
    { type: 'related', h2: 'Services that fit.', links: d.related },
    { type: 'cta' },
  ],
});

export default [
  industry('online-shops', {
    nav: 'Online shops',
    card: 'Payouts from marketplaces and payment providers matched to every order, with fees and refunds in the right place.',
    title: 'Ecommerce accounting services{{in}}',
    description: 'Accounting for online shops{{inCountry}}: marketplace and payment provider payouts matched to orders in QuickBooks Online, with fees and refunds separated.',
    h1: 'Accounting for online shops,', faded: 'matched to every payout.',
    lead: 'A payout from a marketplace or payment provider is not your sales figure. We split every payout into sales, fees and refunds, so your books show what you really sold and what it cost.',
    sheet: sheet('Payout reconciliation', 'Example online shop, one week', ['', 'Amount'], ({ m }) => {
      const [sales, refunds, fees] = [m(18460), m(1240), m(720)];
      return [['Sales to customers', sales], ['Refunds', -refunds], ['Payment and marketplace fees', -fees], T('Payout received in the bank', sales - refunds - fees)];
    }),
    needs: ['What an online shop needs from its books.', 'Many small transactions, several channels and money that arrives days later.', [
      ['Payouts split up', 'Sales, fees and refunds recorded separately instead of one net amount.'],
      ['Every channel visible', 'Your own shop and each marketplace as its own line, so you see which one earns.'],
      [R('{{taxCap}} on sales', { us: 'Sales tax' }), 'Tax collected through each channel recorded apart from your income.'],
      ['Goods you buy', 'Supplier bills and shipping costs recorded so that your margin is real.'],
      ['Several currencies', 'Sales in other currencies recorded at the right rate, with differences shown separately.'],
      ['Ads and tools', 'Advertising and software subscriptions categorised, so you see what it costs to win a sale.'],
    ]],
    photo: 'reports',
    reports: ['Every month you see what was sold, what the channels kept and what was left.', ['Sales and fees per channel', 'Refunds month by month', 'Margin after goods, shipping and fees']],
    setup: ['How we set up QuickBooks for an online shop.', [
      { h3: 'Connected to your shop', p: 'Most shop systems and payment providers connect to QuickBooks Online directly or through a connector app. We set up the connection so that orders arrive as one summary per payout, not as thousands of single entries that slow the file down.' },
      { h3: 'Reconciled to the bank', p: 'Each payout in the books is matched to the amount that arrived in the bank. If they differ, a fee, a refund or a reserve is missing, and we find it. This is [bank reconciliation](/services/bank-reconciliation/) for shops.' },
    ]],
    faqTitle: 'Questions from online shops.',
    faq: [
      ['Which shop systems and marketplaces do you work with?', 'We work with the data in QuickBooks Online. Common shop systems, marketplaces and payment providers connect to it directly or through an app; otherwise we use their payout reports.'],
      ['Do you record every single order?', 'Usually not. For most shops, one entry per payout with sales, fees and refunds split up gives the same result and keeps the file fast. The detail stays in your shop system.'],
      ['Can you handle sales in several countries?', 'Yes, we record them per channel and currency. Where and how they are taxed is decided by your {{adviser}}; we set up QuickBooks accordingly.'],
      ['Do you keep track of what I have on the shelf?', 'We record what you buy and what it cost. Counting and valuing your {{terms.stock}} stays with you; we enter the result when you give it to us.'],
    ],
    related: ['/services/bank-reconciliation/', '/services/sales-tax-and-vat-records/', '/services/multi-entity-accounting/'],
  }),

  industry('software-and-saas', {
    nav: 'Software and SaaS',
    card: 'Subscription revenue, deferred income and invoices in several currencies, reported in a way investors understand.',
    title: 'SaaS accounting and bookkeeping{{in}}',
    description: 'Accounting for software and SaaS companies{{inCountry}}: subscription revenue, deferred income and multi-currency invoices kept cleanly in QuickBooks Online.',
    h1: 'Accounting for software and SaaS companies,', faded: 'with revenue in the right month.',
    lead: 'An annual plan paid today is not revenue of today. We record subscriptions so that each month shows what was earned in it, and the rest waits on the balance sheet.',
    sheet: sheet('Subscription revenue', 'Example SaaS company, November 2026', ['', 'Invoiced', 'Earned', 'Deferred'], ({ m }) => {
      const [annual, earned, monthly] = [m(24000), m(2000), m(8400)];
      return [['Annual plans', annual, earned, annual - earned], ['Monthly plans', monthly, monthly, 0], T('Total', annual + monthly, earned + monthly, annual - earned)];
    }),
    needs: ['What a software company needs from its books.', 'Recurring revenue, costs that grow with every user and investors who read every line.', [
      ['Deferred revenue', 'Prepaid subscriptions spread over the months they cover.'],
      ['Revenue by plan', 'Monthly and annual plans, services and one-off fees as separate lines.'],
      ['Hosting and tools', 'Cloud, software and contractor costs split between running the product and building it.'],
      ['Several currencies', 'Customers paying in dollars, euros or pounds recorded at the right rate.'],
      ['Payment providers', 'Card and subscription payouts split into revenue, fees and refunds.'],
      ['Board-ready numbers', 'The same reports every month, in a layout investors know.'],
    ]],
    photo: 'annual',
    reports: ['Numbers you can put in front of a board or an investor without rework.', ['Revenue by plan, month by month', 'Margin after hosting and payment fees', 'Cash in the bank and monthly spend']],
    setup: ['How we set up QuickBooks for SaaS.', [
      { h3: 'Revenue in the month it is earned', p: 'For each annual or multi-month invoice, the part that belongs to later months is held as deferred revenue and released month by month. The method is agreed once with you and your {{adviser}} and then applied the same way every month.' },
      { h3: 'Metrics need clean books', p: 'Recurring revenue, churn and runway are only as reliable as the books behind them. We do not build your metrics dashboard, but we make sure the revenue and cost figures it draws on are right.' },
    ]],
    faqTitle: 'Questions from software companies.',
    faq: [
      ['What is deferred revenue?', 'Money you have invoiced or received for a service you have not delivered yet. It sits on the balance sheet and moves to revenue as the months pass. More terms are in our [glossary](/glossary/).'],
      ['Do you prepare numbers for investors?', 'We prepare monthly reports from your books in a consistent layout. Forecasts and valuation models are not part of our work.'],
      ['Can you work with our billing system?', 'In most cases, yes. Billing and payment systems either connect to QuickBooks Online or provide exports we work from.'],
      ['We have a parent company and a subsidiary abroad. Can you keep both?', 'Yes, if they are registered in the United States, the United Arab Emirates or the United Kingdom. See [multi-entity accounting](/services/multi-entity-accounting/).'],
    ],
    related: ['/industries/startups/', '/services/monthly-reports/', '/services/multi-entity-accounting/'],
  }),

  industry('agencies-and-consultancies', {
    nav: 'Agencies and consultancies',
    card: 'Project and retainer billing, time tracking and profit per client, so you know which work actually pays.',
    title: 'Accounting for agencies{{in}}',
    description: 'Accounting for agencies and consultancies{{inCountry}}: project and retainer billing, contractor costs and profit per client tracked in QuickBooks Online.',
    h1: 'Accounting for agencies and consultancies,', faded: 'with profit per client.',
    lead: 'Revenue alone does not tell you which clients are worth it. We set up your books so that each client and project shows what it brought in and what it cost.',
    sheet: sheet('Profit per client', 'Example agency, November 2026', ['Client', 'Billed', 'Costs', 'Margin'], ({ m }) => perLine('Total', [['Client A', 14200, 9100], ['Client B', 8600, 7900], ['Client C', 6300, 3400]], m)),
    needs: ['What an agency needs from its books.', 'Income by project, costs by person and invoices that are not paid yet.', [
      ['Retainers and projects', 'Recurring retainers and one-off projects as separate income lines.'],
      ['Costs per client', 'Freelancers, media spend and software assigned to the client they were for.'],
      ['Pass-through costs', 'Ad budgets and other costs you pay for clients kept apart from your own revenue.'],
      ['Open invoices', 'Who has paid, who is late and how much is outstanding.'],
      ['Work not yet invoiced', 'Work done but not billed made visible at month-end, if you track time.'],
      ['Contractor payments', 'Payments to freelancers recorded per person, ready for year-end.'],
    ]],
    photo: 'charts',
    reports: ['A monthly view of which work pays.', ['Profit per client or project', 'Open invoices by age', 'Revenue by type: retainer, project, pass-through']],
    setup: ['How we set up QuickBooks for an agency.', [
      { h3: 'Projects in QuickBooks', p: 'QuickBooks Online can assign income and costs to projects, depending on your plan. We set this up so that every invoice and every freelancer bill lands on the right client without extra work for you.' },
      { h3: 'Media budgets are not revenue', p: 'If you buy advertising for clients and recharge it, the gross amount inflates your revenue and hides your real fee. We record pass-through costs so that your income shows what the agency actually earned.' },
    ]],
    faqTitle: 'Questions from agencies.',
    faq: [
      ['Can you work with our time tracking tool?', 'We work with what arrives in QuickBooks Online. Many time tracking and project tools connect to it; otherwise we use their reports at month-end.'],
      ['Do you invoice our clients for us?', 'No. You send your invoices. We make sure they are recorded correctly and matched to the payments. See [receivables and payables](/services/accounts-receivable-and-payable/).'],
      ['How do you handle retainers paid in advance?', 'Money received for months that have not started is held on the balance sheet and moved to income month by month.'],
    ],
    related: ['/services/accounts-receivable-and-payable/', '/services/monthly-reports/', '/industries/professional-services/'],
  }),

  industry('real-estate', {
    nav: 'Real estate',
    card: 'Property-level income and costs, rent receipts and deposits, with a clear statement for each building.',
    title: R('Real estate accounting{{in}}', { uk: 'Property accounting{{in}}' }),
    description: 'Accounting for real estate and rental property{{inCountry}}: rent, deposits and costs tracked per property in QuickBooks Online, with a statement per building.',
    h1: R('Real estate accounting,', { uk: 'Property accounting,' }), faded: 'building by building.',
    lead: 'A portfolio is only clear when every property stands on its own. We track rent, deposits and costs per building or unit, so you see which ones carry the others.',
    sheet: sheet('Result per property', 'Example portfolio, November 2026', ['Property', 'Rent received', 'Costs', 'Result'], ({ m }) => perLine('Total', [['Building A', 12400, 4100], ['Building B', 8900, 5600], ['Unit C', 2300, 700]], m)),
    needs: ['What property owners need from their books.', 'Many small payments, long-running costs and money that is not yours.', [
      ['Income per property', 'Rent and other charges assigned to the building or unit.'],
      ['Costs per property', 'Repairs, insurance, management fees and utilities on the property they belong to.'],
      ['Deposits', 'Tenant deposits held as a liability, not counted as income.'],
      ['Loans', 'Repayments split into the part that reduces the loan and the interest.'],
      ['Rent that is late', 'A list of tenants who owe, by month.'],
      ['Owner statements', 'A statement per property or per owner, if you manage for others.'],
    ]],
    photo: 'desk',
    reports: ['One page per property, and one for the whole portfolio.', ['Income and costs per property', 'Open rent by tenant', 'Loan balances and interest paid']],
    setup: ['How we set up QuickBooks for real estate.', [
      { h3: 'One property, one tag', p: 'Depending on your QuickBooks Online plan, each property becomes a class or a location. Every transaction carries that tag, so a statement per building is one report instead of a spreadsheet.' },
      { h3: 'Repairs and improvements', p: 'A repair and a new roof are not the same thing in the books. How each is treated for tax is decided by your {{adviser}}. We keep them in separate accounts, so that the decision is easy to apply.' },
    ]],
    faqTitle: 'Questions from property owners.',
    faq: [
      ['Can you keep books for several properties in one file?', 'Yes, if they belong to the same company. Each property is tracked separately inside the file. Separate companies need separate files.'],
      ['Do you work with property management software?', 'We work with what arrives in QuickBooks Online and with the reports your management software provides.'],
      ['Do you collect rent or pay suppliers?', 'No. Payments stay with you or your property manager. We record them and show you what is open.'],
    ],
    related: ['/services/bank-reconciliation/', '/services/accounts-receivable-and-payable/', '/services/multi-entity-accounting/'],
  }),

  industry('restaurants-and-hospitality', {
    nav: 'Restaurants and hospitality',
    card: 'Daily sales against card and cash settlements, supplier bills and the figures your payroll team needs each month.',
    title: 'Restaurant accounting services{{in}}',
    description: 'Accounting for restaurants, cafés and hospitality{{inCountry}}: daily sales matched to card and cash settlements, supplier bills recorded in QuickBooks Online.',
    h1: 'Restaurant accounting,', faded: R('from the till to the bank.', { us: 'from the register to the bank.' }),
    lead: R('Every day your point of sale reports a sales figure, and the bank receives something different. We match the two, day by day, so nothing goes missing between the till and the account.', {
      us: 'Every day your point of sale reports a sales figure, and the bank receives something different. We match the two, day by day, so nothing goes missing between the register and the account.',
    }),
    sheet: sheet('Daily sales check', 'Example restaurant, one Saturday', ['', 'Amount'], ({ m }) => {
      const [sales, cards, cash] = [m(4860), m(3940), m(900)];
      return [['Sales per point of sale', sales], ['Card settlements', -cards], ['Cash banked', -cash], T('Difference to check', sales - cards - cash)];
    }),
    needs: ['What a restaurant needs from its books.', 'High volume, thin margins and cash in the building.', [
      ['Daily sales', 'Point of sale totals recorded per day, split into food, drinks and other.'],
      ['Card settlements', 'What the card provider paid out, matched to the day it belongs to, with fees.'],
      ['Cash', 'Cash sales, cash paid out and what went to the bank.'],
      ['Tips', 'Tips kept apart from sales, so they do not inflate your income.'],
      ['Supplier bills', 'Food, drinks and supplies recorded when delivered, with what is still unpaid.'],
      ['Figures for payroll', 'The monthly numbers your payroll provider needs from the books.'],
    ]],
    photo: 'calculator',
    reports: ['Margins you can act on while the month is still running.', ['Sales by category and by day of the week', 'Cost of food and drinks against sales', 'Supplier bills that are due']],
    setup: ['How we set up QuickBooks for hospitality.', [
      { h3: 'From the point of sale', p: 'Most point of sale systems export a daily summary or connect to QuickBooks Online. We record one entry per day with sales, tax, tips and payment types, instead of every single bill.' },
      { h3: 'Several locations', p: 'Each location is tracked separately, so you see which one earns. Shared costs such as a central kitchen or management are shown on their own line rather than hidden in one site.' },
    ]],
    faqTitle: 'Questions from restaurants.',
    faq: [
      ['Do you run payroll for restaurants?', 'No. We give your payroll provider the figures they need each month and record the payroll in the books.'],
      ['Which point of sale systems do you work with?', 'We work with the daily summaries your system provides, by connection or by export.'],
      ['Can you track food cost?', 'We record what you buy by category and compare it with sales. Counting what is on the shelf stays with you; we enter the result when you provide it.'],
    ],
    related: ['/services/bank-reconciliation/', '/services/accounts-receivable-and-payable/', '/services/month-end-close/'],
  }),

  industry('construction-and-trades', {
    nav: 'Construction and trades',
    card: 'Job costing, subcontractor bills and retentions, so each project shows its real margin while it is still running.',
    title: 'Construction and trades accounting{{in}}',
    description: 'Accounting for construction companies and trades{{inCountry}}: job costing, subcontractor bills and amounts held back tracked per project in QuickBooks Online.',
    h1: 'Construction accounting,', faded: 'job by job.',
    lead: 'A job that looks profitable on the quote can lose money on site. We assign every invoice, bill and cost to its job, so you see the margin while the work is still running.',
    sheet: sheet('Job costing', 'Example builder, jobs in progress', ['Job', 'Invoiced', 'Costs so far', 'Margin so far'], ({ m }) => perLine('All jobs', [['Kitchen extension', 42000, 31500], ['Roof repair', 9800, 8900], ['Office renovation', 67500, 49200]], m)),
    needs: ['What a construction business needs from its books.', 'Long projects, many suppliers and money held back until the end.', [
      ['Costs per job', 'Materials, subcontractors and equipment assigned to the job they were for.'],
      ['Stage invoices', 'Progress invoices recorded against the contract value, so you see what is left to bill.'],
      [R('Retentions', { us: 'Retainage' }), 'Amounts held back by the client tracked until they are released.'],
      ['Subcontractor bills', 'Bills recorded per subcontractor, with what is paid and what is open.'],
      ['Deposits', 'Money received before work starts held on the balance sheet until it is earned.'],
      ['Vehicles and tools', 'Fuel, repairs and equipment purchases in their own categories.'],
    ]],
    photo: 'setup',
    reports: ['Each job on one line, every month.', ['Margin per job, running and finished', 'Open invoices and amounts held back', 'Bills due to suppliers and subcontractors']],
    setup: ['How we set up QuickBooks for construction.', [
      { h3: 'Projects in QuickBooks', p: 'Depending on your plan, QuickBooks Online tracks income and costs per project. We set up your jobs, show your team how to mark a bill with the job and check every month that nothing is left unassigned.' },
      { h3: 'Costs that belong to no job', p: 'Insurance, the yard and the office belong to no single job. We keep them in their own accounts, so job margins are not blurred and you still see what the business costs to run.' },
    ]],
    faqTitle: 'Questions from builders and trades.',
    faq: [
      ['Can you track costs per job?', 'Yes. Every bill, expense and invoice is assigned to a job, so each one shows its own margin.'],
      ['How do you handle money held back by clients?', 'It is recorded as its own receivable and stays visible until the client releases it.'],
      ['Do you handle tax reporting for subcontractors?', 'We record payments per subcontractor and give the totals to your {{adviser}}. Filing stays with them.'],
    ],
    related: ['/services/accounts-receivable-and-payable/', '/services/monthly-reports/', '/services/bookkeeping/'],
  }),

  industry('private-practices-and-clinics', {
    nav: 'Private practices and clinics',
    card: 'Patient payments and supplier bills kept apart, with monthly reports the owner can read without a finance background.',
    title: 'Accounting for clinics and practices{{in}}',
    description: 'Accounting for private practices and clinics{{inCountry}}: patient and insurer payments and supplier bills kept apart, with reports an owner can read.',
    h1: 'Accounting for clinics and private practices,', faded: 'in plain words.',
    lead: 'You trained in medicine, not in finance. We keep the books of your practice and give you monthly reports you can read without a finance background.',
    sheet: sheet('Monthly result', 'Example practice, November 2026', ['', 'Amount'], ({ m }) => {
      const [patients, insurers, staff, supplies, rent] = [m(38400), m(21700), m(27800), m(6900), m(5200)];
      const income = patients + insurers;
      return [['Patient payments', patients], ['Insurer payments', insurers], T('Income', income), ['Staff', -staff], ['Medical supplies', -supplies], ['Rent and equipment', -rent], T('Result', income - staff - supplies - rent)];
    }),
    needs: ['What a practice needs from its books.', 'Income from several sources and costs that are mostly fixed.', [
      ['Income by source', 'Patient payments and insurer payments recorded separately.'],
      ['Payments by method', 'Card, transfer and cash matched to what arrived in the bank.'],
      ['Supplies', 'Medical supplies and lab costs in their own categories.'],
      ['Staff and rent', 'The large fixed costs shown clearly, month by month.'],
      ['Equipment', 'Purchases of equipment recorded apart from running costs.'],
      ['Several practitioners', 'Income per practitioner or room, if you want to see it.'],
    ]],
    photo: 'call',
    reports: ['One page a month that shows whether the practice is healthy.', ['Income by source', 'Costs by category, compared with last month', 'What is left for the owners']],
    setup: ['How we set up QuickBooks for a practice.', [
      { h3: 'Working with your practice software', p: 'Patient records and billing stay in your practice software. We take the daily or monthly totals from it and match them to the bank, so patient data never needs to enter the books.' },
      { h3: 'Private and practice apart', p: 'In an owner-run practice, private and business payments mix easily. We keep them apart from the first month and show what the owners took out on its own line.' },
    ]],
    faqTitle: 'Questions from practices.',
    faq: [
      ['Do you see patient data?', 'No. We work with totals from your practice software and with bank data. Patient records stay in your system.'],
      ['Can you explain the reports to me?', 'Yes. Your account manager goes through them with you on Zoom whenever you want.'],
      ['Do you work with group practices?', 'Yes. Income and costs can be shown per practitioner or location.'],
    ],
    related: ['/services/monthly-reports/', '/services/bookkeeping/', '/small-business-accounting/'],
  }),

  industry('professional-services', {
    nav: 'Professional services',
    card: 'Retainers, billable hours and client invoices kept in sync, so nothing is billed twice and nothing is missed.',
    title: 'Accounting for professional services{{in}}',
    description: 'Accounting for architects, engineers, consultants and other professional firms{{inCountry}}: retainers, billable hours and client invoices kept in sync.',
    h1: 'Accounting for professional services,', faded: 'with every hour accounted for.',
    lead: 'Retainers, billable hours and client invoices only help if they agree with each other. We keep them in sync, so nothing is billed twice and nothing is missed.',
    sheet: sheet('Retainers', 'Example firm, November 2026', ['Client', 'Received', 'Billed', 'Still held'], ({ m }) => perLine('Total', [['Client A', 10000, 6400], ['Client B', 5000, 5000], ['Client C', 7500, 2100]], m)),
    needs: ['What a professional firm needs from its books.', 'Time turns into invoices, and money often arrives before the work.', [
      ['Retainers', 'Money received in advance held on the balance sheet and released as work is billed.'],
      ['Billable hours', 'Time from your tracking tool compared with what was invoiced.'],
      ['Expenses to recharge', 'Costs you pay for a client recorded so they can be billed on.'],
      ['Open invoices', 'A list of who owes what, sorted by age.'],
      ['Partners', 'What each owner took out, shown separately from costs.'],
      ['Fixed costs', 'Rent, software, insurance and staff, month by month.'],
    ]],
    photo: 'bookkeeping',
    reports: ['The numbers that tell you whether time became money.', ['Revenue per client', 'Open invoices by age', 'Retainer balances']],
    setup: ['How we set up QuickBooks for professional services.', [
      { h3: 'Advance payments', p: 'A retainer is not income on the day it arrives. We hold it as a liability and move it to income when you bill against it, so your profit and loss shows work done, not cash received.' },
      { h3: 'Client money', p: 'If your profession has special rules for holding client money, those rules come first. Tell us at the start; we set up the books as your regulator and your {{adviser}} require.' },
    ]],
    faqTitle: 'Questions from professional firms.',
    faq: [
      ['Can you match time tracking with invoices?', 'Yes, where your time tracking tool provides totals per client. We compare them with the invoices at month-end and tell you about differences.'],
      ['How do you treat retainers?', 'As money you owe the client until the work is billed. Then it moves to income.'],
      ['Do you bill clients for us?', 'No. You send the invoices. We record them and match the payments.'],
    ],
    related: ['/services/accounts-receivable-and-payable/', '/industries/agencies-and-consultancies/', '/services/monthly-reports/'],
  }),

  industry('nonprofits-and-associations', {
    nav: 'Nonprofits and associations',
    card: 'Restricted funds, grants and donations tracked separately, with reports that boards and donors can follow.',
    title: 'Nonprofit accounting and bookkeeping{{in}}',
    description: 'Bookkeeping for nonprofits and associations{{inCountry}}: restricted funds, grants and donations tracked separately, with reports boards can follow.',
    h1: 'Accounting for nonprofits and associations,', faded: 'fund by fund.',
    lead: 'Donors and boards want to know where the money went. We track every grant and restricted fund separately, so the answer is one report away.',
    sheet: sheet('Funds', 'Example association, year to date', ['Fund', 'Received', 'Spent', 'Remaining'], ({ m }) => perLine('Total', [['General fund', 86000, 71200], ['Education grant', 40000, 22500], ['Building fund', 25000, 4300]], m)),
    needs: ['What a nonprofit needs from its books.', 'Money with conditions attached, and many people who want to see it accounted for.', [
      ['Restricted funds', 'Money given for a purpose tracked apart from general funds.'],
      ['Grants', 'Each grant with what was received, what was spent and what is left.'],
      ['Donations', 'Donations recorded by source: individuals, companies, events.'],
      ['Membership fees', 'Fees recorded for the period they cover.'],
      ['Costs by programme', 'Costs assigned to the programme or project they belong to.'],
      ['Board reports', 'The same clear report for every board meeting.'],
    ]],
    photo: 'charts',
    reports: ['Reports a volunteer treasurer can present with confidence.', ['Income and spending per fund', 'Budget against actual, if you have a budget', 'The balance of each grant']],
    setup: ['How we set up QuickBooks for a nonprofit.', [
      { h3: 'Funds as classes', p: 'Depending on your plan, each fund or grant becomes a class in QuickBooks Online. Every transaction is marked with its fund, so a report per grant needs no spreadsheet.' },
      { h3: 'Formal reporting', p: 'Annual statements that follow the rules for your legal form are prepared or reviewed by your {{adviser}} or auditor. We keep the books they work from and hand over the figures per fund.' },
    ]],
    faqTitle: 'Questions from nonprofits.',
    faq: [
      ['Can you report per grant or donor?', 'Yes. Each grant is tracked separately and can be reported on its own at any time.'],
      ['Do you prepare our formal annual report?', 'No. We keep the books and prepare the figures. Formal statements and filings stay with your {{adviser}} or auditor.'],
      ['Our treasurer is a volunteer. Does that work?', 'Yes. We tell them exactly what we need and give them reports they can present to the board.'],
    ],
    related: ['/services/monthly-reports/', '/services/year-end-close/', '/services/bookkeeping/'],
  }),

  industry('startups', {
    nav: 'Startups',
    card: 'Clean books from day one, with monthly numbers ready for your board and your next funding round.',
    title: 'Startup accounting and bookkeeping{{in}}',
    description: 'Accounting for startups{{inCountry}}: clean books in QuickBooks Online from day one, with monthly numbers ready for your board and your next funding round.',
    h1: 'Startup accounting,', faded: 'clean from day one.',
    lead: 'Investors look at the books before they decide. We set up QuickBooks Online when you start and close every month, so your numbers are ready whenever someone asks.',
    sheet: sheet('Runway', 'Example startup, end of November 2026', ['', 'Amount'], ({ m }) => {
      const [cash, spend] = [m(420000), m(30000)];
      return [['Cash in the bank', cash], ['Average monthly spend', spend], T('Months of runway', String(Math.round(cash / spend)))];
    }),
    needs: ['What a startup needs from its books.', 'Little history, fast change and people outside the company who read the numbers.', [
      ['A clean first year', 'Accounts and categories set up properly before the first hundred transactions.'],
      ['Founder money', 'What founders paid in or paid for privately recorded correctly, not lost.'],
      ['Funding', 'Investments and loans recorded as what they are, not as income.'],
      ['Spend by area', 'Product, marketing and administration as separate lines.'],
      ['Cash and runway', 'Cash in the bank and monthly spend, every month.'],
      ['Ready for questions', 'Every figure traceable to a document when an investor asks.'],
    ]],
    photo: 'reports',
    reports: ['Monthly numbers you can send to your board as they are.', ['Profit and loss with last month next to it', 'Cash and monthly spend', 'Balance sheet with funding shown clearly']],
    setup: ['How we work with startups.', [
      { h3: 'Fair terms at the start', p: 'We want to support startups. New businesses can start with us right away on very fair terms. The details are on the [pricing page](/pricing/).' },
      { h3: 'Books that grow with you', p: 'What starts as twenty transactions a month becomes hundreds, a second currency or a second company. The setup we choose on day one already has room for that. See [multi-entity accounting](/services/multi-entity-accounting/).' },
    ]],
    faqTitle: 'Questions from founders.',
    faq: [
      ['When should a startup start bookkeeping?', 'With the first transaction. Catching up later costs more than keeping up, and investors ask for history.'],
      ['We have almost no transactions yet. Is it worth it?', 'Yes. A small, clean file is the cheapest moment to set things up correctly. Our guide covers the first steps: [bookkeeping for a new company](/guides/bookkeeping-for-a-new-company/).'],
      ['Do you prepare numbers for a funding round?', 'We provide closed monthly reports and the documents behind them. Forecasts and valuation are not part of our work.'],
      ['Do you offer special terms for startups?', 'Yes. See the Startup offer on the [pricing page](/pricing/).'],
    ],
    related: ['/services/quickbooks-online-setup/', '/industries/software-and-saas/', '/small-business-accounting/'],
  }),

  industry('logistics-and-transport', {
    nav: 'Logistics and transport',
    card: 'Fleet costs, fuel receipts and freight invoices matched to the jobs they belong to.',
    title: 'Logistics and transport accounting{{in}}',
    description: 'Accounting for logistics and transport companies{{inCountry}}: fleet costs, fuel receipts and freight invoices matched to the jobs they belong to.',
    h1: 'Accounting for logistics and transport,', faded: 'cost by vehicle and job.',
    lead: 'Fuel, tolls, repairs and leases add up differently for every vehicle. We match costs and freight invoices to the vehicle or job they belong to, so you know what a route really earns.',
    sheet: sheet('Result per vehicle', 'Example carrier, November 2026', ['Vehicle', 'Revenue', 'Costs', 'Result'], ({ m }) => perLine('Fleet', [['Truck 1', 28600, 21900], ['Truck 2', 24100, 22800], ['Van 3', 9700, 6200]], m)),
    needs: ['What a transport business needs from its books.', 'Many receipts, costs on the road and customers who pay late.', [
      ['Fuel and tolls', 'Fuel card statements and toll charges split by vehicle.'],
      ['Repairs and maintenance', 'Maintenance recorded on the vehicle it was for.'],
      ['Leases and loans', 'Vehicle finance split into repayment and interest.'],
      ['Freight invoices', 'Invoices matched to jobs and to the payments that arrive.'],
      ['Subcontracted jobs', 'What you pay other carriers recorded against the job you invoiced.'],
      ['Late payers', 'Open invoices by age, so you know whom to call.'],
    ]],
    photo: 'desk',
    reports: ['Each vehicle and each customer on its own line.', ['Revenue and costs per vehicle', 'Open freight invoices by age', 'Fuel cost against revenue, month by month']],
    setup: ['How we set up QuickBooks for transport.', [
      { h3: 'Vehicles as classes', p: 'Depending on your plan, each vehicle becomes a class in QuickBooks Online. Fuel card statements are split across vehicles when they are recorded, not at year-end.' },
      { h3: 'Receipts from the road', p: 'Drivers photograph receipts and you upload them to the [client portal](/client-portal/). We match them to the card or cash payment and ask about anything that is missing.' },
    ]],
    faqTitle: 'Questions from transport companies.',
    faq: [
      ['Can you split fuel card statements by vehicle?', 'Yes, if the statement shows the vehicle or card per line. Most fuel card statements do.'],
      ['Do you handle jobs abroad and several currencies?', 'Yes, we record invoices and costs in other currencies. How they are taxed is decided by your {{adviser}}.'],
      ['Can you work with our dispatch or fleet software?', 'We use the reports it provides and the data in QuickBooks Online.'],
    ],
    related: ['/services/accounts-receivable-and-payable/', '/services/bank-reconciliation/', '/services/monthly-reports/'],
  }),

  industry('creators-and-media', {
    nav: 'Creators and media',
    card: 'Platform payouts, sponsorship deals and income in several currencies, sorted and ready for the year-end.',
    title: 'Accounting for creators and media{{in}}',
    description: 'Accounting for creators and media businesses{{inCountry}}: platform payouts, sponsorship deals and income in several currencies sorted in QuickBooks Online.',
    h1: 'Accounting for creators and media,', faded: 'every income stream sorted.',
    lead: 'Platform payouts, sponsorships, memberships and merchandise arrive from different places in different currencies. We sort them, so you see what each stream earns and the year-end is ready.',
    sheet: sheet('Income by source', 'Example creator business, November 2026', ['Source', 'Paid in', 'In {{currencyCode}}'], ({ m }) => {
      const [ads, deals, members] = [m(6400), m(3200), m(1150)];
      return [['Platform ad revenue', 'USD', ads], ['Sponsorship', 'EUR', deals], ['Memberships', 'GBP', members], T('Total', '', ads + deals + members)];
    }),
    needs: ['What a creator business needs from its books.', 'Irregular income, many platforms and costs that mix with private life.', [
      ['Income by stream', 'Ads, sponsorships, memberships and sales as separate lines.'],
      ['Platform payouts', 'Payouts matched to the platform report, with fees and amounts kept back shown.'],
      ['Several currencies', 'Income in dollars, euros or pounds recorded at the right rate.'],
      ['Deals and invoices', 'Sponsorship invoices tracked until they are paid.'],
      ['Equipment and travel', 'Cameras, software and trips in their own categories, with the receipt attached.'],
      ['Business and private apart', 'A clear line between the business and you. Our guide explains [why it matters](/guides/separating-business-and-personal-finances/).'],
    ]],
    photo: 'annual',
    reports: ['A monthly view of what each stream earns.', ['Income by source and platform', 'Open sponsorship invoices', 'Costs by category']],
    setup: ['How we set up QuickBooks for creators.', [
      { h3: 'Payouts are net amounts', p: 'A platform payout already has fees, and sometimes tax, taken off. We record the full income and what was kept back, so your {{adviser}} has the complete picture.' },
      { h3: 'Irregular months', p: 'A sponsorship can make one month look brilliant and the next one empty. Monthly reports with the year so far next to them show the real trend.' },
    ]],
    faqTitle: 'Questions from creators.',
    faq: [
      ['I earn from several platforms. Can you combine them?', 'Yes. Each platform is its own income line, and all of them add up in one report.'],
      ['Can you handle payments in foreign currencies?', 'Yes. See [multi-entity and multi-currency accounting](/services/multi-entity-accounting/).'],
      ['Do you do my personal taxes?', 'No. We keep the books of your business and hand the figures to your {{adviser}}.'],
    ],
    related: ['/services/multi-entity-accounting/', '/services/bookkeeping/', '/small-business-accounting/'],
  }),
];
