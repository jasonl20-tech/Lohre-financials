// Guides on the rules of one country. Each exists in that country version alone (only: 'us').
//
// Rules for these texts: every figure and date was read in the official source that is linked next to it or
// listed at the end, on 24 December 2026. No figure without a source, and the exceptions the source names are
// named too. These rules change: read the sources again every year and then change "updated".
//
// Name, heading and card are also shown on the overview for all countries, so they hold no {{placeholders}}.

import { photo, sheet } from '../texts.js';

const local = (only, id, page) => ({
  slug: `/guides/${id}/`, parent: '/guides/', group: 'guide', type: 'article', only, published: '2026-12-24', updated: '2026-12-24', ...page,
});
const sources = (...links) => ({ h: 'Official sources', short: 'Sources', body: ['Read on 24 December 2026. What applies to your business is decided by your {{adviser}}.', links] });

export default [
  // ---------- United States ----------
  local('us', 'form-1099-nec-for-contractors', {
    nav: 'Form 1099-NEC',
    card: 'United States: who gets a 1099-NEC for 2026, the new $2,000 limit and the day it is due.',
    title: 'Form 1099-NEC for 2026: the $2,000 rule',
    description: 'Form 1099-NEC for payments made in 2026: the new $2,000 limit, who gets one, who does not, the due date of February 1, 2027 and the penalties.',
    h1: 'Form 1099-NEC for contractors', faded: 'the $2,000 rule for 2026',
    lead: 'If you paid a contractor in 2026, the limit for reporting it has changed from $600 to $2,000. Here is who gets a form, who does not and when it is due.',
    minutes: 5, service: '/services/accounts-receivable-and-payable/',
    ask: ['Want contractor payments ready in January?', 'We record every payment by contractor and by the way it was paid, all year. Your {{adviser}} gets the totals and files the forms.'],
    cover: photo('calculator'),
    sections: [
      {
        h: 'What changed for 2026', short: 'What changed',
        body: [
          'For payments made in 2026, you file Form 1099-NEC for each person you paid at least **$2,000** during the year. For payments made in 2025, the limit was $600 ([IRS](https://www.irs.gov/instructions/i1099mec)).',
          'From 2027 on, the $2,000 may be adjusted for inflation. So check the figure again next year.',
          'The limit is counted per person and per calendar year, on the day you paid. An invoice from December that you paid in January belongs to the new year.',
        ],
      },
      {
        h: 'Who gets a 1099-NEC', short: 'Who gets one',
        body: [
          'You file the form when all of this is true:',
          [
            'You paid for services, including the parts and materials that came with them.',
            'The person is not your employee. Wages go on Form W-2.',
            'You paid in the course of your business, not privately.',
            'The payments add up to at least $2,000 in the year.',
          ],
          'You also file it, whatever the amount, for anyone from whose payments you withheld federal income tax under the backup withholding rules.',
        ],
      },
      {
        h: 'Who does not get one', short: 'Who does not',
        body: [
          [
            '**Corporations.** This includes an LLC that is treated as a C or S corporation. Attorneys are the exception: their fees are reported even if the law firm is a corporation.',
            '**Anyone you paid by credit card or through a payment network.** The payment company reports these on Form 1099-K.',
            '**Sellers of goods.** Payments for merchandise, freight, storage and similar items are left out.',
            '**Your landlord.** Rent of $2,000 or more goes on Form 1099-MISC. Rent paid to a real estate agent or property manager is not reported by you.',
          ],
          sheet('Contractor payments', 'Example company, 2026', ['Paid to', 'Paid by', 'Total', '1099-NEC'], [
            ['Designer, sole proprietor', 'Bank transfer', '$4,800', 'Yes'],
            ['Developer, LLC taxed as S corporation', 'Bank transfer', '$9,500', 'No, corporation'],
            ['Law firm, corporation', 'Check', '$3,200', 'Yes, legal services'],
            ['Copywriter, individual', 'Credit card', '$2,900', 'No, reported by the card company'],
            ['Photographer, individual', 'Check', '$1,400', 'No, below $2,000'],
          ], 'Example with made-up figures.'),
        ],
      },
      {
        h: 'When it is due', short: 'Due date',
        body: [
          'The form is due by January 31, to the contractor and to the IRS. In 2027 that is a Sunday, so the next business day counts: **Monday, February 1, 2027**.',
          'If you file 10 or more information returns in the year, you must file them electronically. All types are added together, not only the 1099-NEC.',
          'States have filing rules of their own. Ask your {{adviser}} about the states you work in.',
        ],
      },
      {
        h: 'What a late form costs', short: 'Penalties',
        body: [
          'The IRS charges a penalty for each form, for the copy to the IRS and for the copy to the contractor ([IRS](https://www.irs.gov/payments/information-return-penalties)).',
          sheet('Penalty per form', 'Returns and statements due in 2027', ['Filed', 'Penalty'], [
            ['Up to 30 days late', '$60'],
            ['31 days late through August 1', '$130'],
            ['After August 1 or not at all', '$340'],
            ['Intentional disregard', '$690'],
          ], 'Source: IRS. There is a maximum per year, except for intentional disregard.'),
        ],
      },
      {
        h: 'Ask for Form W-9 before the first payment', short: 'Form W-9',
        body: [
          'Form W-9 gives you the name, the tax classification and the taxpayer identification number of the contractor. With it you know whether you have to report the payments at all.',
          'If a contractor does not give you a number, backup withholding applies: you hold back 24% of the payment and send it to the IRS ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/backup-withholding)).',
          { box: 'In January, contractors are busy and hard to reach. A W-9 asked for before the first payment takes one email.', title: 'Why before and not after' },
        ],
      },
      {
        h: 'How to prepare it in QuickBooks Online', short: 'In QuickBooks',
        body: [
          { steps: [
            'Set up every contractor as a vendor of its own and switch on **Track payments for 1099**.',
            'Record each payment with the way it was paid: bank, check or card.',
            'Check in December that every contractor above $2,000 has a W-9 on file.',
            'In January, match the accounts you use for contractors with the boxes of the form. Most businesses use box 1 for nonemployee compensation.',
            'Compare the totals with your books before anything is sent.',
          ] },
          'Intuit explains the steps in its [help article on 1099s](https://quickbooks.intuit.com/learn-support/en-us/help-article/form-1099-nec/create-file-1099s-using-quickbooks-online/L2BapEpb1_US_en_US). If payments sit in the wrong account, start with [bank reconciliation](/services/bank-reconciliation/).',
        ],
      },
      sources(
        '[IRS: Instructions for Forms 1099-MISC and 1099-NEC](https://www.irs.gov/instructions/i1099mec)',
        '[IRS: Information return penalties](https://www.irs.gov/payments/information-return-penalties)',
        '[IRS: Backup withholding](https://www.irs.gov/businesses/small-businesses-self-employed/backup-withholding)',
      ),
    ],
    faq: [
      ['Is the 1099 limit $600 or $2,000?', '$2,000 for payments made in 2026. The $600 limit applied to payments made in 2025.'],
      ['Do I send a 1099-NEC to an LLC?', 'It depends on how the LLC is taxed. If it is treated as a C or S corporation, no. If not, yes. The box ticked on Form W-9 tells you.'],
      ['Do I send a 1099-NEC if I paid by credit card?', 'No. Payments by card or through a payment network are reported by the payment company on Form 1099-K.'],
      ['When is Form 1099-NEC due in 2027?', 'On Monday, February 1, 2027, because January 31 is a Sunday.'],
    ],
    related: ['/guides/foreign-owned-llc-form-5472/', '/guides/keeping-receipts-and-documents/', '/guides/year-end-checklist-for-your-books/'],
  }),

  local('us', 'foreign-owned-llc-form-5472', {
    nav: 'Form 5472 for foreign owners',
    card: 'United States: what an LLC with one owner abroad has to file every year, and what its books must show.',
    title: 'Foreign-owned US LLC and Form 5472',
    description: 'A US LLC with one owner abroad files Form 5472 with a pro forma Form 1120. What counts as a reportable transaction, the due date and the $25,000 penalty.',
    h1: 'Form 5472 for a US LLC', faded: 'with one owner abroad',
    lead: 'You live outside the United States and own an LLC there alone? Even if no US income tax is due, the LLC may have to file a form each year. Missing it costs $25,000.',
    minutes: 5, service: '/services/bookkeeping/',
    ask: ['Own a US company from abroad?', 'We keep the books of your LLC in QuickBooks Online and record every transfer between you and the company separately. Your {{adviser}} prepares and files the form.'],
    cover: photo('desk'),
    sections: [
      {
        h: 'Who this is about', short: 'Who it is about',
        body: [
          'This guide is about a US LLC with **one owner who is a foreign person**: an individual who is neither a citizen nor a resident of the United States, or a company that was not set up there.',
          'For income tax, the IRS does not see such an LLC as separate from its owner, unless it has chosen to be taxed as a corporation. For Form 5472 it is treated like a corporation all the same ([IRS](https://www.irs.gov/instructions/i5472)).',
          'An LLC with two or more owners is a partnership for federal income tax, unless it chooses otherwise ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/limited-liability-company-llc)). Other rules apply to it.',
        ],
      },
      {
        h: 'When the form is required', short: 'When it is required',
        body: [
          'The LLC files Form 5472 for every year in which it had a reportable transaction with its owner or another related party. For an LLC with one foreign owner, this covers much more than sales:',
          [
            'Money you put into the LLC, also the first deposit',
            'Money you take out of it',
            'Amounts paid to form, buy, sell or close the LLC',
            'Loans in either direction, and the interest on them',
            'Services, rent or goods between the LLC and you or your other companies',
          ],
          'So a year without any customer can still be a year with a form: paying in the first $500 is a transaction with the owner.',
        ],
      },
      {
        h: 'What is filed, and how', short: 'What is filed',
        body: [
          { steps: [
            '**Form 5472**, with the owner, the related parties and the transactions. One form for each related party.',
            '**A pro forma Form 1120** as its cover. Only the name and address of the LLC and items B and E on the first page are filled in. Item B is the employer identification number, so the LLC needs an EIN.',
            '**“Foreign-owned U.S. DE”** written across the top of the Form 1120.',
            'Sent by fax or by mail to the address the IRS has set up for these companies. **It cannot be filed electronically.**',
          ] },
          'The fax number and the address are in the [instructions of the IRS](https://www.irs.gov/instructions/i5472). They are not the ones for a normal Form 1120.',
        ],
      },
      {
        h: 'When it is due', short: 'Due date',
        body: [
          'The form is due with the Form 1120: on the 15th day of the 4th month after the tax year ends. For the calendar year 2026 that is **April 15, 2027**.',
          'The LLC has the same tax year as its owner has for US tax. If the owner has none, it is the calendar year.',
          'More time can be requested with Form 7004, by the original due date. It goes to the same fax number or address.',
        ],
      },
      {
        h: 'What it costs to miss it', short: 'The penalty',
        body: [
          'The penalty is **$25,000** for a form that is not filed on time or not in the prescribed way. A form with large gaps counts as not filed.',
          'If it is still missing more than 90 days after the IRS has written, another $25,000 is added for each further period of 30 days.',
          { box: 'The same $25,000 applies if the LLC has not kept the records the law asks for. The form alone is not enough.', title: 'Records count too' },
        ],
      },
      {
        h: 'What the books have to show', short: 'What the books show',
        body: [
          'Whoever prepares the form needs the total of every kind of transaction with you. From a bank statement alone that is hard to read, from clean books it is one report.',
          sheet('Transactions with the owner', 'Example LLC, 2026', ['Date', 'What happened', 'Amount', 'Recorded as'], [
            ['Jan 12', 'Formation fee, paid by the owner', '$300', 'Owner contribution'],
            ['Jan 20', 'First deposit to the bank account', '$5,000', 'Owner contribution'],
            ['Jun 30', 'Transfer to the owner', '$8,000', 'Owner distribution'],
            ['Nov 15', 'Software paid with a private card', '$240', 'Owner contribution'],
          ], 'Example with made-up figures.'),
          [
            'Keep one account for money you put in and another for money you take out.',
            'Record what you paid privately for the LLC, with the receipt.',
            'Record amounts in other currencies in US dollars, with the rate of the day.',
            'Keep the LLC and your private spending apart. Our guide on [separating business and personal finances](/guides/separating-business-and-personal-finances/) shows how.',
          ],
        ],
      },
      {
        h: 'Is US income tax due as well?', short: 'Income tax',
        body: [
          'Form 5472 is an information return. It does not decide whether you owe US income tax. That depends on what the business does and where, and it is a question for your {{adviser}}. Your home country may tax the income too.',
        ],
      },
      sources(
        '[IRS: Instructions for Form 5472](https://www.irs.gov/instructions/i5472)',
        '[IRS: Instructions for Form 1120](https://www.irs.gov/instructions/i1120)',
        '[IRS: Limited liability company](https://www.irs.gov/businesses/small-businesses-self-employed/limited-liability-company-llc)',
      ),
    ],
    faq: [
      ['Does my LLC file Form 5472 if it had no income?', 'Yes, if there was a reportable transaction with you or another related party. Money you paid in or took out is enough.'],
      ['Can I file Form 5472 online?', 'Not for an LLC with one foreign owner that is not taxed as a corporation. The IRS accepts it by fax or by mail.'],
      ['Do I need an EIN for the LLC?', 'Yes. The employer identification number is one of the few things that must be entered on the pro forma Form 1120.'],
      ['Do you work in German as well?', 'Yes, in English and German. See [German-speaking accountants](/german-speaking-accountants/).'],
    ],
    related: ['/guides/form-1099-nec-for-contractors/', '/guides/separating-business-and-personal-finances/', '/guides/bookkeeping-for-a-new-company/'],
  }),

  // ---------- United Kingdom ----------
  local('uk', 'making-tax-digital-for-income-tax', {
    nav: 'Making Tax Digital for Income Tax',
    card: 'United Kingdom: who has to start in April 2027, the four dates of each year and what to prepare now.',
    title: 'Making Tax Digital for Income Tax: dates',
    description: 'Making Tax Digital for Income Tax for sole traders and landlords: who starts on 6 April 2027, the four quarterly deadlines, penalty points and what to prepare.',
    h1: 'Making Tax Digital for Income Tax', faded: 'who starts when, and what to prepare',
    lead: 'Sole traders and landlords with more than £30,000 of income start on 6 April 2027. Your 2025 to 2026 tax return decides whether you are one of them.',
    minutes: 6, service: '/services/quickbooks-online-setup/',
    ask: ['Need digital books before April?', 'We set up QuickBooks Online and keep your records month by month, so the figures for every update are there. Who sends them to HMRC is agreed with you and your {{adviser}}.'],
    cover: photo('reports'),
    sections: [
      {
        h: 'Who has to start, and when', short: 'Who and when',
        body: [
          'It applies to sole traders and landlords who are registered for Self Assessment. The start depends on the qualifying income in an earlier tax year ([GOV.UK](https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax)).',
          sheet('Start dates', 'Making Tax Digital for Income Tax', ['Qualifying income', 'In tax year', 'Start'], [
            ['Over £50,000', '2024 to 2025', '6 April 2026'],
            ['Over £30,000', '2025 to 2026', '6 April 2027'],
            ['Over £20,000', '2026 to 2027', '6 April 2028'],
          ], 'Source: GOV.UK.'),
          'Limited companies are not part of it. Partnerships will follow, but there is no date yet.',
          'HMRC writes to those who have to start. If no letter comes, it is still your responsibility to check. Some people are exempt, for example if they cannot use digital tools.',
        ],
      },
      {
        h: 'What counts as qualifying income', short: 'Qualifying income',
        body: [
          'Qualifying income is your income from self-employment and property together, **before expenses** ([GOV.UK](https://www.gov.uk/guidance/work-out-your-qualifying-income-for-making-tax-digital-for-income-tax)). It is not your profit.',
          'With £27,000 from your trade and £25,000 of rent, your qualifying income is £52,000, even if little of it is left after costs.',
          'Wages, dividends, pensions and your share of the profit of a partnership do not count.',
        ],
      },
      {
        h: 'The four dates of every year', short: 'Quarterly dates',
        body: [
          'Every three months your software sends HMRC the totals of your income and expenses. An update is a summary, not a tax return. HMRC does not see single invoices or receipts ([GOV.UK](https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates)).',
          sheet('Quarterly updates', 'Standard update periods', ['Period covered', 'Send by'], [
            ['6 April to 5 July', '7 August'],
            ['6 April to 5 October', '7 November'],
            ['6 April to 5 January', '7 February'],
            ['6 April to 5 April', '7 May'],
          ], 'Source: GOV.UK. If your year ends on 31 March, choose calendar periods in the software before the first update.'),
          'Each update covers the tax year so far. If you find a mistake, you correct the record and the next update contains it.',
          'If you have two trades, or a trade and a rental property, you send separate updates for each.',
        ],
      },
      {
        h: 'What stays the same', short: 'What stays',
        body: [
          'You still submit a tax return by 31 January after the end of the tax year, but now through the software. The dates for paying the tax do not change either.',
          'For the last year before you start, you submit your Self Assessment return as you always have.',
        ],
      },
      {
        h: 'What happens if you are late', short: 'If you are late',
        body: [
          'Each missed deadline gives one penalty point. At 4 points there is a penalty of £200, and £200 more for each further missed deadline ([GOV.UK](https://www.gov.uk/guidance/penalties-for-making-tax-digital-for-income-tax)).',
          'If you have to start on 6 April 2026 or 6 April 2027, late quarterly updates give no points in your first tax year. The updates still have to be sent before you can submit your return, and a late return does give a point.',
          'Late payment is a separate matter with penalties of its own.',
        ],
      },
      {
        h: 'What to prepare before 6 April 2027', short: 'What to prepare',
        body: [
          { steps: [
            'Look at your 2025 to 2026 tax return, which is due by 31 January 2027. Add up your income from trade and property before expenses.',
            'If it is over £30,000, choose software that works with Making Tax Digital for Income Tax. HMRC has a [guide and a software finder](https://www.gov.uk/guidance/choose-the-right-software-for-making-tax-digital-for-income-tax).',
            'Open a separate bank account for the business if you do not have one, and connect it to the software.',
            'Set up your categories. They are the same as those of the Self Assessment return.',
            'Sign up with HMRC, or let your {{adviser}} do it.',
            'Record everything from 6 April 2027 with its amount, its date and its category.',
          ] },
          'Intuit describes the connection to HMRC in its [help article for QuickBooks](https://quickbooks.intuit.com/learn-support/en-uk/help-article/sole-proprietorship/set-making-tax-digital-income-tax-quickbooks/L4x3723oJ_GB_en_GB). If you are moving from a spreadsheet, see [moving to QuickBooks Online](/guides/moving-to-quickbooks-online/).',
        ],
      },
      sources(
        '[GOV.UK: Find out if and when you need to use Making Tax Digital for Income Tax](https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax)',
        '[GOV.UK: Work out your qualifying income](https://www.gov.uk/guidance/work-out-your-qualifying-income-for-making-tax-digital-for-income-tax)',
        '[GOV.UK: Send quarterly updates](https://www.gov.uk/guidance/use-making-tax-digital-for-income-tax/send-quarterly-updates)',
        '[GOV.UK: Penalties for Making Tax Digital for Income Tax](https://www.gov.uk/guidance/penalties-for-making-tax-digital-for-income-tax)',
      ),
    ],
    faq: [
      ['Does Making Tax Digital for Income Tax apply to limited companies?', 'No. It applies to sole traders and landlords. A limited company pays Corporation Tax.'],
      ['Is the £30,000 counted before or after expenses?', 'Before expenses. Income from self-employment and property is added together.'],
      ['Can I keep using a spreadsheet?', 'Yes, together with bridging software. It connects to the spreadsheet and sends the updates and the tax return to HMRC.'],
      ['When is the first update due if I start in April 2027?', 'On 7 August 2027, for the period from 6 April to 5 July 2027.'],
    ],
    related: ['/guides/late-payment-interest-on-invoices/', '/guides/moving-to-quickbooks-online/', '/guides/keeping-receipts-and-documents/'],
  }),

  local('uk', 'late-payment-interest-on-invoices', {
    nav: 'Late payment interest',
    card: 'United Kingdom: what you can charge a business that pays late, with the formula and an example.',
    title: 'Late payment interest on unpaid invoices',
    description: 'What you can charge a business customer in the UK that pays late: 8% plus the Bank of England base rate, a fixed sum of £40 to £100 and an example.',
    h1: 'Late payment interest', faded: 'on an unpaid invoice in the UK',
    lead: 'If another business pays you late, the law lets you charge interest and a fixed sum, even if your invoice does not mention either. Here is how to work it out.',
    minutes: 4, service: '/services/accounts-receivable-and-payable/',
    ask: ['Too many open invoices?', 'We match every payment with its invoice and send you a list of what is overdue each month. Whether you charge interest is your decision.'],
    cover: photo('charts'),
    sections: [
      {
        h: 'When an invoice is late', short: 'When it is late',
        body: [
          'If you agreed a payment date, the invoice is late after that date. Between businesses it must usually be within 60 days. A longer time is possible if it is fair to both sides. For public authorities it is 30 days.',
          'If you agreed nothing, the payment is late 30 days after the customer received the invoice, or 30 days after you delivered if that was later ([GOV.UK](https://www.gov.uk/late-commercial-payments-interest-debt-recovery)).',
          'All of this applies between businesses. It does not apply to private customers.',
        ],
      },
      {
        h: 'How much interest you can charge', short: 'The interest',
        body: [
          'Statutory interest is **8% plus the Bank of England base rate**, per year. If your contract sets a different rate, that rate applies instead.',
          'The base rate is fixed for half a year at a time ([legislation.gov.uk](https://www.legislation.gov.uk/uksi/2002/1675/made)):',
          [
            'Interest that starts between 1 January and 30 June: the base rate of the 31 December before',
            'Interest that starts between 1 July and 31 December: the base rate of the 30 June before',
          ],
          'The Bank of England publishes the [current rate and all earlier ones](https://www.bankofengland.co.uk/boeapps/database/Bank-Rate.asp).',
        ],
      },
      {
        h: 'The fixed sum on top', short: 'The fixed sum',
        body: [
          'You can also claim a fixed sum for the cost of recovering the debt, once for each late payment.',
          sheet('Fixed sum', 'Per late payment', ['Amount of the debt', 'You can charge'], [
            ['Up to £999.99', '£40'],
            ['£1,000 to £9,999.99', '£70'],
            ['£10,000 or more', '£100'],
          ], 'Source: GOV.UK.'),
          'If recovering the debt cost you more, you can also claim reasonable costs.',
        ],
      },
      {
        h: 'An example', short: 'Example',
        body: [
          'An invoice for £2,000 is paid 45 days late. For the example we assume a base rate of 4%, so the interest is 12% per year.',
          sheet('Late payment charge', 'Invoice of £2,000, 45 days late', ['Step', 'Amount'], [
            ['Interest per year: £2,000 × 12%', '£240.00'],
            ['Interest per day: £240 ÷ 365', '£0.66'],
            ['Interest for 45 days', '£29.70'],
            ['Fixed sum for a debt of £2,000', '£70.00'],
            { total: true, cells: ['Late payment charge', '£99.70'] },
          ], 'Example with an assumed base rate of 4%, worked out the way GOV.UK shows it.'),
        ],
      },
      {
        h: 'How to charge it', short: 'How to charge it',
        body: [
          { steps: [
            'Check the due date and the day the money arrived. Both should be in your books.',
            'Remind the customer first. Many late invoices are simply forgotten.',
            'Send a new invoice for the interest and the fixed sum, with the original invoice number and the calculation.',
            'Record it separately from your sales, so that your turnover still shows what you sold.',
          ] },
          'In QuickBooks Online, the [accounts receivable aging report](/guides/accounts-receivable-aging-report/) shows which invoices are overdue and by how many days.',
        ],
      },
      sources(
        '[GOV.UK: Late commercial payments, charging interest and debt recovery](https://www.gov.uk/late-commercial-payments-interest-debt-recovery)',
        '[The Late Payment of Commercial Debts (Rate of Interest) (No. 3) Order 2002](https://www.legislation.gov.uk/uksi/2002/1675/made)',
      ),
    ],
    faq: [
      ['Can I charge interest if my invoice does not mention it?', 'Yes, between businesses. The right comes from the law and not from the invoice. If your contract sets another rate, that one applies.'],
      ['Can I charge late payment interest to a private customer?', 'Not under these rules. They cover payments between businesses and by public authorities.'],
      ['When does an invoice without a due date become late?', '30 days after the customer received it, or 30 days after you delivered if that was later.'],
    ],
    related: ['/guides/making-tax-digital-for-income-tax/', '/guides/accounts-receivable-aging-report/', '/guides/cash-flow-vs-profit/'],
  }),

  // ---------- United Arab Emirates ----------
  local('uae', 'e-invoicing-for-small-businesses', {
    nav: 'E-invoicing in the UAE',
    card: 'United Arab Emirates: provider by 31 March 2027, in use by 1 July 2027. What to do, step by step.',
    title: 'UAE e-invoicing 2027 for small businesses',
    description: 'E-invoicing in the UAE for businesses below AED 50 million: provider by 31 March 2027, in use by 1 July 2027. Who is covered, penalties and what to prepare.',
    h1: 'E-invoicing in the UAE', faded: 'what small businesses have to do by July 2027',
    lead: 'From 2027, invoices between businesses in the UAE are sent electronically through an accredited provider. For businesses below AED 50 million, the first date is 31 March 2027.',
    minutes: 6, service: '/services/accounts-receivable-and-payable/',
    ask: ['Are your books ready for e-invoicing?', 'We keep customers, tax numbers and invoices in QuickBooks Online complete, so your provider gets clean data. The contract with the provider stays yours.'],
    cover: photo('setup'),
    sections: [
      {
        h: 'The dates', short: 'The dates',
        body: [
          'There are two dates for every business: one for appointing the provider and one for using the system ([Ministry of Finance](https://mof.gov.ae/wp-content/uploads/2026/10/UAE-Electronic-Invoicing-Guidelines_En.pdf)).',
          sheet('E-invoicing dates', 'By annual revenue', ['Who', 'Provider by', 'In use by'], [
            ['Business, AED 50 million or more', '30 October 2026', '1 January 2027'],
            ['Business, below AED 50 million', '31 March 2027', '1 July 2027'],
            ['Government entity', '31 March 2027', '1 October 2027'],
          ], 'Source: UAE Ministry of Finance, Electronic Invoicing Guidelines, version 2.1.'),
          '**New businesses** appoint a provider and finish the connection before they issue their first invoice, whatever the day they were set up. You can also start voluntarily before your date. Penalties only apply from the day you have to use it.',
        ],
      },
      {
        h: 'Who is covered, and who is not', short: 'Who is covered',
        body: [
          'Everyone who does business in the UAE is covered, **also without a VAT registration**. What counts is who the invoice goes to:',
          [
            'Sales to other businesses: covered',
            'Sales to the government: covered',
            'Sales to private persons: not covered',
          ],
          'Some transactions are left out, among them financial services that are exempt from VAT and certain airline services.',
          'If you are not registered with the Federal Tax Authority for any tax, you still need a Tax Identification Number (TIN). You get it through EmaraTax. If you have a TRN, your TIN is its first 10 digits.',
        ],
      },
      {
        h: 'What an e-invoice is', short: 'What it is',
        body: [
          'An e-invoice is a data file in XML format that both systems can read. A PDF sent by email is not one.',
          'It takes this way:',
          { steps: [
            'You create the invoice in your software and it goes to your provider.',
            'Your provider checks it and turns it into the UAE standard format.',
            'It sends the invoice to the provider of your customer and reports the tax data to the authority at the same time.',
            'Your customer receives the invoice from their own provider.',
          ] },
          'If your customer has not started yet, a normal tax invoice, for example as a PDF, is needed in addition.',
        ],
      },
      {
        h: 'What it costs to be late', short: 'Penalties',
        body: [
          'The penalty is **AED 5,000 for each month or part of a month** of delay. It also applies if you have not appointed a provider in time ([Federal Tax Authority](https://tax.gov.ae/en/media.centre/news/federal.tax.authority.calls.on.persons.subject.to.einvoicing.to.comply.wit.the.prescribed.legal.deadlines.and.avoid.administrative.penalties.aspx)).',
        ],
      },
      {
        h: 'What to do before 31 March 2027', short: 'What to do now',
        body: [
          { steps: [
            'Work out your annual revenue. It decides which of the dates is yours.',
            'Clean up your customer list: legal name, address, and TRN or TIN of every business customer.',
            'Check your products and services: a clear description and the right VAT treatment for each.',
            'Choose a provider from the list on the website of the Ministry of Finance. You can only have one, for the invoices you send and for those you receive.',
            'Sign the contract, then start the connection yourself in EmaraTax, under the tile E-Invoicing.',
            'Test with a few invoices before 1 July 2027, sent and received.',
          ] },
          { box: 'Ask how the invoices get from QuickBooks Online to the provider and how incoming ones get back, what happens when an invoice is rejected, and what each invoice costs.', title: 'Three questions for every provider' },
        ],
      },
      {
        h: 'How long e-invoices are kept', short: 'How long to keep them',
        body: [
          'E-invoices are kept electronically for 5 years after the tax period they belong to. For real estate, the guidelines of the Ministry name 7 years and the VAT rules 15 ([Cabinet Decision No. 52 of 2017, Article 71](https://tax.gov.ae/datafolder/Files/Legislation/2026/Law-No-8-of-2017-and-its-amendments--09-2026.pdf)), so plan with 15. With a tax audit or a dispute, 4 more years are added.',
          'For corporate tax, records are kept for 7 years. If you are subject to it, plan with the longer period.',
          'Ask your provider how long it stores them and how you get your data if you change to another one.',
        ],
      },
      sources(
        '[Ministry of Finance: UAE Electronic Invoicing Guidelines, version 2.1](https://mof.gov.ae/wp-content/uploads/2026/10/UAE-Electronic-Invoicing-Guidelines_En.pdf)',
        '[Federal Tax Authority: deadlines and penalties for e-invoicing](https://tax.gov.ae/en/media.centre/news/federal.tax.authority.calls.on.persons.subject.to.einvoicing.to.comply.wit.the.prescribed.legal.deadlines.and.avoid.administrative.penalties.aspx)',
        '[Ministry of Finance: e-invoicing](https://mof.gov.ae/en/about-us/initiatives/einvoicing/)',
      ),
    ],
    faq: [
      ['Do I need e-invoicing if I am not registered for VAT?', 'Yes, if you invoice other businesses or the government. The VAT registration does not matter. You need a TIN from the Federal Tax Authority.'],
      ['Is a PDF invoice an e-invoice?', 'No. An e-invoice is a data file in XML format that is sent through an accredited provider.'],
      ['Do I need e-invoices for private customers?', 'No. Sales to private persons are not covered.'],
      ['Can I have two providers, one for sales and one for purchases?', 'No. The guidelines allow only one provider for both.'],
    ],
    related: ['/guides/small-business-relief-corporate-tax/', '/guides/accounts-receivable-aging-report/', '/guides/keeping-receipts-and-documents/'],
  }),

  local('uae', 'small-business-relief-corporate-tax', {
    nav: 'Small Business Relief',
    card: 'United Arab Emirates: no corporate tax up to AED 3 million of revenue, now until the end of 2029.',
    title: 'UAE Small Business Relief until 2029',
    description: 'Small Business Relief in the UAE now runs until 31 December 2029. Who can use it up to AED 3 million of revenue, who cannot, and which records you need.',
    h1: 'Small Business Relief', faded: 'corporate tax in the UAE until 2029',
    lead: 'Businesses with revenue of up to AED 3 million can choose to be treated as having no taxable income. The relief was to end in 2026. It now runs until the end of 2029.',
    minutes: 5, service: '/services/year-end-close/',
    ask: ['Close to AED 3 million?', 'We keep your books in QuickBooks Online and close every month, so you see early where your revenue stands. Your {{adviser}} makes the election in the return.'],
    cover: photo('annual'),
    sections: [
      {
        h: 'What the relief does', short: 'What it does',
        body: [
          'A business that uses Small Business Relief is treated as having no taxable income for the tax period. It pays no corporate tax for it, does not have to calculate its taxable income and files a simplified return ([Federal Tax Authority](https://tax.gov.ae/Datafolder/Files/Guides/CT/Small%20Business%20Relief%20Guide%20-%20EN%20-%2029%2008%202023.pdf)).',
          'VAT is separate. The relief changes nothing about it.',
        ],
      },
      {
        h: 'What is new: until the end of 2029', short: 'Until 2029',
        body: [
          'At first, the relief applied to tax periods that end on or before 31 December 2026. Ministerial Decision No. 131 of 2026 replaced this date with **31 December 2029** ([Ministry of Finance](https://mof.gov.ae/en/news/ministry-of-finance-announces-extension-of-small-business-relief-for-corporate-tax-purposes-until-31-december-2029/)).',
          'The limit of AED 3 million has not changed. The guide of the Federal Tax Authority dates from August 2023 and still names the old date.',
        ],
      },
      {
        h: 'Who can use it', short: 'Who can use it',
        body: [
          [
            'You are a resident person for UAE corporate tax, as a company or as an individual.',
            'Your revenue is not above AED 3 million in this tax period.',
            'It was not above AED 3 million in any earlier tax period either. Periods count from those that began on or after 1 June 2023.',
          ],
          '**Revenue is not profit.** It is all the income of the period before costs, also from the sale of an asset. A business that makes a loss with AED 3.2 million of revenue cannot use the relief.',
          { box: 'Once your revenue has been above AED 3 million in one tax period, the relief is gone for good, even if revenue falls again later.', title: 'One year is enough' },
        ],
      },
      {
        h: 'Who cannot', short: 'Who cannot',
        body: [
          [
            '**Qualifying Free Zone Persons.** They have rules and a rate of their own.',
            '**Members of a multinational group** as defined in the rules on country-by-country reporting.',
            '**Businesses split up on purpose** to stay below the limit. The tax then has to be paid after all, with penalties.',
          ],
        ],
      },
      {
        h: 'What you still have to do', short: 'What you still do',
        body: [
          { steps: [
            'Register for corporate tax with the Federal Tax Authority.',
            'File the return within nine months after the end of the tax period. For the year 2026 that is by 30 September 2027.',
            'Choose the relief in that return, again for every period. After the return has been submitted without it, it cannot be claimed for that period.',
            'Keep the records that show your revenue.',
          ] },
        ],
      },
      {
        h: 'Which records you need', short: 'Records',
        body: [
          'You must be able to show that your revenue was not above the limit, in this period and in all earlier ones. The Federal Tax Authority names as examples:',
          [
            'Bank statements',
            'Sales ledgers',
            'Invoices and records of daily earnings',
            'Order records and delivery notes',
          ],
          'They are kept for 7 years after the end of the tax period. Scans are allowed if they can be read and handed over on request.',
          'You may prepare your financial statements on a cash basis. Our guide explains the difference between [cash and accrual accounting](/guides/cash-vs-accrual-accounting/).',
        ],
      },
      {
        h: 'When it can be better not to use it', short: 'When not to',
        body: [
          'The relief is a choice. If you made a loss and use the relief, the loss of that period cannot be carried forward to later years. Losses from earlier periods are kept.',
          'So in a year with a loss, or when you expect to pass AED 3 million soon, talk to your {{adviser}} before the return is filed.',
        ],
      },
      sources(
        '[Ministry of Finance: extension of Small Business Relief until 31 December 2029](https://mof.gov.ae/en/news/ministry-of-finance-announces-extension-of-small-business-relief-for-corporate-tax-purposes-until-31-december-2029/)',
        '[Ministerial Decision No. 131 of 2026](https://mof.gov.ae/wp-content/uploads/2026/08/Ministerial-Decision-No.-131-of-2026-Amending-Certain-Provisions-of-Ministerial-Decision-No.-73-of-2023-on-Small-Business-Relief-for-the-Purposes-of-Federal-Decree-Law-No.-47-of-2022-EN.pdf)',
        '[Federal Tax Authority: Small Business Relief guide](https://tax.gov.ae/Datafolder/Files/Guides/CT/Small%20Business%20Relief%20Guide%20-%20EN%20-%2029%2008%202023.pdf)',
        '[Federal Tax Authority: corporate tax return and records](https://tax.gov.ae/en/media.centre/news/pr.28082025.aspx)',
      ),
    ],
    faq: [
      ['Does Small Business Relief end in 2026?', 'No. It was extended and now applies to tax periods that end on or before 31 December 2029.'],
      ['Do I still have to register for corporate tax?', 'Yes. The relief is chosen in the tax return, and for that you need a registration.'],
      ['Is the limit of AED 3 million about revenue or profit?', 'About revenue: all income of the period before costs.'],
      ['Can a free zone company use it?', 'Not if it is a Qualifying Free Zone Person. Other free zone companies can if they meet the conditions. Ask your {{adviser}} which of the two you are.'],
    ],
    related: ['/guides/e-invoicing-for-small-businesses/', '/guides/cash-vs-accrual-accounting/', '/guides/year-end-checklist-for-your-books/'],
  }),
];
