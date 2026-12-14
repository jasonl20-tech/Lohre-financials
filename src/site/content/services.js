// Service pages. The three main services (bookkeeping, annual evaluations, setup and cleanup)
// have their own layout in src/site/pages; the pages here go into one part of the work in detail.
//
// Texts are written in British spelling; the build turns them into American spelling for /us/.
// {{adviser}}, {{tax}}, {{currencyName}} and similar are filled in per country (see regions.js).

import { R, T, sheet } from '../texts.js';

const service = (id, page) => ({ slug: `/services/${id}/`, group: 'service', ...page });
const sum = (rows, i) => rows.reduce((total, r) => total + r[i], 0);

export default [
  service('bank-reconciliation', {
    nav: 'Bank reconciliation',
    card: 'Every bank and card account matched to its statement, every month.',
    title: 'Bank reconciliation services{{in}}',
    description: 'Bank reconciliation in QuickBooks Online for businesses{{inCountry}}: every bank and card account matched to its statement each month.',
    blocks: [
      {
        type: 'hero', h1: 'Bank reconciliation,', faded: 'done every month.',
        lead: 'We compare every bank and card account in QuickBooks Online with its statement, line by line. A month is closed only when the difference is zero.',
        sheet: sheet('Business account, November', 'Statement lines matched to the books', ['Bank statement', 'Amount', 'In QuickBooks'], ({ m }) => [
          ['Card payout', m(2480), 'Matched to 31 sales'],
          ['Supplier payment', -m(1260), 'Matched to a bill'],
          ['Software subscription', -m(50), 'Receipt requested'],
          ['Bank fee', -m(10), 'Recorded'],
          ['Transfer to savings', -m(5000), 'Matched to a transfer'],
          T('Lines without a match', '', 'None'),
        ]),
      },
      {
        type: 'reasons', h2: 'What we reconcile.', lead: 'Every account that money moves through, not only the main bank account.',
        items: [
          ['Bank accounts', R('Current and savings accounts, each compared with its own statement.', { us: 'Checking and savings accounts, each compared with its own statement.' })],
          ['Credit cards', 'Card statements matched line by line, including refunds and fees.'],
          ['Payment providers', 'Payouts from providers such as Stripe or PayPal split into sales, fees and refunds.'],
          ['Loans', 'Repayments split into the part that reduces the loan and the interest.'],
          ['Transfers', 'Money moved between your own accounts recorded once, not as income and expense.'],
          ['Cash', 'Cash sales and cash paid out compared with what the books say.'],
        ],
      },
      {
        type: 'figure', h2: 'From the statement', faded: 'to the books.',
        lead: 'Two things explain a difference between the bank and your books: payments that have not cleared yet, and entries that are missing or wrong. We list the first and fix the second.',
        sheet: sheet('Bank reconciliation', 'Example company, November 2026', ['', 'Amount'], ({ m }) => {
          const [bank, out, inn] = [m(48210), m(1940), m(620)];
          return [
            ['Balance on the bank statement', bank],
            ['Payments not yet cleared', -out],
            ['Deposits not yet cleared', inn],
            T('Balance in QuickBooks', bank - out + inn),
            T('Difference', 0),
          ];
        }),
      },
      {
        type: 'steps', h2: 'How a month is reconciled.', lead: 'The same routine for every account, every month.',
        items: [
          ['Statement in', 'We take the statement from the bank feed or from the file you upload.'],
          ['Line by line', 'Every line is matched to an entry in QuickBooks. Missing entries are recorded.'],
          ['Open items', 'For anything we cannot explain, we ask you once, with the amount and the date.'],
          ['Reconciled', 'When the difference is zero, the account is done and the month can close.'],
        ],
      },
      {
        type: 'prose', h2: 'Bank reconciliation in practice.',
        cols: [
          {
            h3: 'Why it matters',
            p: [
              'A bank feed imports transactions, but it does not prove that the books are complete. Feeds drop lines, import some twice and know nothing about a payment that is still on its way. Reconciliation is the check that catches all three.',
              'Reports are only as good as this check. A profit and loss built on an account that was never reconciled can be wrong by exactly the amount nobody looked for. Our guide explains it with an example: [what is bank reconciliation?](/guides/what-is-bank-reconciliation/)',
            ],
          },
          {
            h3: 'What we need from you',
            p: 'Access to the bank feed in QuickBooks Online, or the statements as PDF or CSV. For card accounts, the monthly statement.',
            ticks: ['Statements for every account, also the ones you rarely use', 'Receipts for payments we cannot place', 'A short answer when we ask about an open item'],
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about bank reconciliation.',
        items: [
          ['How often do you reconcile?', 'Every month, for every bank and card account, before the month is closed.'],
          ['What happens when the difference is not zero?', 'We look for the cause: a missing entry, a duplicate, a wrong amount or a payment that has not cleared. The month stays open until the difference is explained.'],
          ['Do you need access to my online banking?', 'No. We work with the read-only bank feed inside QuickBooks Online and with statements you send us. We never need your banking login and cannot move money.'],
          ['Can you reconcile months that were never reconciled?', 'Yes. We start from the last month that is known to be right and work forward. See [catch-up bookkeeping](/services/catch-up-bookkeeping/).'],
          ['Is reconciliation part of monthly bookkeeping?', 'Yes. It is included in our [monthly bookkeeping](/services/bookkeeping/).'],
        ],
      },
      { type: 'related', links: ['/services/month-end-close/', '/services/bookkeeping/', '/services/quickbooks-cleanup/'] },
      { type: 'cta' },
    ],
  }),

  service('month-end-close', {
    nav: 'Month-end close',
    card: 'A fixed set of checks before every month is closed.',
    title: 'Month-end close services{{in}}',
    description: 'Month-end close in QuickBooks Online for businesses{{inCountry}}: accounts reconciled, open items reviewed and the numbers checked before the month is locked.',
    blocks: [
      {
        type: 'hero', h1: 'Month-end close,', faded: 'with the numbers checked.', photo: 'desk',
        lead: 'Before we close a month in QuickBooks Online, we reconcile every account, review open items and look at the numbers the way an owner would.',
      },
      {
        type: 'reasons', h2: 'What we check before a close.', lead: 'A month is closed when all of this is done, not when the calendar says so.',
        items: [
          ['Every account reconciled', 'Bank, card and payment provider accounts agree with their statements.'],
          ['Nothing left uncategorised', 'No transaction stays in a holding account or without a category.'],
          ['Open invoices and bills', 'What customers owe and what you owe is compared with reality: paid items are closed, old ones are flagged.'],
          ['Duplicates', 'Entries that came in twice, from the bank feed and by hand, are removed.'],
          ['Unusual amounts', 'A cost that doubled or income that is missing gets a question before the reports go out.'],
          ['{{taxTitle}}', '{{taxText}}'],
        ],
      },
      {
        type: 'figure', h2: 'A close', faded: 'you can see.',
        lead: 'For every month you get a short list of what was checked and what we asked you. While a question is open, the month stays open.',
        sheet: sheet('Month-end close', 'Example company, November 2026', ['Check', 'Result'], [
          ['Bank and card accounts reconciled', '4 of 4'],
          ['Uncategorised transactions', '0'],
          ['Open invoices reviewed', '12 open, 2 overdue'],
          ['Duplicate entries', '1 removed'],
          ['Questions to the client', '2 asked, 2 answered'],
          T('Month closed and locked', 'Done'),
        ], 'Example of a close summary.'),
      },
      {
        type: 'steps', h2: 'From the last day of the month to the report.', lead: 'A typical close, step by step.',
        items: [
          ['Documents in', 'You upload the last statements and receipts of the month.'],
          ['Books completed', 'We record what is missing and reconcile every account.'],
          ['Review', 'We go through open items, duplicates and anything unusual.'],
          ['Closed', 'The month is locked in QuickBooks and your reports are ready.'],
        ],
      },
      {
        type: 'prose', h2: 'Why closing the books matters.',
        cols: [
          {
            h3: 'A closed month stays closed',
            p: 'Closing a month in QuickBooks Online sets a closing date. After that, nobody changes a figure by accident, and a report you downloaded in March still shows the same numbers in June.',
            ticks: ['Reports for the closed month: profit and loss and balance sheet', 'A list of open questions, if there are any', 'A faster year-end, because twelve months are already checked'],
          },
          {
            h3: 'Timing',
            p: [
              'How fast a month closes depends mostly on how fast documents arrive. We tell you early what is missing, so the close does not wait for one receipt.',
              'If you want to see the full routine, our [month-end close checklist](/guides/month-end-close-checklist/) lists every step.',
            ],
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about the month-end close.',
        items: [
          ['What does closing the books mean?', 'All transactions of the month are recorded, every account is reconciled and the figures are checked. Then the month is locked, so it cannot be changed by accident.'],
          ['How long does a month-end close take?', 'That depends on the number of accounts and on how quickly documents arrive. We agree on a rhythm with you when we start.'],
          ['Can a closed month be reopened?', 'Yes, if there is a reason, for example a bill that arrives late. We reopen the month, make the correction and close it again, so the change is visible.'],
          ['Do I get reports after every close?', 'Yes: a profit and loss and a balance sheet for the closed month. See [monthly reports](/services/monthly-reports/).'],
        ],
      },
      { type: 'related', links: ['/services/bank-reconciliation/', '/services/monthly-reports/', '/services/year-end-close/'] },
      { type: 'cta' },
    ],
  }),

  service('monthly-reports', {
    nav: 'Monthly reports',
    card: 'Profit and loss and balance sheet for every closed month.',
    title: 'Monthly financial reports{{in}}',
    description: 'Monthly reports from QuickBooks Online for businesses{{inCountry}}: profit and loss and balance sheet for every closed month, in {{currencyName}}.',
    blocks: [
      {
        type: 'hero', h1: 'Monthly reports', faded: 'you can read.', photo: 'reports',
        lead: 'After every close you get a profit and loss and a balance sheet for the month, in {{currencyName}}, with last month next to it.',
      },
      {
        type: 'reasons', h2: 'What you receive every month.', lead: 'Prepared from your books in QuickBooks Online after the month is closed.',
        items: [
          ['Profit and loss', 'Income, costs and result for the month, next to the month before.'],
          ['Balance sheet', 'What the business owns and owes on the last day of the month.'],
          ['Open invoices', 'Who still owes you money, and for how long.'],
          ['Open bills', 'What you still have to pay, and when it is due.'],
          ['Year to date', 'The same figures added up since the start of your {{terms.year}}.'],
          ['Your own view', 'By project, location or product line, if your books are set up for it.'],
        ],
      },
      {
        type: 'figure', h2: 'What you own', faded: 'and what you owe.',
        lead: 'The balance sheet shows where the business stands on one day. We check that every line can be explained before you get it.',
        sheet: sheet('Balance sheet', 'Example company, end of November 2026', ['', 'Amount'], ({ m, t }) => {
          const [bank, receivable, equipment, payable, tax] = [m(48890), m(21400), m(9600), m(8300), m(4100)];
          const assets = bank + receivable + equipment;
          return [
            ['Bank accounts', bank],
            [t.receivable, receivable],
            ['Equipment', equipment],
            T('Total assets', assets),
            [t.payable, payable],
            [t.taxAccount, tax],
            T('Total liabilities', payable + tax),
            T('Equity', assets - payable - tax),
          ];
        }),
      },
      {
        type: 'photo', photo: 'call', h2: 'We explain', faded: 'the numbers.',
        lead: 'If a figure surprises you, ask. Your account manager answers in writing or goes through the report with you on Zoom.',
        button: ['How it works', '/how-it-works/'],
      },
      {
        type: 'prose', h2: 'Reading your monthly reports.',
        cols: [
          {
            h3: 'Profit is not cash',
            p: 'The profit and loss shows what you earned and spent in the month. The bank balance can move differently, for example when a customer pays late or you buy equipment. Our guide explains the difference between [cash flow and profit](/guides/cash-flow-vs-profit/).',
          },
          {
            h3: 'The same layout every month',
            p: 'Reports can only be compared if the categories stay the same. We keep your chart of accounts stable and tell you when a change makes sense.',
            ticks: ['[How to read a profit and loss statement](/guides/how-to-read-a-profit-and-loss-statement/)', '[How to read a balance sheet](/guides/how-to-read-a-balance-sheet/)'],
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about monthly reports.',
        items: [
          ['Which reports do I get each month?', 'A profit and loss and a balance sheet for the closed month. On request also lists of open invoices and open bills.'],
          ['In which currency are the reports?', R('In the currency your company reports in: US dollars, UAE dirhams or pounds sterling.', { us: 'In US dollars.', uk: 'In pounds sterling.', uae: 'In UAE dirhams.' })],
          ['Where do I find my reports?', 'In your [client portal](/client-portal/), ready to download.'],
          ['Can I get reports by project or location?', 'Yes, if QuickBooks Online is set up for it. We set that up with you at the start or add it later.'],
        ],
      },
      { type: 'related', links: ['/services/annual-evaluations/', '/services/month-end-close/', '/services/accounts-receivable-and-payable/'] },
      { type: 'cta' },
    ],
  }),

  service('accounts-receivable-and-payable', {
    nav: 'Receivables and payables',
    card: 'Open invoices and bills kept up to date, so you know who owes what.',
    title: 'Accounts receivable and payable{{in}}',
    description: 'Accounts receivable and payable in QuickBooks Online for businesses{{inCountry}}: open invoices and bills kept current, every payment matched.',
    blocks: [
      {
        type: 'hero', h1: 'Open invoices and bills,', faded: 'always up to date.',
        lead: 'We keep accounts receivable and accounts payable current in QuickBooks Online: every payment matched to its invoice, every bill recorded with its due date.',
        sheet: sheet('Open invoices', 'Example company, end of November 2026', ['Customer', 'Not yet due', 'Overdue', 'Total'], ({ m }) => {
          const rows = [['Customer A', m(6200), 0], ['Customer B', m(3100), m(2400)], ['Customer C', 0, m(1850)], ['Customer D', m(7850), 0]];
          return [...rows.map((r) => [...r, r[1] + r[2]]), T('Total', sum(rows, 1), sum(rows, 2), sum(rows, 1) + sum(rows, 2))];
        }),
      },
      {
        type: 'reasons', h2: 'What we keep current.', lead: 'The two lists that tell you what is coming in and what is going out.',
        items: [
          ['Customer invoices', 'Every invoice in QuickBooks with its amount, date and due date.'],
          ['Payments received', 'Each payment matched to the invoice it pays, also part payments.'],
          ['Supplier bills', 'Bills recorded when they arrive, not when they are paid.'],
          ['Payments made', 'Each payment matched to its bill, so nothing is paid twice.'],
          [R('Credit notes and refunds', { us: 'Credit memos and refunds' }), 'Recorded against the original invoice or bill.'],
          ['Overdue items', 'A list of what is late, sorted by age, with every monthly report.'],
        ],
      },
      {
        type: 'photo', photo: 'calculator', h2: 'You decide,', faded: 'we keep the list.',
        lead: 'You send the invoices and approve the payments. We make sure the books show exactly what is open, so you can remind the right customer and pay the right bill.',
        ticks: ['We do not send payment reminders in your name', 'We do not make payments from your accounts', 'We tell you when a payment arrives that fits no invoice'],
      },
      {
        type: 'prose', h2: 'Receivables and payables in practice.',
        cols: [
          {
            h3: 'Why open items go wrong',
            p: 'A payment is recorded as new income instead of being matched to its invoice. The invoice stays open, income is counted twice and the customer gets a reminder for something they paid. The same happens with bills. Matching every payment prevents it.',
          },
          {
            h3: 'What the lists tell you',
            p: 'The list of open invoices is your short-term cash forecast. The list of open bills shows what leaves the account soon. Together they explain why profit and bank balance differ. Our guide shows [how to read an ageing report](/guides/accounts-receivable-aging-report/).',
          },
        ],
      },
      { type: 'rules', topic: 'invoices' },
      {
        type: 'faq', h2: 'Questions about receivables and payables.',
        items: [
          ['Do you send invoices to my customers?', 'No. You create and send your invoices, in QuickBooks Online or in your own system. We make sure they are recorded correctly and matched to the payments.'],
          ['Do you pay my bills?', 'No. Payments stay with you. We record the bills, match the payments and show you what is due.'],
          ['What is an ageing report?', 'A list of open invoices or bills sorted by how long they have been open. It shows at a glance which customers pay late.'],
          ['Can you work with my invoicing or shop system?', 'In most cases, yes. Many systems connect to QuickBooks Online directly; otherwise we work with their exports.'],
        ],
      },
      { type: 'related', links: ['/services/bookkeeping/', '/services/monthly-reports/', '/services/bank-reconciliation/'] },
      { type: 'cta' },
    ],
  }),

  service('sales-tax-and-vat-records', {
    nav: R('VAT and sales tax records', { us: 'Sales tax records', uk: 'VAT records', uae: 'VAT records' }),
    card: R('VAT or sales tax recorded separately, ready for the return.', {
      us: 'Sales tax recorded separately from your income, ready for filing.',
      uk: 'VAT on sales and purchases recorded digitally, ready for the return.',
      uae: 'VAT recorded with the matching tax invoice, ready for the return.',
    }),
    title: R('VAT and sales tax bookkeeping', { us: 'Sales tax bookkeeping{{in}}', uk: 'VAT bookkeeping{{in}}', uae: 'VAT bookkeeping{{in}}' }),
    description: R('VAT and sales tax kept in separate accounts in QuickBooks Online, so the figures for each return are ready. The return itself stays with your tax adviser.', {
      us: 'Sales tax recorded separately from your income in QuickBooks Online, so the figures are ready for filing. The filing stays with your CPA or tax preparer.',
      uk: 'VAT on sales and purchases recorded digitally in QuickBooks Online for UK businesses, so the figures for each return are ready for your tax adviser.',
      uae: 'VAT on sales and purchases recorded with the matching tax invoice in QuickBooks Online for businesses in Dubai and the UAE, ready for your tax agent.',
    }),
    blocks: [
      {
        type: 'hero', h1: R('VAT and sales tax,', { us: 'Sales tax,', uk: 'VAT,', uae: 'VAT,' }), faded: 'recorded cleanly.', photo: 'charts',
        lead: 'We record {{tax}} separately from your income and costs in QuickBooks Online, so the figures are ready when a return is due. The return itself stays with your {{adviser}}.',
      },
      {
        type: 'reasons', h2: 'What we record.', lead: 'Tax you collect and tax you pay, kept apart from what your business actually earns.',
        items: [
          ['Tax on sales', 'The {{tax}} on every invoice and sale recorded in its own account, not as income.'],
          ['Tax on purchases', R('The tax on supplier bills and receipts recorded with the document it comes from.', { us: 'Sales tax you pay on purchases recorded as part of the cost it belongs to.' })],
          ['Tax settings', 'Items and categories in QuickBooks set to the tax treatment your {{adviser}} has decided.'],
          ['Documents', 'Invoices and receipts attached to the transactions, so every figure can be traced.'],
          ['Per period', 'A summary for each return period, taken from the books.'],
          ['Hand-over', 'The figures go to your {{adviser}} in the form they ask for. We answer their questions.'],
        ],
      },
      {
        type: 'figure', h2: 'The figures', faded: 'for the return.',
        lead: 'One page per period, taken from the books. Your {{adviser}} checks it and files the return.',
        sheet: sheet(R('Tax summary', { us: 'Sales tax summary', uk: 'VAT summary', uae: 'VAT summary' }), 'Example company, one quarter', ['', 'Amount'], ({ m, region }) => {
          if (region.key === 'us') {
            const months = [m(1680), m(1540), m(1840)];
            return [['Sales tax collected, month 1', months[0]], ['Sales tax collected, month 2', months[1]], ['Sales tax collected, month 3', months[2]], T('Sales tax collected in the quarter', months[0] + months[1] + months[2])];
          }
          const [collected, paid] = [m(8420), m(3150)];
          return [['Tax collected on sales', collected], ['Tax paid on purchases', -paid], T('Amount for the return', collected - paid)];
        }),
      },
      {
        type: 'prose', h2: R('VAT and sales tax records in practice.', { us: 'Sales tax records in practice.', uk: 'VAT records in practice.', uae: 'VAT records in practice.' }),
        cols: [
          {
            h3: 'Where our work ends',
            p: [
              'We keep the records and prepare the figures. Whether something is taxable, at which rate and in which place is a question for your {{adviser}}. We set up QuickBooks the way they decide and keep it that way.',
              R('If your business sells in more than one country, each registration is tracked separately.', {
                us: 'Sales in different states can be tracked separately in QuickBooks, if your CPA asks for it.',
                uk: 'VAT records are kept digitally in QuickBooks Online, with every figure linked to its transaction.',
                uae: 'Every VAT entry is recorded with its tax invoice, so the documents are there when they are asked for.',
              }),
            ],
          },
          {
            h3: 'Why separate accounts matter',
            p: 'Tax you collect is not your income. If it sits inside your sales figures, the profit and loss looks better than it is and the money for the return is missing later. Recorded separately, you always see what is owed.',
          },
        ],
      },
      { type: 'rules', topic: 'tax' },
      {
        type: 'faq', h2: R('Questions about VAT and sales tax records.', { us: 'Questions about sales tax records.', uk: 'Questions about VAT records.', uae: 'Questions about VAT records.' }),
        items: [
          [R('Do you file VAT or sales tax returns?', { us: 'Do you file sales tax returns?', uk: 'Do you file VAT returns?', uae: 'Do you file VAT returns?' }), 'No. We do not file tax returns and do not give tax advice. We prepare the figures from your books and hand them to your {{adviser}}.'],
          ['Can you work with my {{adviser}}?', 'Yes. We agree with them how the tax should be recorded, send the figures for every period and answer their questions.'],
          ['What if tax was recorded wrongly in the past?', 'We correct the affected months as part of a [cleanup](/services/quickbooks-cleanup/) and tell your {{adviser}} what changed.'],
          ['Is this part of monthly bookkeeping?', 'Yes. Recording {{tax}} correctly is part of our [monthly bookkeeping](/services/bookkeeping/).'],
        ],
      },
      { type: 'related', links: ['/services/bookkeeping/', '/services/year-end-close/', '/services/quickbooks-cleanup/'] },
      { type: 'cta' },
    ],
  }),

  service('year-end-close', {
    nav: 'Year-end close',
    card: 'The year closed and the figures handed to your {{adviser}}.',
    title: 'Year-end bookkeeping and close{{in}}',
    description: 'Year-end close in QuickBooks Online for businesses{{inCountry}}: all twelve months checked, the year locked and the figures handed to your {{adviser}}.',
    blocks: [
      {
        type: 'hero', h1: 'Year-end close,', faded: 'ready for your {{adviser}}.', photo: 'charts',
        lead: 'We check all twelve months, close the year in QuickBooks Online and hand your {{adviser}} a complete set of figures. The tax return stays with them.',
      },
      {
        type: 'reasons', h2: 'What happens at year-end.', lead: 'Most of it is already done if every month was closed.',
        items: [
          ['Final checks', 'Every account reconciled to the last day of the year, open items reviewed.'],
          ['Year-end entries', 'Entries your {{adviser}} asks for, recorded in QuickBooks.'],
          ['Reports', 'Profit and loss and balance sheet for the full year, next to the year before.'],
          ['Hand-over', '{{adviserText}}'],
          ['Year locked', 'The closed year is locked, so the figures that were filed stay the figures in the books.'],
          ['Evaluation', 'A short written summary of what changed and why. See [annual evaluations](/services/annual-evaluations/).'],
        ],
      },
      {
        type: 'figure', h2: 'The year-end', faded: 'package.',
        lead: 'One set of documents, the same every year, so your {{adviser}} knows where to look.',
        sheet: sheet('Year-end package', 'What your {{adviser}} receives', ['Document', 'Shows'], [
          ['Profit and loss, full year', 'Income, costs and result'],
          ['Balance sheet at year-end', 'What the business owns and owes'],
          ['General ledger', 'Every entry of the year'],
          ['Bank reconciliations', 'Each account matches its statement'],
          ['Open invoices and bills', 'Who owes what on the last day'],
          ['Equipment bought in the year', 'Date, amount and invoice'],
        ], false),
      },
      {
        type: 'steps', h2: 'A calm year-end.', lead: 'What we do in the weeks after the last day of your {{terms.year}}.',
        items: [
          ['Last month closed', 'The final month is recorded and reconciled like every other.'],
          ['Review of the year', 'We look at the full year for anything that stands out.'],
          ['Package', 'Your {{adviser}} gets the documents and access to the books.'],
          ['Questions', 'We answer their questions and record their entries.'],
        ],
      },
      {
        type: 'prose', h2: 'Year-end without the rush.',
        cols: [
          {
            h3: 'Why monthly closes pay off',
            p: 'A year-end is slow when twelve months have to be checked at once. If each month was reconciled and closed during the year, year-end is one more month plus a review. That is the main reason we close every month.',
          },
          {
            h3: 'What your {{adviser}} does',
            p: [
              'They prepare and file the tax return and decide how things are treated for tax. We do not give tax advice. Our job is to hand over books in which every figure can be traced to a document.',
              'To prepare on your side, see our [year-end checklist for your books](/guides/year-end-checklist-for-your-books/).',
            ],
          },
        ],
      },
      { type: 'rules', topic: 'yearEnd' },
      {
        type: 'faq', h2: 'Questions about the year-end close.',
        items: [
          ['Do you prepare my tax return?', 'No. {{adviserText}}'],
          ['I do not have a {{adviser}} yet. Is that a problem?', 'No, but you will need one for the return. We can start with the books right away and work with whoever you choose.'],
          ['When should we start preparing?', 'The best preparation is a closed month, every month. If your books are behind, start with a [catch-up](/services/catch-up-bookkeeping/) well before the deadline.'],
          ['Can you close a year that someone else kept?', 'Yes. We review the books first and tell you what needs correcting before the year can close.'],
        ],
      },
      { type: 'related', links: ['/services/annual-evaluations/', '/services/monthly-reports/', '/services/catch-up-bookkeeping/'] },
      { type: 'cta' },
    ],
  }),

  service('multi-entity-accounting', {
    nav: 'Multi-entity accounting',
    card: 'Several companies and currencies kept apart and reported together.',
    title: 'Multi-entity and multi-currency accounting',
    description: 'Accounting for groups with several companies or currencies{{inCountry}}: each entity in its own QuickBooks Online file, reported together in one currency.',
    blocks: [
      {
        type: 'hero', h1: 'Several companies,', faded: 'one clear picture.',
        lead: 'We keep the books of each company in its own QuickBooks Online file, in its own currency, and put the figures together so you see the whole group.',
        sheet: sheet('Result by company', 'Example group, November 2026, in {{currencyName}}',
          (region) => ['', ...({ us: ['US company', 'UK company'], uk: ['UK company', 'UAE company'], uae: ['UAE company', 'UK company'] }[region.key] || ['US company', 'UAE company']), 'Group'],
          ({ m, t }) => {
            const [a, b, ca, cb] = [m(64200), m(38700), m(51900), m(29400)];
            return [[t.income, a, b, a + b], ['Costs', -ca, -cb, -ca - cb], T('Result', a - ca, b - cb, a - ca + b - cb)];
          }),
      },
      {
        type: 'reasons', h2: 'What we keep apart and what we bring together.', lead: 'Each company stays clean on its own. The group view comes on top.',
        items: [
          ['One file per company', 'Every legal entity has its own books in its own currency.'],
          ['The same accounts everywhere', 'One chart of accounts across the group, so the companies can be compared line by line.'],
          ['Money between the companies', 'Loans, recharges and transfers recorded on both sides with the same amount.'],
          ['Foreign currency', 'Invoices and bank accounts in other currencies recorded at the rate of the day, with the differences shown separately.'],
          ['Group report', 'The results of all companies in one report, in one currency.'],
          ['One account manager', 'One person knows all your companies and how they belong together.'],
        ],
      },
      {
        type: 'photo', photo: 'call', h2: 'Businesses that work', faded: 'across borders.',
        lead: 'We keep books for companies in the United States, the United Arab Emirates and the United Kingdom. If your group has companies in more than one of them, one team handles all of them.',
        ticks: ['Reports per company in the local currency', 'A group view in the currency you choose', 'English and German'],
      },
      {
        type: 'prose', h2: 'Multi-currency and multi-entity in practice.',
        cols: [
          {
            h3: 'Currency differences',
            p: 'An invoice written in euros is worth a different amount on the day it is paid. That difference is neither a sale nor a cost of your business; it is an exchange gain or loss. Recorded separately, it does not distort your margins. More in our guide to [multi-currency bookkeeping](/guides/multi-currency-bookkeeping-basics/).',
          },
          {
            h3: 'Between your own companies',
            p: 'When one company pays a bill for another, both sets of books must show it: one as money it is owed, the other as money it owes. If only one side is recorded, the group figures are wrong. We compare these balances every month.',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about multi-entity accounting.',
        items: [
          ['Do you consolidate the companies?', 'We prepare a group report that adds up the companies and removes the transactions between them. It is a management report, not a set of statutory consolidated accounts.'],
          ['Can one QuickBooks Online file hold several companies?', 'No. Each legal entity needs its own file. That keeps tax and legal reporting clean.'],
          ['Which currencies can you work with?', 'QuickBooks Online supports many currencies. Each company has one home currency; invoices, bills and bank accounts can be in others.'],
          ['Do you handle tax in each country?', 'No. Tax returns stay with your tax advisers in each country. We give each of them the figures they need.'],
        ],
      },
      { type: 'related', links: ['/services/monthly-reports/', '/services/bookkeeping/', '/german-speaking-accountants/'] },
      { type: 'cta' },
    ],
  }),

  service('catch-up-bookkeeping', {
    nav: 'Catch-up bookkeeping',
    card: 'Months or years that fell behind, recorded and closed.',
    title: 'Catch-up bookkeeping services{{in}}',
    description: 'Catch-up bookkeeping for businesses{{inCountry}}: months that fell behind recorded, reconciled and closed in QuickBooks Online, ready for year-end.',
    blocks: [
      {
        type: 'hero', h1: 'Catch-up bookkeeping', faded: 'for books that fell behind.', photo: 'calculator',
        lead: 'A few months or a few years: we record what is missing, reconcile every account and close each month, until your books are current again.',
      },
      {
        type: 'reasons', h2: 'When catching up makes sense.', lead: 'The longer books wait, the harder they get. These are the usual triggers.',
        items: [
          ['A deadline is close', 'Your {{adviser}} needs figures and the books stop months ago.'],
          ['A bank or investor asks', 'You need current numbers for a loan, a funding round or a sale.'],
          ['The business grew', 'What worked with twenty transactions a month no longer works with five hundred.'],
          ['Someone left', 'The person who kept the books is gone and nobody took over.'],
        ],
      },
      {
        type: 'figure', h2: 'Month by month,', faded: 'until today.',
        lead: 'We work in order, from the oldest open month forward, and close each period before we start the next. You always see how far we are.',
        sheet: sheet('Catch-up progress', 'Example company, 2026', ['Period', 'Transactions', 'Status'], [
          ['January to March', '412', 'Closed'],
          ['April to June', '388', 'Closed'],
          ['July to September', '451', 'Closed'],
          ['October', '139', 'In progress'],
          ['November', '146', 'Waiting for statements'],
        ], 'Example of a progress list.'),
      },
      {
        type: 'steps', h2: 'How we catch up.', lead: 'The same routine as monthly bookkeeping, for many months in a row.',
        items: [
          ['Collect', 'You send the bank and card statements for the open period. We tell you exactly which ones.'],
          ['Record', 'We record and categorise every transaction and ask about the ones we cannot place.'],
          ['Reconcile', 'Each account is matched to its statements, month by month.'],
          ['Close', 'Every month is closed, and you get the reports for the whole period.'],
        ],
      },
      {
        type: 'prose', h2: 'Getting current again.',
        cols: [
          {
            h3: 'If documents are missing',
            p: 'Bank statements can almost always be downloaded again. Receipts are harder. We work with what exists, list what is missing and agree with you and your {{adviser}} how to treat the gaps.',
          },
          {
            h3: 'Staying current',
            p: 'Catching up once only helps if the books stay current afterwards. Most clients move straight on to [monthly bookkeeping](/services/bookkeeping/), where every month is closed before the next one ends.',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about catch-up bookkeeping.',
        items: [
          ['How far behind can my books be?', 'That does not matter. The routine is the same for three months and for three years: oldest month first.'],
          ['How fast can you catch up?', 'That depends on the number of transactions and on how quickly statements and answers arrive. If there is a deadline, tell us at the start and we plan around it.'],
          ['What do you need from me?', 'Statements for every bank and card account for the open period, access to QuickBooks Online if you have it, and answers to our questions.'],
          ['What is the difference between a catch-up and a cleanup?', 'Catch-up means the work was never done. Cleanup means it was done, but wrongly. Many files need both. See [QuickBooks cleanup](/services/quickbooks-cleanup/).'],
        ],
      },
      { type: 'related', links: ['/services/quickbooks-cleanup/', '/services/bookkeeping/', '/services/year-end-close/'] },
      { type: 'cta' },
    ],
  }),

  service('quickbooks-online-accounting', {
    nav: 'QuickBooks Online accounting',
    card: 'Your books kept in QuickBooks Online by a firm that works in it every day.',
    title: 'QuickBooks Online accountants{{in}}',
    description: 'Accounting firm for QuickBooks Online{{inCountry}}: setup, monthly bookkeeping, bank reconciliation, reports and cleanup, with a named account manager.',
    blocks: [
      {
        type: 'hero', h1: 'QuickBooks Online accounting,', faded: 'done for you.', photo: 'annual',
        lead: 'We work in QuickBooks Online every day. We set it up, keep your books in it month by month and show you how to find what you need.',
      },
      {
        type: 'reasons', h2: 'What we do in QuickBooks Online.', lead: 'From the first setup to the reports at year-end.',
        items: [
          ['Setup', 'Chart of accounts, bank feeds, tax settings and user access. See [QuickBooks Online setup](/services/quickbooks-online-setup/).'],
          ['Migration', 'Your books moved from QuickBooks Desktop, other software or spreadsheets. See [migration](/services/quickbooks-migration/).'],
          ['Monthly bookkeeping', 'Transactions categorised, accounts reconciled, month closed. See [bookkeeping](/services/bookkeeping/).'],
          ['Cleanup', 'A file that grew messy put back in order. See [QuickBooks cleanup](/services/quickbooks-cleanup/).'],
          ['Reports', 'Profit and loss and balance sheet every month, and an evaluation at year-end. See [monthly reports](/services/monthly-reports/).'],
          ['Help', 'Questions about bank connections, users and settings answered by people who know your file.'],
        ],
      },
      {
        type: 'figure', h2: 'Who does', faded: 'what.',
        lead: 'You keep running the business. We keep the books. Your {{adviser}} keeps the tax return.',
        sheet: sheet('Who does what', 'A typical engagement', ['Task', 'Who'], [
          ['Send invoices to customers', 'You'],
          ['Upload receipts and statements', 'You'],
          ['Categorise transactions', 'Lohre & Co.'],
          ['Reconcile bank and card accounts', 'Lohre & Co.'],
          ['Close the month and prepare reports', 'Lohre & Co.'],
          ['Year-end figures', 'Lohre & Co.'],
          ['Tax return', 'Your {{adviser}}'],
        ], false),
      },
      {
        type: 'photo', photo: 'call', h2: 'Your subscription,', faded: 'your data.',
        lead: 'QuickBooks Online stays your subscription and your file. You invite us as accountant users and can remove that access at any time. Everything we do is visible to you.',
        ticks: ['You keep full access to your own books', 'The file stays with you if we part ways', 'We help with the right plan and settings at the start'],
      },
      {
        type: 'prose', h2: 'Why QuickBooks Online.',
        cols: [
          {
            h3: 'One file, always current',
            p: 'QuickBooks Online runs in the browser. You, we and your {{adviser}} look at the same books at the same time, with no files sent back and forth and no versions to merge.',
          },
          {
            h3: 'Connected to your bank',
            p: 'Bank and card transactions arrive through bank feeds. We still reconcile every account against its statement, because a feed alone does not prove the books are complete.',
            ticks: ['Works with many shop, payment and invoicing systems', 'Reports in {{currencyName}}, and other currencies where needed', 'Access for your team, each with the rights they need'],
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about QuickBooks Online.',
        items: [
          ['Do I need my own QuickBooks Online subscription?', 'Yes. The subscription and the data are yours. If you do not have one yet, we help you choose and set it up.'],
          ['I use QuickBooks Desktop. Can you still help?', 'We work in QuickBooks Online. We move your books from QuickBooks Desktop to QuickBooks Online and check them before you switch. See [migration](/services/quickbooks-migration/).'],
          ['Can you take over an existing QuickBooks Online file?', 'Yes. We first look at the state of the file and tell you whether a [cleanup](/services/quickbooks-cleanup/) is needed before monthly work starts.'],
          ['Do you work with other accounting software?', 'No. We work in QuickBooks Online, so every client gets the same routines.'],
          ['Who can see my books?', 'You, the users you invite, and the members of our team who work on your books.'],
        ],
      },
      { type: 'related', h2: 'QuickBooks Online services.', links: ['/services/quickbooks-online-setup/', '/services/quickbooks-migration/', '/services/quickbooks-cleanup/'] },
      { type: 'cta' },
    ],
  }),

  service('quickbooks-online-setup', {
    nav: 'QuickBooks Online setup',
    card: 'Accounts, bank feeds, tax settings and users set up correctly from day one.',
    title: 'QuickBooks Online setup service{{in}}',
    description: 'QuickBooks Online setup for businesses{{inCountry}}: chart of accounts, bank feeds, tax settings, opening balances and user access, done with you on a call.',
    blocks: [
      {
        type: 'hero', h1: 'QuickBooks Online setup,', faded: 'right from the first day.',
        lead: 'We set up your company file around how your business earns and spends: accounts, bank feeds, tax settings and users. You start with books you can trust.',
        sheet: sheet('Chart of accounts', 'Example online shop, excerpt', ['Account', 'Type', 'Used for'], ({ t }) => [
          ['Sales', 'Income', 'Orders, before fees'],
          ['Refunds', 'Income', 'Money returned to customers'],
          ['Payment fees', t.cost, 'Fees kept by payment providers'],
          ['Advertising', 'Expense', 'Online ads'],
          [t.taxAccount, 'Liability', 'Tax collected on sales'],
        ], false),
      },
      {
        type: 'reasons', h2: 'What we set up.', lead: 'Everything that decides whether your reports are right later.',
        items: [
          ['Chart of accounts', 'Categories that fit your business, not a generic list. Few enough to stay readable.'],
          ['Bank feeds', 'Bank, card and payment provider accounts connected, with rules for recurring transactions.'],
          ['Tax settings', '{{taxCap}} set up as agreed with your {{adviser}}.'],
          ['Opening balances', 'Bank balances, open invoices and open bills entered as of your start date.'],
          ['Customers and suppliers', 'Your customers, suppliers and items imported, so invoices work from day one.'],
          ['Users', 'Access for you, your team and your {{adviser}}, each with the rights they need.'],
        ],
      },
      {
        type: 'photo', photo: 'setup', h2: 'Set up', faded: 'with you on a call.',
        lead: 'We go through the setup together on Zoom. You see where everything is and decide the points only you can decide, such as how detailed your categories should be.',
        button: ['See how we start', '/how-it-works/'],
      },
      {
        type: 'steps', h2: 'From empty file to first closed month.', lead: 'A typical setup, step by step.',
        items: [
          ['Questions', 'How you sell, how you get paid, which accounts and systems you use.'],
          ['Setup', 'We build the file and connect the accounts.'],
          ['Opening balances', 'We enter where the business stands on the start date and check it against the bank.'],
          ['First month', 'We keep the first month together with you and adjust what does not fit yet.'],
        ],
      },
      {
        type: 'prose', h2: 'What a good setup changes.',
        cols: [
          {
            h3: 'Categories decide your reports',
            p: 'A profit and loss can only show what the chart of accounts separates. If payment fees sit inside sales, you never see what selling costs you. We set the accounts so that the questions you ask have an answer. More in our guide to the [chart of accounts](/guides/chart-of-accounts-explained/).',
          },
          {
            h3: 'Mistakes at the start cost more later',
            p: 'Wrong opening balances, a bank feed connected twice or tax settings that do not match your registration follow you through every month. Fixing them later means a [cleanup](/services/quickbooks-cleanup/). Doing it right once is cheaper.',
          },
        ],
      },
      { type: 'rules', topic: 'setup' },
      {
        type: 'faq', h2: 'Questions about the setup.',
        items: [
          ['How long does a setup take?', 'For a new company we can start right away. With opening balances and imports it depends on how quickly we get the documents.'],
          ['Which QuickBooks Online plan do I need?', 'That depends on what you need: number of users, several currencies, tracking by project or location. We look at this with you before you subscribe.'],
          ['Can you set up QuickBooks for an existing business?', 'Yes. We enter opening balances as of an agreed start date, or move your history across. See [migration](/services/quickbooks-migration/).'],
          ['Do you show my team how it works?', 'Yes. We show you and your team where everything is and how to do your part, for example uploading receipts or creating invoices.'],
        ],
      },
      { type: 'related', links: ['/services/quickbooks-migration/', '/services/bookkeeping/', '/industries/startups/'] },
      { type: 'cta' },
    ],
  }),

  service('quickbooks-migration', {
    nav: 'Migration to QuickBooks Online',
    card: 'Your books moved from QuickBooks Desktop, other software or spreadsheets, and checked.',
    title: 'Migration to QuickBooks Online{{in}}',
    description: 'Migration to QuickBooks Online for businesses{{inCountry}}: books moved from QuickBooks Desktop, other software or spreadsheets and checked before you switch.',
    blocks: [
      {
        type: 'hero', h1: 'Moving to QuickBooks Online,', faded: 'without losing a number.', photo: 'setup',
        lead: 'We move your books from QuickBooks Desktop, other accounting software or spreadsheets, and compare every balance before you switch.',
      },
      {
        type: 'reasons', h2: 'Where you are coming from.', lead: 'Three starting points, one result: books in QuickBooks Online that agree with the old ones.',
        items: [
          ['QuickBooks Desktop', 'We move the company file to QuickBooks Online and check what the import changed.'],
          ['Other accounting software', 'We export balances, open items and lists from your old system and bring them into QuickBooks Online.'],
          ['Spreadsheets', 'We turn your lists into proper books: every line gets an account, every balance a source.'],
          ['What moves', 'Customers, suppliers, open invoices and bills, balances, and as much history as you need.'],
          ['What we check', 'Bank balances, open items and the result for the year, old system against new.'],
          ['What stays', 'Your old system stays readable until you are sure you no longer need it.'],
        ],
      },
      {
        type: 'figure', h2: 'Old system', faded: 'against new.',
        lead: 'Before you switch, we put the balances side by side. The move is done when every difference is zero or explained.',
        sheet: sheet('Balances after the move', 'Example company, at the switch date', ['Account', 'Old system', 'QuickBooks', 'Difference'], ({ m, t }) => [
          ['Bank accounts', m(48210), m(48210), 0],
          [t.receivable, m(21400), m(21400), 0],
          [t.payable, -m(8300), -m(8300), 0],
          [t.taxAccount, -m(4100), -m(4100), 0],
          T('Result for the year so far', m(64450), m(64450), 0),
        ]),
      },
      {
        type: 'steps', h2: 'How a move works.', lead: 'Planned around a date, so you never work in two systems at once.',
        items: [
          ['Review', 'We look at your current books and agree what moves and from which date.'],
          ['Move', 'We bring the data into QuickBooks Online and set up accounts, feeds and tax settings.'],
          ['Compare', 'Balances and open items are checked against the old system.'],
          ['Switch', 'From the agreed date you work in QuickBooks Online only.'],
        ],
      },
      {
        type: 'prose', h2: 'Planning a migration.',
        cols: [
          {
            h3: 'Choosing the date',
            p: 'The easiest moment is the start of a {{terms.year}} or of a tax period, because balances are known and reports start clean. A move in the middle of the year is possible; then we bring the months so far across as well.',
          },
          {
            h3: 'How much history',
            p: 'You do not always need every old transaction in the new system. Often opening balances plus the current year are enough, and the old system is kept for looking things up. Our guide walks through the options: [how to move to QuickBooks Online](/guides/moving-to-quickbooks-online/).',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about the migration.',
        items: [
          ['How long does a migration take?', 'That depends on the amount of history and the state of the old books. After a first look we tell you what to expect.'],
          ['Will my history be lost?', 'No. We agree with you how much history moves. What does not move stays available in your old system or as an export.'],
          ['Can I keep working during the move?', 'Yes. We agree a switch date. Until then you work in the old system, from then on in QuickBooks Online.'],
          ['What if the old books are wrong?', 'Then we do not copy the mistakes. We correct them as part of the move or start from checked opening balances. See [QuickBooks cleanup](/services/quickbooks-cleanup/).'],
        ],
      },
      { type: 'related', links: ['/services/quickbooks-online-setup/', '/services/quickbooks-cleanup/', '/switching-accountants/'] },
      { type: 'cta' },
    ],
  }),

  service('quickbooks-cleanup', {
    nav: 'QuickBooks cleanup',
    card: 'A QuickBooks Online file that grew messy, put back in order.',
    title: 'QuickBooks Online cleanup services{{in}}',
    description: 'QuickBooks Online cleanup for businesses{{inCountry}}: uncategorised transactions, duplicates, unreconciled accounts and old open items found and corrected.',
    blocks: [
      {
        type: 'hero', h1: 'QuickBooks cleanup,', faded: 'until the numbers are right.',
        lead: 'Uncategorised transactions, duplicates, accounts that were never reconciled: we work through your QuickBooks Online file and correct it, month by month.',
        sheet: sheet('Cleanup report', 'Example company, 9 months reviewed', ['What we found', 'Count', 'What we did'], [
          ['Uncategorised transactions', '214', 'Categorised'],
          ['Duplicate entries', '17', 'Removed'],
          ['Months never reconciled', '7', 'Reconciled'],
          ['Payments not matched to invoices', '31', 'Matched'],
          ['Invoices open but long paid', '12', 'Closed'],
        ], 'Example of a cleanup summary.'),
      },
      {
        type: 'reasons', h2: 'Signs your books need a cleanup.', lead: 'If you recognise two or more, the reports you look at are probably wrong.',
        items: [
          ['The bank balance does not match', 'QuickBooks shows a different balance than your bank statement.'],
          ['Uncategorised transactions pile up', 'Hundreds of lines wait in the bank feed or sit in a holding account.'],
          ['Customers show as owing', 'Invoices that were paid long ago are still open.'],
          ['Profit looks wrong', 'The result is far better or worse than the business feels.'],
          ['Negative balances', 'Accounts that cannot be negative, such as a bank account or tax owed, show a minus.'],
          ['Year-end takes weeks', 'Your {{adviser}} keeps asking questions, because nothing can be traced.'],
        ],
      },
      {
        type: 'photo', photo: 'bookkeeping', h2: 'First a review,', faded: 'then a plan.',
        lead: 'We look at the file before we quote. You get a short list of what is wrong, what it takes to fix and what we need from you.',
        ticks: ['Bank and card statements for the months in question', 'Access to your QuickBooks Online file', 'Answers to the questions only you can answer'],
      },
      {
        type: 'steps', h2: 'How a cleanup runs.', lead: 'From the oldest open month forward.',
        items: [
          ['Review', 'We check reconciliations, open items and the balance sheet for things that cannot be right.'],
          ['Reconcile', 'Every bank and card account is brought into line with its statements.'],
          ['Correct', 'Wrong categories, duplicates and unmatched payments are fixed.'],
          ['Hand over', 'You get clean books and a summary of what changed.'],
        ],
      },
      {
        type: 'prose', h2: 'What a cleanup changes.',
        cols: [
          {
            h3: 'The balance sheet tells the truth',
            p: 'Most messy files have the same problem: the profit and loss looks plausible, but the balance sheet does not. Bank accounts that do not match, tax accounts that never clear and customers who seem to owe for years are all signs. We clean from the balance sheet, because that is where mistakes collect.',
          },
          {
            h3: 'Cleanup or fresh start',
            p: 'Sometimes correcting an old file costs more than starting a new one with checked opening balances. We tell you honestly which way is cheaper for you. If you want to try it yourself first, read [how to clean up QuickBooks Online](/guides/how-to-clean-up-quickbooks-online/).',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about the cleanup.',
        items: [
          ['How much does a cleanup cost?', 'That depends on the number of months, accounts and transactions. We review the file first and then give you a written quote.'],
          ['How far back can you go?', 'As far as statements are available. Often it is enough to clean the current year and correct the opening balances.'],
          ['Will you change years that are already closed?', 'Only in agreement with your {{adviser}}, because figures that were already filed may depend on them.'],
          ['Can you clean up and then keep the books?', 'Yes. Most clients continue with [monthly bookkeeping](/services/bookkeeping/), so the file stays clean.'],
        ],
      },
      { type: 'related', links: ['/services/catch-up-bookkeeping/', '/services/bookkeeping/', '/services/quickbooks-migration/'] },
      { type: 'cta' },
    ],
  }),
];
