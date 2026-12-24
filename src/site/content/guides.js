// Guides: plain explanations of the reports and routines behind clean books.
//
// The guides on the rules of one country are in local.js.
//
// Rules for these texts: no tax rates, thresholds, deadlines or retention periods (they differ by
// country and change; the reader is sent to their tax adviser), no prices, and every example is
// built from figures that are scaled to the local currency, so sums are calculated, never typed.
//
// A guide with an example document as its cover also needs a picture of it (1200 x 800) for cards and
// shared links: public/assets/covers/<name>.webp and .jpg. The build stops when one is missing.

import { R, T, photo, sheet } from '../texts.js';

const guide = (id, page) => ({ slug: `/guides/${id}/`, group: 'guide', type: 'article', ...page });

export default [
  {
    slug: '/guides/', group: 'hub', type: 'hub',
    nav: 'Guides',
    card: 'Plain explanations of the reports and routines behind clean books.',
    title: 'Accounting and bookkeeping guides',
    description: 'Plain guides for business owners{{inCountry}}: how to read your reports, reconcile the bank, close a month and keep QuickBooks Online clean.',
    h1: 'Guides', faded: 'for owners who want to understand their numbers.',
    lead: 'How to read your reports, what a clean month looks like and how to keep QuickBooks Online in order. Written by the people who do this every day.',
    featured: ['/guides/how-to-read-a-profit-and-loss-statement/', '/guides/what-is-bank-reconciliation/', '/guides/month-end-close-checklist/'],
    groups: [
      {
        h2: R('Rules and dates', { us: 'US rules and dates', uk: 'UK rules and dates', uae: 'UAE rules and dates' }), faded: R('for each country.', { us: 'for 2026 and 2027.', uk: 'for 2026 and 2027.', uae: 'for 2026 and 2027.' }),
        lead: 'What the law asks of your books, with links to the official sources.',
        links: ['/guides/form-1099-nec-for-contractors/', '/guides/foreign-owned-llc-form-5472/', '/guides/making-tax-digital-for-income-tax/', '/guides/late-payment-interest-on-invoices/', '/guides/e-invoicing-for-small-businesses/', '/guides/small-business-relief-corporate-tax/'],
      },
      {
        h2: 'Understand', faded: 'your numbers.', lead: 'What the reports show, and why profit and bank balance tell different stories.',
        links: ['/guides/how-to-read-a-balance-sheet/', '/guides/cash-flow-vs-profit/', '/guides/cash-vs-accrual-accounting/', '/guides/debits-and-credits-explained/', '/guides/accounts-receivable-aging-report/', '/guides/multi-currency-bookkeeping-basics/'],
      },
      {
        h2: 'Keep the books', faded: 'clean.', lead: 'The routines that stop small mistakes from growing into a cleanup.',
        links: ['/guides/chart-of-accounts-explained/', '/guides/how-to-clean-up-quickbooks-online/', '/guides/year-end-checklist-for-your-books/', '/guides/separating-business-and-personal-finances/', '/guides/keeping-receipts-and-documents/', '/guides/moving-to-quickbooks-online/'],
      },
      {
        h2: 'Decide who', faded: 'does the books.', lead: 'Doing it yourself, hiring or handing it over: what each needs.',
        links: ['/guides/bookkeeping-vs-accounting/', '/guides/bookkeeping-for-a-new-company/', '/guides/when-to-outsource-your-bookkeeping/'],
      },
    ],
  },

  guide('how-to-read-a-profit-and-loss-statement', {
    nav: 'How to read a profit and loss',
    card: 'The five lines that matter, and what each one tells you about your business.',
    title: 'How to read a profit and loss statement',
    description: 'How to read a profit and loss statement line by line, from {{lower.income}} to {{lower.net}}, with an example for a small business{{inCountry}}.',
    h1: 'How to read a profit and loss statement', faded: 'line by line',
    lead: 'A profit and loss statement shows what a business earned and spent over a period, and what was left. Here is how to read one, and how to tell when something in it is wrong.',
    minutes: 6, service: '/services/monthly-reports/',
    ask: ['Want reports like this every month?', 'We keep the books of businesses{{inCountry}} in QuickBooks Online and prepare a profit and loss statement and a balance sheet after every close.'],
    cover: sheet('Profit and loss', 'Example company, full year', ['', '2025', '2024'], ({ m, t }) => {
      const year = (income, cost, overheads) => { const [i, c, o] = [m(income), m(cost), m(overheads)]; return [i, c, i - c, o, i - c - o]; };
      const [now, before] = [year(486200, 171400, 198300), year(421700, 158900, 187600)];
      return [[t.income, now[0], before[0]], [t.cost, -now[1], -before[1]], T(t.gross, now[2], before[2]), [t.overheads, -now[3], -before[3]], T(t.net, now[4], before[4])];
    }),
    sections: [
      {
        h: 'What a profit and loss statement shows', short: 'What it shows',
        body: [
          'A profit and loss statement shows what a business earned and what it spent over a period of time: a month, a quarter or a year. What is left at the bottom is the profit, or the loss.',
          'You will also see it called an income statement or simply a P&L. All three names mean the same report.',
          'It always covers a period, never a single day. That is the main difference from a [balance sheet](/guides/how-to-read-a-balance-sheet/), which shows where the business stands on one date.',
        ],
      },
      {
        h: 'The five lines that matter', short: 'The five lines',
        body: [
          'Every profit and loss statement has the same skeleton, however long it is. The example above shows it for two years.',
          [
            '**{{terms.income}}**: everything you invoiced or sold in the period, before any costs.',
            '**{{terms.cost}}**: what it cost you directly to deliver those sales, such as goods, materials or freelancers working on client projects.',
            '**{{terms.gross}}**: {{lower.income}} minus {{lower.cost}}. It shows what your sales leave over before the business itself is paid for.',
            '**{{terms.overheads}}**: the costs of running the business whether you sell or not, such as rent, software, insurance and office salaries.',
            '**{{terms.net}}**: what is left after everything. This is the result of the period.',
          ],
        ],
      },
      {
        h: 'Read it from top to bottom', short: 'Top to bottom',
        body: [
          'Reading a profit and loss statement means asking one question per line.',
          { steps: [
            'Is {{lower.income}} what you expected? If a month looks too low, an invoice may be missing. If it looks too high, something may have been recorded twice.',
            'Does {{lower.cost}} move with your sales? If you sell more, it should rise too. If it does not, costs are probably sitting in the wrong category.',
            'How much of every sale is left as {{lower.gross}}? In the example it is about 65%. This share, the gross margin, should stay fairly stable from month to month.',
            'Which lines in {{lower.overheads}} changed? Look for costs that jumped or appeared for the first time.',
            'Is the bottom line plausible? A result far better or worse than the business feels is a reason to check the books first.',
          ] },
        ],
      },
      {
        h: 'Compare, do not just read', short: 'Compare',
        body: [
          'A single profit and loss statement tells you little. It becomes useful when you put two next to each other: this month and last month, or this year and the year before.',
          'In the example, {{lower.income}} grew from {{money 421700}} to {{money 486200}}, while {{lower.overheads}} grew more slowly. That is why the result rose faster than sales.',
          'Shares help more than amounts. If rent stays the same but sales fall, rent takes a larger share of every sale.',
        ],
      },
      {
        h: 'What it does not show', short: 'What it leaves out',
        body: [
          'Profit is not money in the bank. In most books, an invoice counts as income on the day you send it, not on the day the customer pays. Loan repayments, the purchase price of equipment and money the owners take out do not appear as costs at all.',
          'For that you need two more views: the [balance sheet](/guides/how-to-read-a-balance-sheet/) for what you own and owe, and your cash position. Our guide on [cash flow and profit](/guides/cash-flow-vs-profit/) explains why the two differ.',
        ],
      },
      {
        h: 'Mistakes that distort the result', short: 'Common mistakes',
        body: [
          [
            '**Tax you collect counted as income.** {{taxCap}} you charge customers is not yours. It belongs in its own account.',
            '**Loan repayments shown as costs.** Only the interest is a cost. The repayment itself reduces a debt.',
            '**Owner withdrawals shown as costs.** Money the owners take out of the business, other than a salary, is not an expense.',
            '**Transactions left uncategorised.** Whatever sits in a holding account is missing from the line where it belongs.',
            '**Private spending in the business account.** It inflates costs and has to be taken out again. See [separating business and personal finances](/guides/separating-business-and-personal-finances/).',
          ],
        ],
      },
    ],
    faq: [
      ['Is a profit and loss statement the same as an income statement?', 'Yes. Income statement, profit and loss statement and P&L are three names for the same report.'],
      ['How often should I look at my profit and loss statement?', 'Every month, once the month is closed. That is often enough to react and rare enough to see real changes.'],
      ['Why is my profit high but my bank balance low?', 'Because profit and cash are measured differently. Unpaid invoices, loan repayments, equipment and owner withdrawals all move one without the other. See [cash flow vs profit](/guides/cash-flow-vs-profit/).'],
      ['What is a good profit margin?', 'That depends on the industry and the business model. More useful than a benchmark is your own margin over time: is it stable, rising or falling?'],
    ],
    related: ['/guides/how-to-read-a-balance-sheet/', '/guides/cash-flow-vs-profit/', '/guides/cash-vs-accrual-accounting/'],
  }),

  guide('how-to-read-a-balance-sheet', {
    nav: 'How to read a balance sheet',
    card: 'What a business owns, what it owes and what is left for the owners.',
    title: 'How to read a balance sheet, step by step',
    description: 'How to read a balance sheet: assets, liabilities and equity in plain words, with an example and five checks for small businesses{{inCountry}}.',
    h1: 'How to read a balance sheet', faded: 'in plain words',
    lead: 'A balance sheet shows what a business owns, what it owes and what is left for its owners on one particular day. Here is how to read it and how to tell whether it can be trusted.',
    minutes: 6, service: '/services/monthly-reports/',
    ask: ['Want a balance sheet you can rely on?', 'We keep the books of businesses{{inCountry}} in QuickBooks Online and check every balance before a month is closed.'],
    cover: sheet('Balance sheet', 'Example company, end of 2025', ['', 'Amount'], ({ m, t }) => {
      const [bank, receivable, equipment, payable, tax, loan] = [m(48890), m(21400), m(9600), m(8300), m(4100), m(15000)];
      const [assets, liabilities] = [bank + receivable + equipment, payable + tax + loan];
      return [['Bank accounts', bank], [t.receivable, receivable], ['Equipment', equipment], T('Total assets', assets), [t.payable, payable], [t.taxAccount, tax], ['Loan', loan], T('Total liabilities', liabilities), T('Equity', assets - liabilities)];
    }),
    sections: [
      {
        h: 'What a balance sheet shows', short: 'What it shows',
        body: [
          'A balance sheet is a snapshot. It lists what the business owns, what it owes and what is left over for the owners, all on one date, usually the last day of a month or a year.',
          'The [profit and loss statement](/guides/how-to-read-a-profit-and-loss-statement/) tells you how a period went. The balance sheet tells you where you stand at the end of it.',
        ],
      },
      {
        h: 'One equation holds it together', short: 'The equation',
        body: [
          'Everything on a balance sheet follows one rule:',
          { title: 'The balance sheet equation', box: 'Assets = liabilities + equity' },
          'Whatever the business owns was paid for either with money it owes to someone or with money that belongs to the owners. That is why both sides always add up to the same amount, and why the report is called a balance sheet.',
          'In the example above, the business owns more than it owes. The difference is the equity.',
        ],
      },
      {
        h: 'Assets: what the business owns', short: 'Assets',
        body: [
          [
            '**Bank accounts**: the balances on the date of the report. They must match the bank statements.',
            '**{{terms.receivable}}**: invoices you have sent that customers have not paid yet.',
            '**Goods for sale**: what you hold in {{terms.stock}}, valued at what it cost you.',
            '**Equipment**: machines, computers, vehicles and other things you use for more than a year. Their value is reduced over time, which is called depreciation.',
          ],
          'Assets are usually listed in the order in which they turn into money: bank first, equipment last.',
        ],
      },
      {
        h: 'Liabilities: what the business owes', short: 'Liabilities',
        body: [
          [
            '**{{terms.payable}}**: bills from suppliers you have not paid yet.',
            '**Tax owed**: {{tax}} you have collected, and other taxes that are due but not paid.',
            '**Loans**: what is still open on the date of the report, not the original amount.',
            '**Money received in advance**: deposits and prepayments for work you have not delivered yet.',
          ],
        ],
      },
      {
        h: 'Equity: what is left for the owners', short: 'Equity',
        body: [
          'Equity is the difference between assets and liabilities. It consists of what the owners paid in, plus the profits the business has kept, minus what the owners have taken out.',
          'Equity is not cash. A business can have high equity and an empty bank account, for example when its money is tied up in equipment or unpaid invoices.',
        ],
      },
      {
        h: 'Five checks that show whether it is right', short: 'Five checks',
        body: [
          'A balance sheet always balances, even when the books are wrong. The software makes sure of that. These checks tell you more:',
          { steps: [
            'Do the bank balances match the statements for that date? If not, the accounts were not reconciled.',
            'Do you recognise the open invoices? Customers who paid long ago should not appear under {{lower.receivable}}.',
            'Is any balance negative that cannot be? A bank account without an overdraft or a negative amount under {{lower.payable}} points to entries in the wrong place.',
            'Does the tax owed look like one period of tax? A balance that only ever grows means payments were recorded somewhere else.',
            'Does equity change by the profit of the period, apart from money the owners put in or took out? If not, something bypassed the profit and loss statement.',
          ] },
          'If one of these fails, the profit and loss statement is probably wrong too. For the first check, see [what is bank reconciliation](/guides/what-is-bank-reconciliation/).',
        ],
      },
    ],
    faq: [
      ['Why does a balance sheet always balance?', 'Because every entry in the books has two sides of the same amount. Assets can only grow if a liability or equity grows with them. See [debits and credits explained](/guides/debits-and-credits-explained/).'],
      ['What is the difference between a balance sheet and a profit and loss statement?', 'The profit and loss statement covers a period and shows income and costs. The balance sheet covers one day and shows what the business owns and owes.'],
      ['Can equity be negative?', 'Yes. It means the business owes more than it owns, usually after losses or large withdrawals. That is a reason to talk to your {{adviser}}.'],
      ['How often should I look at the balance sheet?', 'With every monthly close, together with the profit and loss statement.'],
    ],
    related: ['/guides/how-to-read-a-profit-and-loss-statement/', '/guides/cash-flow-vs-profit/', '/guides/debits-and-credits-explained/'],
  }),

  guide('cash-flow-vs-profit', {
    nav: 'Cash flow vs profit',
    card: 'Why a profitable business can run short of money, and how to see it coming.',
    title: 'Cash flow vs profit: the difference',
    description: 'Profit and cash flow are not the same. Why a profitable business{{inCountry}} can run short of money, shown step by step with an example.',
    h1: 'Cash flow vs profit', faded: 'why the bank balance tells a different story',
    lead: 'Profit is what is left of your sales after costs. Cash flow is what actually moved through the bank. A business needs both, and they rarely match.',
    minutes: 5, service: '/services/accounts-receivable-and-payable/',
    cover: sheet('From profit to cash', 'Example company, one month', ['', 'Amount'], ({ m }) => {
      const [profit, unpaid, equipment, loan, bills] = [m(12400), m(6800), m(4500), m(1500), m(2100)];
      return [['Profit for the month', profit], ['Invoices customers have not paid yet', -unpaid], ['Equipment bought', -equipment], ['Loan repayment', -loan], ['Bills not paid yet', bills], T('Change in the bank balance', profit - unpaid - equipment - loan + bills)];
    }),
    sections: [
      {
        h: 'The short answer',
        body: [
          'Profit measures whether your business model works: do your sales bring in more than they cost? Cash flow measures whether you can pay your bills: is there money in the account when it is needed?',
          'A business can be profitable and still run out of money. It can also have a full account and be losing money. That is why you need to look at both.',
        ],
      },
      {
        h: 'Why profit and cash differ', short: 'Why they differ',
        body: [
          'Most differences come down to timing, or to payments that are not costs.',
          [
            '**Customers pay later.** An invoice counts as income when you send it. The money arrives weeks later, or not at all.',
            '**You pay suppliers later.** A bill counts as a cost when it arrives, even if you pay it next month.',
            '**Equipment.** A machine or a laptop is paid for at once, but its cost is spread over the years you use it.',
            '**Loans.** Receiving a loan is not income, and repaying it is not a cost. Only the interest is.',
            '**Goods you hold.** Goods you buy for {{terms.stock}} cost money now, but become a cost in the books only when you sell them.',
            '**Tax you collect.** {{taxCap}} from customers sits in your account until you pay it over. It was never income.',
            '**Owner withdrawals.** Money the owners take out reduces the bank balance, not the profit.',
          ],
        ],
      },
      {
        h: 'An example month', short: 'An example',
        body: [
          'The example above starts with a profit of {{money 12400}} and ends with only {{money 1700}} more in the bank.',
          'Nothing went wrong in this month. Customers simply have not paid yet, a piece of equipment was bought and a loan instalment was due. But if next month looks the same, the account will be empty long before the profit disappears.',
        ],
      },
      {
        h: 'How to see cash coming', short: 'See cash coming',
        body: [
          'You do not need a complex forecast to avoid surprises. Three lists from your books are enough:',
          [
            '**Open invoices**: who owes you money and when it is due. See [how to read an ageing report](/guides/accounts-receivable-aging-report/).',
            '**Open bills**: what you have to pay in the coming weeks.',
            '**Fixed payments**: rent, salaries, loan instalments and tax that leave the account on known dates.',
          ],
          'Put the three next to today’s bank balance and you see the next weeks fairly well. This only works if the lists are current, which is one reason to [close the books every month](/guides/month-end-close-checklist/).',
        ],
      },
      {
        h: 'Which one matters more',
        body: [
          'In the short term, cash. A business closes when it cannot pay, not when it reports a loss. In the long term, profit. No amount of careful cash management saves a business that loses money on every sale.',
          'Look at the profit and loss statement to judge the business, and at cash to plan the coming weeks.',
        ],
      },
    ],
    faq: [
      ['Can a profitable business run out of money?', 'Yes. If customers pay late and bills are due earlier, a business can run out of money while its profit and loss statement shows a profit.'],
      ['Is cash flow the same as the bank balance?', 'Not quite. The bank balance is a level on one day. Cash flow is the change in that level over a period: what came in minus what went out.'],
      ['What is a cash flow statement?', 'A report that explains the change in the bank balance over a period, sorted into day-to-day business, investments and financing.'],
      ['How can I improve cash flow without earning more?', 'Send invoices sooner, follow up on overdue ones and agree payment dates with suppliers that fit your own income. None of this changes profit, but all of it changes the bank balance.'],
    ],
    related: ['/guides/how-to-read-a-profit-and-loss-statement/', '/guides/accounts-receivable-aging-report/', '/guides/cash-vs-accrual-accounting/'],
  }),

  guide('cash-vs-accrual-accounting', {
    nav: 'Cash vs accrual accounting',
    card: 'Two ways to decide in which month income and costs count.',
    title: 'Cash vs accrual accounting explained',
    description: 'Cash basis and accrual basis compared for businesses{{inCountry}}: when income and costs count, with examples and what it means for your reports.',
    h1: 'Cash vs accrual accounting', faded: 'when does a sale count?',
    lead: 'Cash basis and accrual basis are two ways to decide in which month income and costs appear in your books. The choice changes what your reports show.',
    minutes: 5,
    cover: sheet('The same events, two methods', 'When each one appears in the books', ['Event', 'Cash basis', 'Accrual basis'], [
      ['Invoice sent in March, paid in April', 'Income in April', 'Income in March'],
      ['Bill received in March, paid in May', 'Cost in May', 'Cost in March'],
      ['Insurance for the year, paid in January', 'Cost in January', 'Spread over 12 months'],
      ['Deposit received for work in June', 'Income when received', 'Income in June'],
    ], false),
    sections: [
      {
        h: 'Two ways to count',
        body: [
          'Every set of books has to answer one question: when does a sale count as income, and when does a cost count as a cost? There are two answers.',
          'On a **cash basis**, things count when money moves. On an **accrual basis**, they count when they are earned or owed, whether or not money has moved.',
        ],
      },
      {
        h: 'Cash basis',
        body: [
          'Income is recorded on the day the customer pays. Costs are recorded on the day you pay. The profit and loss statement follows the bank account closely.',
          ['Simple to keep and easy to understand', 'Shows roughly how much money came in and went out', 'Months can look very different, depending on when customers happen to pay', 'Does not show what customers still owe you or what you owe suppliers'],
        ],
      },
      {
        h: 'Accrual basis',
        body: [
          'Income is recorded when you send the invoice, and costs when the bill arrives. If a payment covers several months, such as annual insurance, the cost is spread over those months.',
          ['Each month shows what was really earned and used up in it', 'Open invoices and open bills are visible in the books', 'Months can be compared with each other', 'Profit and bank balance drift apart, so cash has to be watched separately'],
        ],
      },
      {
        h: 'An example',
        body: [
          'A consultant finishes a project in March and sends an invoice for {{money 8000}}. The customer pays in April. In March the consultant also receives a bill for {{money 1200}} and pays it in May.',
          'On a cash basis, March shows nothing, April shows income of {{money 8000}} and May shows a cost of {{money 1200}}. On an accrual basis, March shows both: income of {{money 8000}}, a cost of {{money 1200}} and a result of {{money 6800}}.',
          'The work was done in March. Only the accrual view says so.',
        ],
      },
      {
        h: 'Which method gives the better picture', short: 'The better picture',
        body: [
          'For running a business, accrual. It matches income with the costs that produced it, which is what you need to judge margins and compare months. Its weakness is cash: you have to look at the bank balance and open invoices separately. Our guide on [cash flow and profit](/guides/cash-flow-vs-profit/) covers that.',
          'QuickBooks Online can show the same report on either basis, so books kept on an accrual basis still give you the cash view.',
        ],
      },
      {
        h: 'Which method you have to use', short: 'What you have to use',
        body: [
          'Which method you may or must use for tax and for official accounts depends on your country, your legal form and the size of the business. That is a question for your {{adviser}}. We set up the books the way they decide.',
        ],
      },
    ],
    faq: [
      ['Is accrual accounting harder than cash accounting?', 'It needs more discipline: invoices and bills have to be recorded when they arise, not when they are paid. Accounting software does most of this if it is used consistently.'],
      ['Can I switch from cash to accrual?', 'In the books, yes. Whether and when you may switch for tax purposes is a question for your {{adviser}}.'],
      ['What are accruals and prepayments?', 'An accrual is a cost that belongs to this period but has not been billed yet. A prepayment is something you paid now that belongs to a later period. Both exist only in accrual accounting.'],
      ['Which method does QuickBooks Online use?', 'Both. You choose a default, and most reports can be switched between cash and accrual basis.'],
    ],
    related: ['/guides/cash-flow-vs-profit/', '/guides/how-to-read-a-profit-and-loss-statement/', '/guides/month-end-close-checklist/'],
  }),

  guide('what-is-bank-reconciliation', {
    nav: 'What is bank reconciliation?',
    card: 'The monthly check that proves your books match the bank.',
    title: 'What is bank reconciliation? With example',
    description: 'Bank reconciliation explained for businesses{{inCountry}}: why a bank feed does not replace it, how it works step by step and what causes a difference.',
    h1: 'What is bank reconciliation?', faded: 'A plain explanation with an example',
    lead: 'Bank reconciliation means comparing the bank account in your books with the statement from your bank, line by line, until both show the same balance.',
    minutes: 6, service: '/services/bank-reconciliation/',
    ask: ['Would you rather not reconcile yourself?', 'We reconcile every bank and card account of our clients{{inCountry}} each month, before the month is closed.'],
    cover: sheet('Bank reconciliation', 'Example company, November 2026', ['', 'Amount'], ({ m }) => {
      const [bank, out, inn] = [m(48210), m(1940), m(620)];
      return [['Balance on the bank statement', bank], ['Payments not yet cleared', -out], ['Deposits not yet cleared', inn], T('Balance in the books', bank - out + inn), T('Difference', 0)];
    }),
    sections: [
      {
        h: 'What bank reconciliation means', short: 'What it means',
        body: [
          'Your books contain a record of every bank account. The bank keeps its own record: the statement. Bank reconciliation compares the two for a period, usually a month, and explains every difference.',
          'When it is done, you know two things: every transaction on the statement is in the books, and nothing is in the books that never happened at the bank.',
        ],
      },
      {
        h: 'Why a bank feed is not enough', short: 'Bank feeds',
        body: [
          'Accounting software imports transactions from the bank automatically. It is tempting to think that this makes reconciliation unnecessary. It does not.',
          [
            'Feeds sometimes skip days or import the same transactions twice.',
            'An imported line can be accepted with the wrong amount, date or account.',
            'Entries made by hand, such as a cheque you wrote or a transfer you recorded, may never show up at the bank.',
            'A feed only delivers transactions. It never checks the closing balance.',
          ],
          'Reconciliation is that check. It compares the balance, not only the lines.',
        ],
      },
      {
        h: 'How it is done, step by step', short: 'Step by step',
        body: [
          { steps: [
            'Take the statement for the month and note its closing balance and date.',
            'Go through the statement line by line and mark each matching entry in the books.',
            'Record what is on the statement but missing in the books, for example bank fees or interest.',
            'Look at what is in the books but not on the statement. Either it has not cleared yet, or it is a mistake.',
            'Compare the balances. The statement balance, adjusted for items that have not cleared, must equal the balance in the books.',
          ] },
          'In QuickBooks Online this is done in the reconcile screen: you enter the closing balance and date of the statement, then mark transactions until the difference shows zero.',
        ],
      },
      {
        h: 'Why the balances differ', short: 'Why balances differ',
        body: [
          'There are only a few possible reasons, and each has its own fix.',
          [
            '**Timing.** A payment was recorded in the books but has not left the bank yet. Nothing to fix; it clears next month.',
            '**Missing entries.** Fees, interest or an automatic payment never made it into the books. Record them.',
            '**Duplicates.** The same transaction is in the books twice, often once from the feed and once by hand. Remove one.',
            '**Wrong amounts.** Two digits swapped, or a payment recorded before fees instead of after. Correct the entry.',
            '**Wrong account.** A transaction was recorded in a different bank account in the books. Move it.',
          ],
        ],
      },
      {
        h: 'The example above, explained', short: 'The example',
        body: [
          'The statement shows {{money 48210}}. Payments of {{money 1940}} were recorded in the books but have not cleared, and a deposit of {{money 620}} is still on its way. Adjusted for both, the statement agrees with the books.',
          'The difference is zero, so the month is reconciled. If it were not, the month would stay open until every item is explained.',
        ],
      },
      {
        h: 'How often to reconcile', short: 'How often',
        body: [
          'Every month, for every account: bank accounts, credit cards, payment providers and loans. A month that is not reconciled cannot be closed, because nobody knows whether its figures are complete. See our [month-end close checklist](/guides/month-end-close-checklist/).',
          'The longer you wait, the harder it gets. Finding one missing entry among a month of transactions takes minutes. Among a year of them, it takes days.',
        ],
      },
    ],
    faq: [
      ['What is the purpose of bank reconciliation?', 'To prove that the books are complete and correct for the period: every transaction at the bank is recorded, and nothing is recorded that did not happen.'],
      ['How long does a bank reconciliation take?', 'For a tidy account with a working bank feed, not long. It takes longer when receipts are missing or earlier months were never reconciled.'],
      ['What if I cannot find the difference?', 'Start from the last month that was reconciled and work forward month by month. Look for duplicates, for an amount that is exactly the difference and for one that is half of it, which points to an entry on the wrong side.'],
      ['Do credit cards need to be reconciled too?', 'Yes. A card account is reconciled against the card statement in the same way as a bank account.'],
    ],
    related: ['/guides/month-end-close-checklist/', '/guides/how-to-clean-up-quickbooks-online/', '/guides/how-to-read-a-balance-sheet/'],
  }),

  guide('month-end-close-checklist', {
    nav: 'Month-end close checklist',
    card: 'Ten steps to close a month so that its numbers can be trusted.',
    title: 'Month-end close checklist for your books',
    description: 'A month-end close checklist in ten steps for businesses{{inCountry}}: collect documents, reconcile accounts, review the reports, lock the month.',
    h1: 'Month-end close checklist', faded: 'ten steps to numbers you can trust',
    lead: 'Closing a month means making sure that everything in it is recorded, checked and then locked. This is the routine, step by step.',
    minutes: 6, service: '/services/month-end-close/',
    ask: ['Would you rather have the month closed for you?', 'We close the books of businesses{{inCountry}} in QuickBooks Online every month, with the same checks each time.'],
    cover: sheet('Month-end close', 'The checklist in short', ['Step', 'Done when'], [
      ['Documents collected', 'Statements and receipts are in'],
      ['Transactions recorded', 'Nothing is left in the bank feed'],
      ['Accounts reconciled', 'Every difference is zero'],
      ['Open items reviewed', 'The lists match reality'],
      ['Reports reviewed', 'Every change is explained'],
      T('Month locked', 'Closing date set'),
    ], false),
    sections: [
      {
        h: 'Why close every month', short: 'Why close',
        body: [
          'Until a month is closed, its numbers can still change. A report you read today may say something else next week. Closing fixes the figures and gives you a base to compare against.',
          'It also makes the year-end easy. If twelve months were checked one by one, the year needs little more than a final review.',
        ],
      },
      {
        h: 'Before you start',
        body: [
          'The close goes quickly when everything is on the table. You need:',
          ['Statements for every bank, card and payment provider account', 'Receipts and supplier bills for the month', 'Invoices you sent, if they are not created in your accounting software', 'Payroll reports from your payroll provider, if you have employees', 'Loan statements, if a loan changed'],
        ],
      },
      {
        h: 'The checklist',
        body: [
          { steps: [
            '**Record everything.** Work through the bank feed until no transaction is left waiting.',
            '**Match receipts.** Attach the receipt or bill to each payment. List the ones that are missing and ask for them.',
            '**Reconcile every account.** Bank, cards, payment providers, loans. Each difference has to be zero. See [what is bank reconciliation](/guides/what-is-bank-reconciliation/).',
            '**Clear the holding accounts.** Nothing should stay in uncategorised income, uncategorised expenses or a suspense account.',
            '**Review open invoices.** Close the ones that were paid and note the ones that are overdue.',
            '**Review open bills.** Check that each one is really unpaid and not recorded twice.',
            '**Check {{tax}}.** The tax recorded on sales and purchases should be plausible for the month.',
            '**Record month-end entries.** Costs that belong to the month but have not been billed, and payments that belong to later months.',
            '**Read the reports.** Compare the profit and loss statement and the balance sheet with last month. Explain every large change.',
            '**Lock the month.** Set the closing date, so that nothing in the month can be changed by accident.',
          ] },
        ],
      },
      {
        h: 'Reading the reports before you lock', short: 'Reading the reports',
        body: [
          'Step nine is where most mistakes are found. You do not need to check every transaction, only the things that stand out:',
          ['A cost that is much higher or lower than last month', 'A category that is suddenly empty', 'Income without matching costs, or the other way round', 'Balances on the balance sheet that cannot be negative but are'],
          'If you can explain a change, it is fine. If you cannot, look at the transactions behind it before you close. Our guides on the [profit and loss statement](/guides/how-to-read-a-profit-and-loss-statement/) and the [balance sheet](/guides/how-to-read-a-balance-sheet/) show what to look for.',
        ],
      },
      {
        h: 'Locking the month in QuickBooks Online', short: 'Locking the month',
        body: [
          'QuickBooks Online has a setting for this, called closing the books. You enter a closing date, and from then on the software warns before anyone changes a transaction on or before that date. You can also require a password for such changes.',
          'If something has to be corrected later, reopen the month on purpose, make the change and close it again.',
        ],
      },
      {
        h: 'Why a close drags on', short: 'Why a close drags',
        body: [
          [
            '**Missing documents.** One statement or a handful of receipts hold up the whole month.',
            '**Unanswered questions.** Transactions nobody can explain stay open.',
            '**Earlier months were never closed.** Mistakes from before keep showing up.',
            '**No fixed date.** Without a deadline, the close always loses against daily business.',
          ],
          'The fix is routine: the same steps, in the same order, by the same date each month.',
        ],
      },
    ],
    faq: [
      ['What is a month-end close?', 'The routine of recording, checking and locking a month in the books, so that its figures are complete and no longer change.'],
      ['How long should a month-end close take?', 'That depends on the number of accounts and transactions and on how quickly documents are available. With a fixed routine it gets shorter every month.'],
      ['Do small businesses need a month-end close?', 'Yes, in a simple form. Even with few transactions, reconciling the bank and reading the reports once a month catches mistakes while they are still small.'],
      ['What is the difference between a month-end and a year-end close?', 'The steps are the same. At year-end there are a few more: a count of goods, a list of equipment bought and the entries your {{adviser}} asks for. See our [year-end checklist](/guides/year-end-checklist-for-your-books/).'],
    ],
    related: ['/guides/what-is-bank-reconciliation/', '/guides/year-end-checklist-for-your-books/', '/guides/how-to-clean-up-quickbooks-online/'],
  }),

  guide('chart-of-accounts-explained', {
    nav: 'Chart of accounts explained',
    card: 'The list of categories behind every report, and how to set it up well.',
    title: 'Chart of accounts explained, with examples',
    description: 'What a chart of accounts is: the five types of accounts, an example for a small business{{inCountry}} and the mistakes that blur reports.',
    h1: 'Chart of accounts explained', faded: 'the categories behind every report',
    lead: 'The chart of accounts is the list of categories your books sort every transaction into. It decides what your reports can show, so it is worth setting up with care.',
    minutes: 6, service: '/services/quickbooks-online-setup/',
    ask: ['Want a chart of accounts that fits your business?', 'We set up QuickBooks Online for businesses{{inCountry}} around how they earn and spend, together with you on a call.'],
    cover: sheet('Chart of accounts', 'Example service business, excerpt', ['Account', 'Type', 'Shows up in'], ({ t }) => [
      ['Business bank account', 'Asset', 'Balance sheet'],
      [t.receivable, 'Asset', 'Balance sheet'],
      [t.payable, 'Liability', 'Balance sheet'],
      ['Retained earnings', 'Equity', 'Balance sheet'],
      ['Sales', 'Income', 'Profit and loss'],
      ['Software subscriptions', 'Expense', 'Profit and loss'],
    ], false),
    sections: [
      {
        h: 'What a chart of accounts is', short: 'What it is',
        body: [
          'Every transaction in your books is sorted into an account. An account here is not a bank account but a category: sales, rent, software, equipment. The complete list of these categories is the chart of accounts.',
          'Reports are built from it. A profit and loss statement can only show a line for advertising if there is an advertising account and the right transactions are in it.',
        ],
      },
      {
        h: 'The five types of accounts', short: 'Five types',
        body: [
          'Every account belongs to one of five types. The type decides on which report the account appears.',
          [
            '**Assets**: what the business owns, such as bank accounts, unpaid customer invoices and equipment.',
            '**Liabilities**: what it owes, such as supplier bills, tax and loans.',
            '**Equity**: what belongs to the owners.',
            '**Income**: what the business earns from its sales.',
            '**Expenses**: what it spends to operate.',
          ],
          'Assets, liabilities and equity make up the [balance sheet](/guides/how-to-read-a-balance-sheet/). Income and expenses make up the [profit and loss statement](/guides/how-to-read-a-profit-and-loss-statement/).',
        ],
      },
      {
        h: 'How detailed it should be', short: 'How much detail',
        body: [
          'As few accounts as possible, as many as you need. Each account should answer a question you actually ask. If you never look at postage on its own, it does not need its own account.',
          'A small service business often works well with a few dozen accounts. More detail is better handled with other tools: customers, projects, classes or locations in QuickBooks Online split the same accounts by another dimension, without making the list longer.',
        ],
      },
      {
        h: 'Rules for a chart that lasts', short: 'Rules',
        body: [
          [
            '**Name accounts so anyone understands them.** “Software subscriptions” is clear. “Other costs 2” is not.',
            '**One purpose per account.** If two accounts could take the same transaction, one of them is not needed.',
            '**Separate what you want to see.** Payment fees apart from sales, direct costs apart from running costs.',
            '**Keep it stable.** Reports can only be compared across months if the accounts stay the same.',
            '**Agree it with your {{adviser}}.** They may need certain accounts for the tax return.',
          ],
        ],
      },
      {
        h: 'Mistakes we see often', short: 'Common mistakes',
        body: [
          [
            '**An account per supplier or customer.** That is what the supplier and customer lists are for.',
            '**A large “miscellaneous” account.** If it is one of your biggest lines, the categories do not fit.',
            '**Tax collected in an income account.** It makes sales look higher than they are.',
            '**Owner spending in expense accounts.** Private costs belong in an owner account. See [separating business and personal finances](/guides/separating-business-and-personal-finances/).',
            '**Duplicates.** “Advertising” and “Marketing” both in use, with no rule for which is which.',
          ],
        ],
      },
      {
        h: 'The chart of accounts in QuickBooks Online', short: 'In QuickBooks Online',
        body: [
          'QuickBooks Online creates a default chart of accounts when you set up a company. It is a starting point, not a finished setup. Accounts you do not need can be made inactive, and new ones are added with a type that decides where they appear in reports.',
          'Changing the chart later is possible, but moving old transactions between accounts takes time. It is cheaper to get it right at the start. That is part of our [QuickBooks Online setup](/services/quickbooks-online-setup/).',
        ],
      },
    ],
    faq: [
      ['How many accounts should a chart of accounts have?', 'Enough to answer the questions you ask about your business, and no more. For many small businesses that is a few dozen.'],
      ['Can I change my chart of accounts later?', 'Yes. You can add, rename and merge accounts. Do it at the start of a period if you can, so reports stay comparable.'],
      ['Do account numbers matter?', 'They are optional. Numbers help in larger charts to keep accounts in a fixed order; small businesses often work with names only.'],
      ['Is the chart of accounts the same in every country?', 'The five types are the same everywhere. Some countries prescribe or recommend a standard chart; your {{adviser}} knows what applies to you.'],
    ],
    related: ['/guides/how-to-read-a-profit-and-loss-statement/', '/guides/debits-and-credits-explained/', '/guides/bookkeeping-for-a-new-company/'],
  }),

  guide('how-to-clean-up-quickbooks-online', {
    nav: 'Cleaning up QuickBooks Online',
    card: 'Six steps from a messy file back to books you can rely on.',
    title: 'How to clean up QuickBooks Online',
    description: 'How to clean up a messy QuickBooks Online file{{inCountry}} in six steps: reconcile the bank, clear the feed, fix categories, check the balance sheet.',
    h1: 'How to clean up QuickBooks Online', faded: 'six steps back to reliable books',
    lead: 'A QuickBooks Online file rarely breaks in one day. It drifts: a few skipped reconciliations, a growing pile of uncategorised transactions. This is the order in which to put such a file right.',
    minutes: 7, service: '/services/quickbooks-cleanup/',
    ask: ['Would you rather have it cleaned up for you?', 'We review the file first and tell you what is wrong, what it takes to fix and what we need from you.'],
    cover: sheet('Cleanup plan', 'In this order', ['Step', 'What gets fixed'], [
      ['Reconcile', 'Bank and card balances'],
      ['Bank feed', 'Transactions waiting for review'],
      ['Holding accounts', 'Uncategorised income and expenses'],
      ['Open items', 'Invoices and bills that are long paid'],
      ['Balance sheet', 'Balances that cannot be right'],
      T('Lock', 'The months that are clean'),
    ], false),
    sections: [
      {
        h: 'Signs that a file needs a cleanup', short: 'Signs',
        body: [
          ['The bank balance in QuickBooks does not match the bank statement', 'Hundreds of transactions are waiting in the bank feed', 'Customers appear to owe money they paid long ago', 'Accounts for uncategorised income or uncategorised expenses have large balances', 'The balance sheet shows negative amounts where none can be', 'Your {{adviser}} sends back long lists of questions every year'],
        ],
      },
      {
        h: 'Before you start',
        body: [
          'Save the profit and loss statement and the balance sheet as they are now, for every year you are going to touch. You will want to see later what changed.',
          'If a tax return was already filed for a year, talk to your {{adviser}} before you change anything in it. The books and the filed figures should still agree afterwards, or the difference should be known.',
          'Then work in the order below. Each step makes the next one easier.',
        ],
      },
      {
        h: 'Step 1: reconcile the bank accounts', short: '1. Reconcile',
        body: [
          'Find the last month in which the bank account in QuickBooks matched the statement. Start with the month after it and reconcile forward, one month at a time, for every bank and card account.',
          'This is the foundation. Until the bank is right, you cannot tell which other entries are missing, duplicated or wrong. Our guide explains [how bank reconciliation works](/guides/what-is-bank-reconciliation/).',
        ],
      },
      {
        h: 'Step 2: clear the bank feed', short: '2. Clear the feed',
        body: [
          'Work through the transactions waiting for review. For each one there are only three possibilities:',
          ['It is already in the books: match it, do not add it again', 'It is missing: add it with the right category', 'It is a duplicate or does not belong to the business: exclude it'],
          'Adding instead of matching is the most common cause of duplicates. If an invoice or a bill exists for a payment, the payment has to be matched to it.',
        ],
      },
      {
        h: 'Step 3: empty the holding accounts', short: '3. Holding accounts',
        body: [
          'QuickBooks puts transactions it cannot place into accounts for uncategorised income and uncategorised expenses. Open each of them and move every transaction to where it belongs.',
          'If nobody remembers what a payment was for, look at the bank statement and the name of the supplier, then ask. Guessing only moves the problem.',
        ],
      },
      {
        h: 'Step 4: review open invoices and bills', short: '4. Open items',
        body: [
          'Run the lists of open invoices and open bills. Old items are usually not unpaid. The payment was recorded as new income or a new cost instead of being applied to the invoice or bill.',
          'Find the payment, link it to the open item and remove the duplicate income or cost. Also check the account in which QuickBooks holds payments that were received but not yet deposited. It should only contain money that is really on its way to the bank.',
        ],
      },
      {
        h: 'Step 5: read the balance sheet', short: '5. Balance sheet',
        body: [
          'Now go through the balance sheet line by line and ask whether each balance can be true.',
          ['Bank and card accounts match their statements', 'Open invoices and bills are real', 'The {{tax}} account looks like one period of tax, not years of it', 'Loan balances agree with the statement of the lender', 'The account for opening balances is empty or explained'],
          'Our guide to the [balance sheet](/guides/how-to-read-a-balance-sheet/) lists more checks.',
        ],
      },
      {
        h: 'Step 6: lock what is clean', short: '6. Lock',
        body: [
          'Set a closing date for the months you have cleaned, so they stay clean. From here on, close each month with a fixed routine. See our [month-end close checklist](/guides/month-end-close-checklist/).',
        ],
      },
      {
        h: 'When to start over instead', short: 'When to start over',
        body: [
          'Sometimes correcting an old file costs more than it is worth, for example when several years are affected and the documents are incomplete. Then it can be cheaper to draw a line: agree opening balances with your {{adviser}} for a start date and keep the books properly from there.',
          'If you would rather not do this alone, a [QuickBooks cleanup](/services/quickbooks-cleanup/) is part of our work.',
        ],
      },
    ],
    faq: [
      ['How long does a QuickBooks cleanup take?', 'That depends on how many months are affected, how many accounts there are and whether statements and receipts are available.'],
      ['Can I clean up QuickBooks Online myself?', 'Yes, if you have the time and understand how payments are matched to invoices and bills. The steps above are the same ones an accountant follows.'],
      ['Should I delete wrong transactions or correct them?', 'In open periods, correct or delete them so the books show what really happened. In periods that were already reported or filed, talk to your {{adviser}} first.'],
      ['What causes a messy QuickBooks file?', 'Usually skipped reconciliations, payments added instead of matched, and several people working without agreed rules.'],
    ],
    related: ['/guides/what-is-bank-reconciliation/', '/guides/month-end-close-checklist/', '/guides/moving-to-quickbooks-online/'],
  }),

  guide('debits-and-credits-explained', {
    nav: 'Debits and credits explained',
    card: 'The two sides of every entry, without the jargon.',
    title: 'Debits and credits explained simply',
    description: 'Debits and credits in plain words: which accounts grow on which side, with three everyday examples from a small business{{inCountry}}.',
    h1: 'Debits and credits explained', faded: 'the two sides of every entry',
    lead: 'Every transaction in your books is recorded twice: once as a debit and once as a credit. The idea is simpler than it sounds, and it is the reason a balance sheet balances.',
    minutes: 5,
    cover: sheet('Three everyday entries', 'Each one has two equal sides', ['What happened', 'Debit', 'Credit'], [
      ['You pay rent', 'Rent expense', 'Bank account'],
      ['You send an invoice', '{{terms.receivable}}', 'Sales'],
      ['The customer pays', 'Bank account', '{{terms.receivable}}'],
    ], false),
    sections: [
      {
        h: 'Every transaction has two sides', short: 'Two sides',
        body: [
          'When you pay rent, two things happen at once: your bank balance goes down and your rent costs go up. When a customer pays an invoice, the bank goes up and the amount the customer owes goes down. Bookkeeping records both sides, always with the same amount.',
          'This is called double-entry bookkeeping. One side of each entry is the debit, the other the credit.',
        ],
      },
      {
        h: 'What debit and credit mean', short: 'Debit and credit',
        body: [
          'Debit and credit are simply the names of the two sides: debit is the left, credit is the right. They do not mean good and bad, or plus and minus.',
          'Whether a debit makes an account bigger or smaller depends on the type of account:',
          sheet('Which side makes an account grow', 'By type of account', ['Type of account', 'Grows with a', 'Shrinks with a'], [
            ['Assets, such as the bank account', 'Debit', 'Credit'],
            ['Expenses', 'Debit', 'Credit'],
            ['Liabilities, such as a loan', 'Credit', 'Debit'],
            ['Equity', 'Credit', 'Debit'],
            ['Income', 'Credit', 'Debit'],
          ], false),
        ],
      },
      {
        h: 'Why your bank statement seems to say the opposite', short: 'The bank statement',
        body: [
          'On a bank statement, money coming in is called a credit. In your books, money coming into the bank account is a debit. Both are right.',
          'The statement is written from the point of view of the bank. To the bank, your balance is money it owes you, a liability. When you pay money in, the bank owes you more, and liabilities grow with a credit.',
        ],
      },
      {
        h: 'Three examples', short: 'Examples',
        body: [
          'The entries from the example above, in words:',
          [
            '**You pay rent of {{money 1500}}.** Debit rent expense, because costs grow. Credit the bank account, because an asset shrinks.',
            '**You send an invoice for {{money 4000}}.** Debit {{lower.receivable}}, because the customer now owes you. Credit sales, because income grows.',
            '**The customer pays.** Debit the bank account, because money arrived. Credit {{lower.receivable}}, because the customer no longer owes you. Income is not touched again: it was recorded when the invoice went out.',
          ],
        ],
      },
      {
        h: 'Why the books always balance', short: 'Why it balances',
        body: [
          'Because every entry has a debit and a credit of the same amount, the total of all debits always equals the total of all credits. That is why the [balance sheet](/guides/how-to-read-a-balance-sheet/) always balances.',
          'It also means that balancing proves little. An entry in the wrong account balances just as well as one in the right account. Checking the content, for example with a [bank reconciliation](/guides/what-is-bank-reconciliation/), is still needed.',
        ],
      },
      {
        h: 'Do you need to know this?', short: 'Do you need this?',
        body: [
          'For daily work, hardly. Accounting software hides debits and credits behind forms: you create an invoice or categorise a payment, and the software writes both sides. You meet them directly only in journal entries, which are mostly used for corrections and month-end entries.',
          'It helps to know the idea, though. It explains why a loan is not income, why paying an invoice does not create a second sale and why nothing in the books can simply disappear.',
        ],
      },
    ],
    faq: [
      ['Is a debit an increase or a decrease?', 'That depends on the account. Debits increase assets and expenses and decrease liabilities, equity and income.'],
      ['What is double-entry bookkeeping?', 'A system in which every transaction is recorded in two accounts with the same amount, once as a debit and once as a credit.'],
      ['Why is money in my bank account a debit?', 'Because the bank account is an asset in your books, and assets grow with a debit. The bank calls it a credit because, from its side, it owes you that money.'],
      ['What is a journal entry?', 'An entry in which the debit and credit sides are written out by hand, instead of being created by an invoice, a bill or a payment.'],
    ],
    related: ['/guides/how-to-read-a-balance-sheet/', '/guides/chart-of-accounts-explained/', '/guides/cash-vs-accrual-accounting/'],
  }),

  guide('accounts-receivable-aging-report', {
    nav: 'Reading an ageing report',
    card: 'Who owes you money, for how long, and what to do about it.',
    title: 'How to read a receivables ageing report',
    description: 'How to read an accounts receivable ageing report: what the columns mean and which customers to look at first, for businesses{{inCountry}}.',
    h1: 'How to read an accounts receivable ageing report', faded: 'who owes you, and since when',
    lead: 'An ageing report lists your unpaid invoices by how long they have been open. It is the fastest way to see who owes you money and where to follow up first.',
    minutes: 5, service: '/services/accounts-receivable-and-payable/',
    ask: ['Want this list to be right every month?', 'We match every payment to its invoice, so the list of open invoices of our clients{{inCountry}} shows what is really open.'],
    cover: sheet('Open invoices by age', 'Example company, end of November 2026', ['Customer', 'Not yet due', '1 to 30 days', 'Over 30 days', 'Total'], ({ m }) => {
      const rows = [['Customer A', 6200, 0, 0], ['Customer B', 3100, 2400, 0], ['Customer C', 0, 0, 1850], ['Customer D', 7850, 1200, 0]].map(([name, a, b, c]) => [name, m(a), m(b), m(c)]);
      const sum = (i) => rows.reduce((total, r) => total + r[i], 0);
      return [...rows.map((r) => [...r, r[1] + r[2] + r[3]]), T('Total', sum(1), sum(2), sum(3), sum(1) + sum(2) + sum(3))];
    }),
    sections: [
      {
        h: 'What an ageing report is', short: 'What it is',
        body: [
          R('An accounts receivable ageing report lists every customer who owes you money and sorts the open invoices into columns by age: not yet due, a little overdue, long overdue. The total is the amount on your balance sheet under {{lower.receivable}}.', {
            uk: 'An accounts receivable ageing report, often called an aged debtors report, lists every customer who owes you money and sorts the open invoices into columns by age: not yet due, a little overdue, long overdue. The total is the amount on your balance sheet under {{lower.receivable}}.',
          }),
          'There is a matching report for the other side, accounts payable ageing, which shows the bills you owe to suppliers.',
        ],
      },
      {
        h: 'How to read the columns', short: 'The columns',
        body: [
          [
            '**Not yet due**: invoices still inside their payment terms. Nothing to do.',
            '**1 to 30 days overdue**: often just slow payers or an invoice that went to the wrong person. A friendly reminder is usually enough.',
            '**Over 30 days overdue**: these need attention. The older an invoice gets, the less likely it is to be paid in full.',
          ],
          'Most software, including QuickBooks Online, offers more columns: 31 to 60, 61 to 90 and over 90 days. The idea stays the same.',
        ],
      },
      {
        h: 'What to look for',
        body: [
          [
            '**The oldest column first.** Start at the right and work towards the left.',
            '**Large single amounts.** One big overdue invoice matters more than ten small ones.',
            '**Customers who are always late.** A pattern is a reason to change the terms, for example to ask for a deposit.',
            '**How much depends on one customer.** If a large share of the total sits with one name, that is a risk.',
            '**Negative amounts.** A credit on a customer account usually means a payment was not matched to its invoice.',
          ],
        ],
      },
      {
        h: 'When the report is wrong', short: 'When it is wrong',
        body: [
          'An ageing report is only as good as the matching behind it. If customers appear who have paid, the payment was probably recorded as new income instead of being applied to the invoice. Then the invoice stays open, and income is counted twice.',
          'The fix is to link each payment to its invoice, every month. That is part of keeping [receivables and payables](/services/accounts-receivable-and-payable/) current.',
        ],
      },
      {
        h: 'What to do with it',
        body: [
          { steps: [
            'Run the report after every month-end close, when all payments are matched.',
            'Go through the overdue columns and decide for each invoice: remind, call or wait.',
            'Note what was agreed, so the next reminder does not start from zero.',
            'For invoices that will never be paid, ask your {{adviser}} how to write them off.',
          ] },
          'The report also feeds your cash planning: what is not yet due is the money you can expect in the coming weeks. See [cash flow vs profit](/guides/cash-flow-vs-profit/).',
        ],
      },
    ],
    faq: [
      ['What is accounts receivable ageing?', 'Sorting unpaid customer invoices by how long they have been open, usually in steps of 30 days.'],
      ['How often should I run an ageing report?', 'At least once a month, after the books are closed. Businesses with many invoices look at it weekly.'],
      ['What does a healthy ageing report look like?', 'Most of the total sits in the column for invoices not yet due, and little or nothing in the oldest column.'],
      ['What is the difference between receivable and payable ageing?', 'Receivable ageing shows what customers owe you. Payable ageing shows what you owe suppliers. Both use the same columns.'],
    ],
    related: ['/guides/cash-flow-vs-profit/', '/guides/how-to-read-a-balance-sheet/', '/guides/month-end-close-checklist/'],
  }),

  guide('multi-currency-bookkeeping-basics', {
    nav: 'Multi-currency bookkeeping',
    card: 'How invoices and bank accounts in other currencies are recorded.',
    title: 'Multi-currency bookkeeping basics',
    description: 'Multi-currency bookkeeping for businesses{{inCountry}}: home currency, exchange rates, gains and losses, and foreign bank accounts in plain words.',
    h1: 'Multi-currency bookkeeping basics', faded: 'one business, several currencies',
    lead: 'If you invoice or pay in more than one currency, your books have to translate everything into one. Here is how that works and where the differences come from.',
    minutes: 5, service: '/services/multi-entity-accounting/',
    cover: sheet('One invoice, two exchange rates', 'Invoice of EUR 10,000, in {{currencyName}}', ['', 'Amount'], ({ m }) => {
      const [invoiced, paid] = [m(10800), m(10650)];
      return [['Value on the invoice date', invoiced], ['Value on the payment date', paid], T('Exchange loss', paid - invoiced)];
    }),
    sections: [
      {
        h: 'Home currency and foreign currency', short: 'Home currency',
        body: [
          R('Every set of books has one home currency, and all reports are in it. For a US company that is usually US dollars, for a UK company pounds sterling and for a company in the UAE dirhams.', {
            us: 'Every set of books has one home currency, and all reports are in it. For a US company that is usually US dollars.',
            uk: 'Every set of books has one home currency, and all reports are in it. For a UK company that is usually pounds sterling.',
            uae: 'Every set of books has one home currency, and all reports are in it. For a company in the UAE that is usually UAE dirhams.',
          }),
          'Anything in another currency, whether an invoice, a bill or a bank account, is a foreign currency item. The books keep its original amount and also its value in the home currency.',
        ],
      },
      {
        h: 'What happens to a foreign currency invoice', short: 'A foreign invoice',
        body: [
          'Take the example above. You invoice a customer EUR 10,000. On the invoice date that is worth {{money 10800}}, and that amount is recorded as income.',
          'When the customer pays a few weeks later, the rate has moved and EUR 10,000 is worth only {{money 10650}}. The customer paid in full, yet less arrived in home currency than was recorded.',
        ],
      },
      {
        h: 'Exchange gains and losses', short: 'Gains and losses',
        body: [
          'The difference is an exchange loss. If the rate had moved the other way, it would be an exchange gain. Either way it is recorded in its own account, separate from sales.',
          'That matters for your reports. Your sales did not shrink because a currency moved. Kept apart, exchange differences show what currency movements cost or earned you, and your margins stay readable.',
          'The same happens on the other side: a supplier bill in a foreign currency can cost more or less in home currency by the time you pay it.',
        ],
      },
      {
        h: 'Bank accounts in other currencies', short: 'Foreign bank accounts',
        body: [
          'A bank account in euros is kept in euros in the books and reconciled against its euro statement. Its value in home currency changes with the rate, even when nothing moves on the account.',
          'At the end of a period, the balance is therefore revalued at the current rate. The change is an unrealised gain or loss: real on paper, but not final until the money is converted.',
        ],
      },
      {
        h: 'Fees are not exchange differences', short: 'Fees',
        body: [
          'Banks and payment providers earn on currency conversion in two ways: a visible fee and a rate that is slightly worse than the market rate. The visible fee is a cost and belongs with your bank or payment fees. Only the rest is an exchange difference.',
        ],
      },
      {
        h: 'Multi-currency in QuickBooks Online', short: 'In QuickBooks Online',
        body: [
          'QuickBooks Online has a multi-currency setting, available depending on your plan. Once it is switched on, each customer, supplier and bank account can be given a currency, and the software calculates exchange gains and losses when payments are matched.',
          'Two things to know before you switch it on: it cannot be switched off again, and the home currency cannot be changed afterwards. It is worth getting the setup right the first time. See [multi-entity and multi-currency accounting](/services/multi-entity-accounting/).',
        ],
      },
    ],
    faq: [
      ['What is a home currency?', 'The currency your books and reports are kept in, usually the currency of the country where the company is registered.'],
      ['Which exchange rate is used for an invoice?', 'The rate on the invoice date. The payment is recorded at the rate on the day it arrives, and the difference is an exchange gain or loss.'],
      ['What is the difference between realised and unrealised exchange differences?', 'Realised differences arise when a payment is made or received. Unrealised differences come from revaluing open items and foreign currency balances at the end of a period.'],
      ['Do exchange differences affect my profit?', 'Yes. They appear in the profit and loss statement, on their own line.'],
    ],
    related: ['/guides/cash-flow-vs-profit/', '/guides/how-to-read-a-balance-sheet/', '/guides/what-is-bank-reconciliation/'],
  }),

  guide('year-end-checklist-for-your-books', {
    nav: 'Year-end checklist for your books',
    card: 'What to check before the year closes, so the hand-over is quick.',
    title: 'Year-end checklist for your books',
    description: 'A year-end checklist for the books of a business{{inCountry}}: what to reconcile, review and collect before the figures go to your {{adviser}}.',
    h1: 'Year-end checklist for your books', faded: 'ready before anyone asks',
    lead: 'Year-end is easy when the months before it were closed properly. This checklist covers what is left to do, and what your {{adviser}} will ask for.',
    minutes: 6, service: '/services/year-end-close/',
    ask: ['Would you rather hand over the year-end?', 'We close the year in QuickBooks Online for businesses{{inCountry}} and hand the figures to your {{adviser}}.'],
    cover: sheet('Year-end checklist', 'Before the books are handed over', ['Check', 'Why'], [
      ['All accounts reconciled to the last day', 'Balances are proven'],
      ['Open invoices and bills reviewed', 'Only real items remain'],
      ['Equipment bought in the year listed', 'It is not a running cost'],
      ['Loan balances agree with the lender', 'Interest and repayment are split'],
      ['Owner payments in and out reviewed', 'They are not income or costs'],
      T('Year locked', 'Figures stay as handed over'),
    ], false),
    sections: [
      {
        h: 'Start before the year ends', short: 'Start early',
        body: [
          'The best year-end work is done in the months before it. If every month was reconciled and closed, the year needs one more close and a review. If not, begin by catching up. Our [month-end close checklist](/guides/month-end-close-checklist/) shows the routine.',
          'Ask your {{adviser}} early what they need and by when. Their list decides yours.',
        ],
      },
      {
        h: 'The checklist',
        body: [
          { steps: [
            '**Reconcile every account to the last day of the year.** Bank, cards, payment providers, loans.',
            '**Review open invoices.** Close what was paid. For invoices that will never be paid, ask your {{adviser}} how to treat them.',
            '**Review open bills.** Make sure bills that belong to the old year are recorded in it, even if they arrive in the new one.',
            '**Count what you hold.** If you sell goods, count your {{terms.stock}} on the last day and note the value.',
            '**List equipment.** Everything bought during the year that you will use for longer, with date, amount and invoice.',
            '**Check loans.** The balance in the books must agree with the statement of the lender.',
            '**Review owner payments.** Money the owners put in or took out must be recorded as such, not as income or costs.',
            '**Compare payroll.** If you have employees, the totals in the books should agree with the reports from your payroll provider.',
            '**Check the {{tax}} account.** Its balance should match what was reported and paid during the year.',
            '**Read the full year.** Go through the profit and loss statement month by month and look for anything out of line.',
            '**Lock the year.** Set the closing date once your {{adviser}} has what they need.',
          ] },
        ],
      },
      {
        h: 'What to hand over', id: 'hand-over',
        body: [
          ['Profit and loss statement and balance sheet for the year', 'The general ledger, or access to the books', 'Bank statements for the last month of the year', 'Lists of open invoices and open bills at year-end', 'The list of equipment bought or sold', 'Loan agreements and statements', 'Anything unusual: a sale of part of the business, a new owner, a large one-off payment'],
          'Many of them prefer to work directly in the file. If you invite your {{adviser}} as a user, both sides save a lot of exporting.',
        ],
      },
      {
        h: 'After the hand-over',
        body: [
          'Your {{adviser}} may send entries to record, for example for depreciation. Record them in the old year, check that the books then match their figures and lock the year.',
          'From then on, the closed year should not change. If something from it turns up later, talk to your {{adviser}} before touching it.',
        ],
      },
    ],
    faq: [
      ['When should I start preparing for year-end?', 'With the first month of the year. Closing every month is the preparation. For the final review, start early enough that missing documents can still be found.'],
      ['What is the difference between a year-end close and a tax return?', 'The year-end close finishes the books. The tax return is prepared from them by your {{adviser}}.'],
      ['Do I need to count my goods at year-end?', 'If you hold goods for sale, a count on the last day is usually needed. Your {{adviser}} will tell you how to value them.'],
      ['Can you do the year-end close for us?', 'Yes. See our [year-end close](/services/year-end-close/) service.'],
    ],
    related: ['/guides/month-end-close-checklist/', '/guides/how-to-read-a-balance-sheet/', '/guides/keeping-receipts-and-documents/'],
  }),

  guide('separating-business-and-personal-finances', {
    nav: 'Business and personal finances',
    card: 'Why to keep them apart, and what to do when they mix anyway.',
    title: 'Separating business and personal finances',
    description: 'Why owners{{inCountry}} should keep business and personal money apart, how to do it with an own account and card, and what to do when they mix.',
    h1: 'Separating business and personal finances', faded: 'and what to do when they mix',
    lead: 'Paying private costs from the business account, or business costs from your own pocket, is the most common reason small-business books go wrong. It is also one of the easiest to fix.',
    minutes: 5,
    cover: photo('desk'),
    sections: [
      {
        h: 'Why it matters',
        body: [
          [
            '**Your numbers stay honest.** Private spending in the books makes costs look higher and profit lower than they are.',
            '**The books get done faster.** Every transaction in a business account is a business transaction. Nobody has to ask.',
            '**Year-end gets cheaper.** Your {{adviser}} does not have to sort private from business line by line.',
            '**You can show a clean record.** Banks, investors and buyers want to see a business, not a household.',
          ],
          'For companies with their own legal identity, mixing funds can also raise legal and tax questions. Your {{adviser}} can tell you what applies to your legal form.',
        ],
      },
      {
        h: 'How to keep them apart', short: 'How to separate',
        body: [
          { steps: [
            '**Open a business bank account.** All income goes in, all business costs go out.',
            '**Use a business card.** One card for business spending only, even for small amounts.',
            '**Pay yourself on purpose.** Move money to your private account as a clear transfer, at a regular time, instead of paying private bills from the business.',
            '**Keep private receipts out.** If a receipt is private, it does not belong in the books.',
            '**Tell everyone who has a card.** The rule only works if the whole team follows it.',
          ] },
        ],
      },
      {
        h: 'When it happens anyway', short: 'When they mix',
        body: [
          'It will happen: the wrong card at a restaurant, a software subscription on your private account. That is not a problem as long as it is recorded as what it is.',
          [
            '**Private cost paid by the business.** Not an expense. It is recorded as money taken out by the owner, in an account such as “{{terms.owner}}”.',
            '**Business cost paid privately.** It is a business expense. The business either pays you back, or it is recorded as money you put in.',
            '**Part business, part private.** A phone bill, for example. Agree a split with your {{adviser}} and apply it the same way every time.',
          ],
        ],
      },
      {
        h: 'In QuickBooks Online',
        body: [
          'When a private transaction comes through the bank feed, do not delete it. The bank balance would no longer match. Categorise it to the owner account instead. The payment stays in the books, but out of your costs.',
          'At month-end, look at that account. If it is busy every month, the separation is not working yet.',
        ],
      },
      {
        h: 'Starting late',
        body: [
          'If business and private money have been mixed for a while, pick a date, open the accounts and follow the rules from then on. The months before can be sorted afterwards. That is a typical [cleanup](/services/quickbooks-cleanup/), and easier than it sounds once the mixing has stopped.',
        ],
      },
    ],
    faq: [
      ['Do I need a separate bank account for my business?', 'For clean books, yes. Whether it is also a legal requirement depends on your country and legal form; your {{adviser}} can tell you.'],
      ['What if I paid a business expense with my personal card?', 'Keep the receipt and tell whoever keeps your books. It is recorded as a business expense that you paid, and the business can pay you back.'],
      ['Can I pay myself from the business account?', 'Yes, as a clear transfer to your private account. How that payment is treated for tax depends on your legal form.'],
      ['Is a private purchase in the business account a business expense?', 'No. It is money the owner took out and must be recorded that way.'],
    ],
    related: ['/guides/bookkeeping-for-a-new-company/', '/guides/chart-of-accounts-explained/', '/guides/keeping-receipts-and-documents/'],
  }),

  guide('keeping-receipts-and-documents', {
    nav: 'Receipts and documents',
    card: 'A simple system for receipts, bills and statements that holds up at year-end.',
    title: 'Keeping receipts and documents in order',
    description: 'How to keep receipts, bills and bank statements in order{{inCountry}}: what to keep, how to capture it on the day and how to link it to the books.',
    h1: 'Keeping receipts and documents in order', faded: 'a system that takes minutes',
    lead: 'Every figure in your books should lead back to a document. A simple habit, kept daily, saves days of searching at year-end.',
    minutes: 5,
    cover: sheet('What belongs with which entry', 'The documents behind the books', ['Entry in the books', 'Document'], [
      ['Sale', 'Your invoice or the shop order'],
      ['Purchase', 'Supplier bill or receipt'],
      ['Card payment', 'Receipt and card statement'],
      ['Bank balance', 'Bank statement'],
      ['Loan', 'Agreement and lender statement'],
      ['Payroll', 'Report from the payroll provider'],
    ], false),
    sections: [
      {
        h: 'Why documents matter',
        body: [
          'A bank line says that money moved. It does not say what was bought, from whom or why. Only the receipt or the bill does. Without it, nobody can be sure a transaction is in the right category, and your {{adviser}} cannot rely on the figure.',
          'Good documents also make questions quick to answer. Was that subscription cancelled? What did the repair include? The answer is attached to the transaction.',
        ],
      },
      {
        h: 'What to keep',
        body: [
          ['Invoices you send to customers', 'Bills and receipts for everything the business buys', 'Statements for every bank, card and payment provider account', 'Contracts that cause regular payments: rent, leases, loans, subscriptions', 'Payroll reports, if you have employees', 'Letters and notices from tax offices and other authorities'],
          'How long documents have to be kept, and in which form, is set by law and differs by country. Ask your {{adviser}} once and write it down.',
        ],
      },
      {
        h: 'Capture on the day',
        body: [
          'The only system that works is the one that takes seconds:',
          { steps: [
            '**Paper receipts:** photograph them with your phone when you get them. Do not collect them in a wallet.',
            '**Email invoices:** forward or save them to one place on the day they arrive.',
            '**Online accounts:** download bills from suppliers who do not send them, once a month, on a fixed day.',
            '**Statements:** download them after each month-end for every account.',
          ] },
        ],
      },
      {
        h: 'Link each document to its transaction', short: 'Link to the transaction',
        body: [
          'A folder full of receipts is better than nothing, but the real gain comes from attaching each document to the entry it belongs to. QuickBooks Online lets you attach files to transactions, so anyone who looks at a figure can open the document behind it.',
          'Our clients upload documents to the [client portal](/client-portal/). We match them to the payments and tell them what is still missing.',
        ],
      },
      {
        h: 'What to do about missing receipts', short: 'Missing receipts',
        body: [
          ['Ask the supplier for a copy. Most can send one quickly', 'Check your email and your online account with the supplier', 'If nothing can be found, note what the payment was for, when it was made and why there is no receipt'],
          'Whether a payment without a receipt can be claimed is a question for your {{adviser}}. A note is still better than a blank.',
        ],
      },
    ],
    faq: [
      ['Do I need to keep paper receipts?', 'Whether a digital copy is enough depends on the rules in your country. Ask your {{adviser}}. In any case, a clear photo taken on the day is far better than a faded original.'],
      ['How long do I have to keep business documents?', 'The period is set by law and differs by country and by type of document. Your {{adviser}} can tell you what applies.'],
      ['Is a bank statement enough as proof of a purchase?', 'Usually not on its own. It shows that money moved, but not what was bought.'],
      ['What is the easiest way to keep receipts?', 'Photograph each one when you receive it and upload it straight away, so it can be attached to the transaction.'],
    ],
    related: ['/guides/month-end-close-checklist/', '/guides/separating-business-and-personal-finances/', '/guides/bookkeeping-for-a-new-company/'],
  }),

  guide('moving-to-quickbooks-online', {
    nav: 'Moving to QuickBooks Online',
    card: 'How to plan the move from other software or spreadsheets, and how to check it.',
    title: 'How to move to QuickBooks Online',
    description: 'How a business{{inCountry}} moves its books to QuickBooks Online: the switch date, what to bring from the old software and how to check it.',
    h1: 'How to move to QuickBooks Online', faded: 'without losing a number',
    lead: 'Moving your books to new software is a small project. With a clear switch date, a decision about history and a comparison at the end, it goes without surprises.',
    minutes: 6, service: '/services/quickbooks-migration/',
    ask: ['Would you rather have the move done for you?', 'We move the books of businesses{{inCountry}} to QuickBooks Online and compare every balance before the switch.'],
    cover: sheet('Balances after the move', 'Example company, at the switch date', ['Account', 'Old system', 'QuickBooks', 'Difference'], ({ m, t }) => [
      ['Bank accounts', m(48210), m(48210), 0],
      [t.receivable, m(21400), m(21400), 0],
      [t.payable, -m(8300), -m(8300), 0],
      [t.taxAccount, -m(4100), -m(4100), 0],
    ]),
    sections: [
      {
        h: 'Choose the switch date first', short: 'Switch date',
        body: [
          'Pick one date from which you work in QuickBooks Online only. Until then, everything is recorded in the old system. Working in two systems at once creates differences nobody can untangle.',
          'The start of a {{terms.year}} is the cleanest moment, followed by the start of a quarter or a tax period. Balances are known on those dates, and reports begin on a fresh page.',
        ],
      },
      {
        h: 'Decide how much history to bring', short: 'How much history',
        body: [
          'There are two ways, and both are valid.',
          [
            '**Opening balances only.** You enter where the business stands on the switch date: bank balances, open invoices, open bills, loans, equity. History stays in the old system. This is quick and clean.',
            '**Balances plus history.** You also bring across earlier transactions, usually the current year. This takes longer, but reports can compare periods inside QuickBooks.',
          ],
          'Whichever you choose, keep the old system or a full export readable. You will want to look things up.',
        ],
      },
      {
        h: 'Clean up before you move', short: 'Clean up first',
        body: [
          'A move copies mistakes as faithfully as everything else. Before the switch date, reconcile the bank accounts in the old system, close open items that are long paid and remove customers, suppliers and accounts you no longer use.',
          'If the old books cannot be trusted at all, do not move them. Start from checked opening balances instead.',
        ],
      },
      {
        h: 'Set up the new file', short: 'Set up',
        body: [
          ['A [chart of accounts](/guides/chart-of-accounts-explained/) that fits the business, not simply a copy of the old one', '{{taxCap}} settings as agreed with your {{adviser}}', 'Bank feeds for every account, starting from the switch date', 'Customers, suppliers and the products or services you sell', 'Users with the access each one needs'],
        ],
      },
      {
        h: 'Bring the data across', short: 'Bring the data',
        body: [
          'From QuickBooks Desktop there is a built-in export to QuickBooks Online. It moves most data in one go, but not everything arrives in the same form, so the result has to be checked. From other software and from spreadsheets, lists and balances are imported from files.',
          'Enter open invoices and bills one by one rather than as a single total. Otherwise you cannot match payments to them later.',
        ],
      },
      {
        h: 'Compare old and new', short: 'Compare',
        body: [
          'On the switch date, both systems must tell the same story. Compare:',
          ['Every bank balance, and both against the bank statement', 'The total of open invoices and the total of open bills', 'The {{tax}} account', 'The result for the year so far, if you brought history'],
          'The move is finished when every difference is zero or explained, as in the example above.',
        ],
      },
      {
        h: 'After the switch',
        body: [
          'Reconcile the first month in QuickBooks Online with extra care. Problems with opening balances show up there. After that, the monthly routine is the same as for any other file.',
          'If you would like this done for you, see our [migration service](/services/quickbooks-migration/).',
        ],
      },
    ],
    faq: [
      ['How long does it take to move to QuickBooks Online?', 'With opening balances only, the move itself is quick once the old books are reconciled. Bringing history across takes longer, depending on how much there is.'],
      ['Can I move in the middle of a year?', 'Yes. Then either bring the months so far across or enter opening balances at the switch date and keep the earlier months in the old system.'],
      ['Will I lose my old data?', 'No, as long as you keep the old system or a full export. Nothing has to be deleted when you move.'],
      ['What does not transfer automatically?', 'That depends on the old system. Typical gaps are attachments, custom reports, user rights and bank rules. Plan time to set these up again.'],
    ],
    related: ['/guides/chart-of-accounts-explained/', '/guides/how-to-clean-up-quickbooks-online/', '/guides/bookkeeping-for-a-new-company/'],
  }),

  guide('bookkeeping-vs-accounting', {
    nav: 'Bookkeeping vs accounting',
    card: 'Where recording ends and understanding begins, and who does what.',
    title: 'Bookkeeping vs accounting: the difference',
    description: 'Bookkeeping records what happened, accounting checks and explains it. What each covers for a business{{inCountry}} and where tax advice begins.',
    h1: 'Bookkeeping vs accounting', faded: 'what is the difference?',
    lead: 'Bookkeeping records every transaction. Accounting makes sure the records are right and turns them into numbers you can use. Most businesses need both.',
    minutes: 4,
    cover: photo('bookkeeping'),
    sections: [
      {
        h: 'The short answer',
        body: [
          'Bookkeeping is the day-to-day part: every sale, payment and receipt goes into the books and into the right category. Accounting builds on it: checking that the records are complete, closing each period and turning the figures into reports that mean something.',
          'Bookkeeping answers “what happened?”. Accounting answers “is it right, and what does it tell us?”.',
        ],
      },
      {
        h: 'What bookkeeping covers', short: 'Bookkeeping',
        body: [
          ['Recording sales, purchases and payments', 'Sorting each transaction into the right category', 'Matching receipts and bills to payments', 'Keeping the lists of open invoices and open bills current', 'Importing and reviewing transactions from the bank'],
        ],
      },
      {
        h: 'What accounting covers', short: 'Accounting',
        body: [
          ['Reconciling every account against its statement', 'Month-end entries, such as costs that belong to the month but are not billed yet', 'Checking the figures before a period is closed', 'Preparing the profit and loss statement and the balance sheet', 'Explaining what changed and why', 'Preparing the year-end figures for your {{adviser}}'],
        ],
      },
      {
        h: 'Who does what',
        body: [
          sheet('Who does what', 'Three roles around your numbers', ['Task', 'Role'], [
            ['Record and categorise transactions', 'Bookkeeping'],
            ['Reconcile accounts and close the month', 'Accounting'],
            ['Prepare and explain reports', 'Accounting'],
            ['Prepare and file tax returns', 'Your {{adviser}}'],
            ['Advise on how something is taxed', 'Your {{adviser}}'],
          ], false),
          'The third role is often mixed up with the other two. Tax returns and tax advice are a profession of their own, with their own rules in every country. Good books make that work faster and cheaper, but they do not replace it.',
        ],
      },
      {
        h: 'Why the difference matters to you', short: 'Why it matters',
        body: [
          'If only the recording is done, you get books that are full but unchecked. Reports come out of the software either way, and they look just as official when they are wrong.',
          'The checking is what makes numbers reliable: [bank reconciliation](/guides/what-is-bank-reconciliation/), a [month-end close](/guides/month-end-close-checklist/) and someone who reads the reports before you do.',
        ],
      },
      {
        h: 'What we do',
        body: [
          'Lohre & Co. is an accounting firm. We do the bookkeeping and the accounting around it: we record, reconcile, close each month and explain your reports. Your tax return stays with your {{adviser}}, who gets the figures from us.',
          'Our [services](/services/) page has the details.',
        ],
      },
    ],
    faq: [
      ['Do I need a bookkeeper or an accountant?', 'You need both kinds of work done. Whether one person, one firm or two do it matters less than that the records are checked before anyone relies on them.'],
      ['Is bookkeeping part of accounting?', 'Yes. Bookkeeping is the recording part of accounting. Accounting also includes checking, closing and reporting.'],
      ['Can accounting software replace a bookkeeper?', 'Software imports transactions and suggests categories. It does not know whether a suggestion is right, and it does not notice what is missing.'],
      ['Does an accounting firm also do my taxes?', 'Not necessarily. We do not prepare tax returns or give tax advice. We prepare the figures your {{adviser}} needs.'],
    ],
    related: ['/guides/when-to-outsource-your-bookkeeping/', '/guides/bookkeeping-for-a-new-company/', '/guides/month-end-close-checklist/'],
  }),

  guide('bookkeeping-for-a-new-company', {
    nav: 'Bookkeeping for a new company',
    card: 'The first steps that save a new business from a cleanup later.',
    title: 'Bookkeeping for a new company: first steps',
    description: 'Bookkeeping for a new company{{inCountry}}: the first steps that keep your books clean, from the business bank account to a monthly routine.',
    h1: 'Bookkeeping for a new company', faded: 'the first steps',
    lead: 'In the first months a new business has few transactions and many other things to do. That is exactly why it is the cheapest moment to set the books up properly.',
    minutes: 5, service: '/services/quickbooks-online-setup/',
    ask: ['Starting a company?', 'New businesses{{inCountry}} can start with us right away, on very fair terms. We set up QuickBooks Online with you and close every month.'],
    cover: sheet('The first month', 'Set up once, use every month', ['Step', 'Why it matters'], [
      ['Business bank account', 'Business and private stay apart'],
      ['Accounting software', 'Records exist from the first day'],
      ['Chart of accounts', 'Reports show what you want to see'],
      ['Founder money recorded', 'Nothing you paid in gets lost'],
      ['Receipts kept digitally', 'Every figure can be proven'],
      T('Monthly routine', 'Mistakes stay small'),
    ], false),
    sections: [
      {
        h: 'Open a business bank account first', short: 'Bank account',
        body: [
          'Everything else builds on this. One account for the business, used for nothing else. Add a business card if you pay for things online. Our guide on [separating business and personal finances](/guides/separating-business-and-personal-finances/) explains why this matters so much.',
        ],
      },
      {
        h: 'Use accounting software, not a spreadsheet', short: 'Software',
        body: [
          'A spreadsheet works for a few weeks. Then the first report is needed, or the first question from your {{adviser}}, and it does not hold up. Accounting software connects to your bank, keeps a record of every change and produces proper reports.',
          'We work in QuickBooks Online. Whatever you choose, set it up before the transactions pile up: the [chart of accounts](/guides/chart-of-accounts-explained/), the bank feed and the tax settings.',
        ],
      },
      {
        h: 'Record the money the founders put in', short: 'Founder money',
        body: [
          'In the early days founders often pay for things privately: the registration, a laptop, the first software subscriptions. These are real costs of the business. Keep the receipts and record them, together with the fact that a founder paid.',
          'Money paid into the business account by founders or investors is not income. Depending on what was agreed, it is capital or a loan. Recording it as sales is a classic mistake and makes the first year look very different from what it was.',
        ],
      },
      {
        h: 'Keep every receipt, digitally', short: 'Receipts',
        body: [
          'Photograph paper receipts on the day you get them and store them with the transaction. Save invoices that arrive by email in one place. How long documents must be kept depends on your country; your {{adviser}} can tell you. More in our guide to [keeping receipts and documents](/guides/keeping-receipts-and-documents/).',
        ],
      },
      {
        h: 'Send proper invoices', short: 'Invoices',
        body: [
          'Create invoices in your accounting software from the first one. Each gets a number, a date and a due date, and the software knows which ones are unpaid. What an invoice must contain by law differs by country, so ask your {{adviser}} once and set up the template accordingly.',
        ],
      },
      {
        h: 'Set a monthly routine', short: 'Monthly routine',
        body: [
          'A short session once a month is enough at the start:',
          { steps: ['Record or review every transaction from the bank feed', 'Attach the receipts', 'Reconcile the bank account with the statement', 'Look at the profit and loss statement and the balance sheet'] },
          'This is a small version of a [month-end close](/guides/month-end-close-checklist/). It keeps mistakes small and gives you numbers when someone asks.',
        ],
      },
      {
        h: 'Ask about tax early', short: 'Tax',
        body: [
          'Which registrations you need and when you must start charging {{tax}} depends on your country and your sales. Ask a {{adviser}} at the start, not after the first year. The books can then be set up to match.',
        ],
      },
    ],
    faq: [
      ['When should a new company start bookkeeping?', 'With the first transaction, including costs the founders paid before the bank account existed.'],
      ['Can I do the bookkeeping myself at the start?', 'Yes, if you set it up properly and keep a monthly routine. Many founders hand it over once the business takes more of their time.'],
      ['What does a new company need from an accountant?', 'A clean setup, a routine for the monthly close and someone to ask. See [accounting for startups](/industries/startups/).'],
      ['Which accounting software should a new company use?', 'One that connects to your bank, that your accountant works with and that can grow with the business. We work in QuickBooks Online.'],
    ],
    related: ['/guides/separating-business-and-personal-finances/', '/guides/chart-of-accounts-explained/', '/guides/when-to-outsource-your-bookkeeping/'],
  }),

  guide('when-to-outsource-your-bookkeeping', {
    nav: 'When to outsource bookkeeping',
    card: 'Signs that it is time to hand over the books, and what to ask a firm first.',
    title: 'When to outsource your bookkeeping',
    description: 'When to outsource your bookkeeping{{inCountry}}: seven signs that it is time, what you hand over and the questions to ask an accounting firm first.',
    h1: 'When to outsource your bookkeeping', faded: 'and what to ask first',
    lead: 'Most owners start out doing the books themselves. At some point that stops making sense. Here is how to tell, and how to choose who takes over.',
    minutes: 5, service: '/outsourced-accounting/',
    ask: ['Thinking about handing over your books?', 'Tell us briefly about your business{{inCountry}}. We arrange a free 30-minute intro call and send you a written quote.'],
    cover: photo('call'),
    sections: [
      {
        h: 'Seven signs that it is time', short: 'Seven signs',
        body: [
          [
            '**The books are behind.** Last month is not closed, or the last three.',
            '**You do them at night.** The books get whatever time is left over, which is not your best.',
            '**You do not trust the numbers.** You look at a report and are not sure it is right.',
            '**Someone asks for figures.** A bank, an investor or your {{adviser}} needs numbers you cannot produce quickly.',
            '**The business got more complex.** A second currency, a second company, more sales channels.',
            '**The person who did it has left.** And nobody else knows how the file works.',
            '**Year-end hurts.** Every year the same weeks of searching for documents.',
          ],
        ],
      },
      {
        h: 'What it costs to wait', short: 'The cost of waiting',
        body: [
          'Books that fall behind do not get cheaper. Documents get lost, memories fade and every missing month makes the next one harder. Catching up later is always more work than keeping up.',
          'The larger cost is invisible: decisions made without numbers. Prices, hiring and spending all depend on figures you do not have.',
        ],
      },
      {
        h: 'What you hand over, and what you keep', short: 'What you hand over',
        body: [
          'Outsourcing the books does not mean giving up control. A sensible split looks like this:',
          sheet('Who does what', 'A typical split', ['Task', 'Who'], [
            ['Send invoices and approve payments', 'You'],
            ['Upload receipts and statements', 'You'],
            ['Record and categorise transactions', 'The firm'],
            ['Reconcile accounts and close the month', 'The firm'],
            ['Prepare reports and explain them', 'The firm'],
            ['Decide what to do with the numbers', 'You'],
          ], false),
        ],
      },
      {
        h: 'In-house, outsourced or do it yourself', short: 'Your options',
        body: [
          [
            '**Do it yourself.** Works while there are few transactions and you have the time. Costs nothing but your hours.',
            '**Hire someone.** Makes sense when there is enough work for a position and someone who can check that work.',
            '**Outsource.** You get a routine and a team without building either. The work continues when one person is away.',
          ],
          'Our page on [outsourced accounting](/outsourced-accounting/) describes how we handle it.',
        ],
      },
      {
        h: 'Questions to ask before you choose a firm', short: 'Questions to ask',
        body: [
          ['Who will work on my books, and who is my contact?', 'Is the accounting file mine, and do I keep access to it at all times?', 'What exactly is included each month?', 'How quickly do you answer questions?', 'How do I send documents?', 'How do you check a month before it is closed?', 'What happens to my books if we stop working together?'],
          'A firm that answers these clearly has thought about its routines. Our answers are on the [how it works](/how-it-works/) page.',
        ],
      },
    ],
    faq: [
      ['Is outsourced bookkeeping only for larger businesses?', 'No. Small businesses often benefit most, because they cannot justify a position of their own for it.'],
      ['Will I lose control of my finances?', 'No. You keep access to the books, approve payments yourself and decide what happens with the numbers.'],
      ['How much does outsourced bookkeeping cost?', 'That depends on the number of accounts and transactions and on the scope of the work. How our quotes work is on the [pricing page](/pricing/).'],
      ['How do I switch from doing it myself?', 'With a review of the current books, a clear start date and a short list of what the firm needs from you. See [switching accountants](/switching-accountants/).'],
    ],
    related: ['/guides/bookkeeping-vs-accounting/', '/guides/bookkeeping-for-a-new-company/', '/guides/month-end-close-checklist/'],
  }),
];
