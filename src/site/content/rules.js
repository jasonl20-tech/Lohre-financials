// What the law of each country asks of the books, shown on the service pages of that country only.
//
// Every figure and date here was read in the official source linked next to it, in December 2026. Rules for this file:
// no figure without its official source, the exceptions that the source names are named too, and no rates that the
// source does not give. These rules change: read them again every year, then change CHECKED.
const CHECKED = 'December 2026';
const LEAD = `Taken from the official sources in ${CHECKED}. What applies to your business is decided by your {{adviser}}.`;

export const country = (h2, faded, ...cols) => ({ h2, faded, lead: LEAD, cols });

export const RULES = {
  records: {
    us: country('How long to keep records', 'in the US.',
      {
        h3: 'What the IRS says',
        p: 'The IRS counts from the day a return was filed. How long it can ask for the records depends on the case ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/how-long-should-i-keep-records)).',
        ticks: ['3 years, if none of the cases below applies', '6 years, if income was left out that is more than 25% of the gross income on the return', '7 years, after a claim for worthless securities or a bad debt', 'No limit, if no return was filed or the return was fraudulent'],
      },
      {
        h3: 'Employees and property',
        p: [
          'Employment tax records have a period of their own: at least 4 years after the tax became due or was paid, whichever is later.',
          'Records about property are kept until the period ends for the year in which the property is sold or given away. They show its cost and its depreciation.',
        ],
      }),
    uk: country('Records a limited company', 'has to keep.',
      {
        h3: 'For how long',
        p: [
          'A limited company keeps its records for 6 years from the end of the last financial year they relate to ([GOV.UK](https://www.gov.uk/running-a-limited-company/company-and-accounting-records)).',
          'They are kept longer if a transaction covers more than one accounting period, if the company bought something it expects to last more than 6 years, if the Company Tax Return was sent late, or if HMRC has started a compliance check.',
        ],
      },
      {
        h3: 'What belongs in them',
        p: 'HMRC can fine a company £3,000 if it does not keep accounting records, and its director can be disqualified.',
        ticks: ['All money received and spent', 'What the company owns', 'What it owes and is owed', 'Stock at the end of the financial year', 'All goods bought and sold'],
      }),
    uae: country('How long to keep records', 'in the UAE.',
      {
        h3: 'Corporate tax',
        p: [
          'Records are kept for at least 7 years after the end of the tax period they relate to. This also applies to businesses that are exempt from corporate tax ([Federal Tax Authority](https://tax.gov.ae/en/media.centre/news/pr.28082025.aspx)).',
          'They include the transactions of the period, the assets with every purchase and sale, the liabilities and the shares held at its end.',
        ],
      },
      {
        h3: 'VAT',
        p: [
          'Accounting records are kept for 5 years after the tax period they relate to ([Cabinet Decision No. 74 of 2023](https://tax.gov.ae/Datafolder/Files/Legislation/Cabinet%20Decision%20No.%2074%20of%202023%20on%20Executive%20Regulation%20of%20Federal%20Decree-Law%20No.%2028%20of%202022%20on%20Tax%20Procedures%20-%20For%20Publishing.pdf)). Real estate records, tax audits and disputes have longer periods.',
          'One set of books serves both taxes, so the longer period decides.',
        ],
      }),
  },

  invoices: {
    us: country('Contractors you pay', 'in the US.',
      {
        h3: 'Form 1099-NEC',
        p: [
          'A business reports what it paid to a contractor on Form 1099-NEC. For payments made in 2026 this starts at $2,000 in the year. Before, it started at $600 ([IRS](https://www.irs.gov/instructions/i1099mec)).',
          'The form is due by January 31, to the contractor and to the IRS. In 2027 that is a Sunday, so the next business day counts: February 1, 2027. Our guide shows [who gets a 1099-NEC](/guides/form-1099-nec-for-contractors/).',
        ],
      },
      {
        h3: 'What is left out',
        p: 'Payments by credit card or through a payment network are reported by the payment company, not by you. Payments to corporations are left out too, except in the cases the IRS lists, such as legal services. So the books have to show who was paid and how.',
        ticks: ['Every contractor set up as a vendor of its own', 'Each payment recorded with the way it was paid', 'The total per contractor ready for your {{adviser}}'],
      }),
    uk: country('When a customer pays late', 'in the UK.',
      {
        h3: 'Interest',
        p: [
          'Between businesses you can charge statutory interest on a late payment: 8% plus the Bank of England base rate. You cannot if your contract sets a different rate ([GOV.UK](https://www.gov.uk/late-commercial-payments-interest-debt-recovery/charging-interest-commercial-debt)).',
          'Whether you charge it is your decision. The books show the invoice, its due date and the day the money arrived. Our guide has [an example with the formula](/guides/late-payment-interest-on-invoices/).',
        ],
      },
      {
        h3: 'A fixed sum for your costs',
        p: 'On top of the interest you can claim a fixed sum once for each late payment ([GOV.UK](https://www.gov.uk/late-commercial-payments-interest-debt-recovery/claim-debt-recovery-costs)).',
        ticks: ['£40 for a debt of up to £999.99', '£70 for a debt of £1,000 to £9,999.99', '£100 for a debt of £10,000 or more'],
      }),
    uae: country('Electronic invoices', 'become mandatory in 2027.',
      {
        h3: 'The dates',
        p: 'Invoices between businesses are then issued and received electronically, through an accredited service provider ([Federal Tax Authority](https://tax.gov.ae/en/media.centre/news/federal.tax.authority.calls.on.persons.subject.to.einvoicing.to.comply.wit.the.prescribed.legal.deadlines.and.avoid.administrative.penalties.aspx)).',
        ticks: ['Annual revenue of AED 50 million or more: from 1 January 2027', 'Annual revenue below AED 50 million: provider appointed by 31 March 2027, in use by 1 July 2027', 'Being late costs AED 5,000 for each month or part of a month'],
      },
      {
        h3: 'What is covered',
        p: [
          'Sales to businesses and to the government are covered. Sales to private persons are not, and some transactions are excluded ([Ministry of Finance](https://mof.gov.ae/wp-content/uploads/2026/10/UAE-Electronic-Invoicing-Guidelines_En.pdf)).',
          'Before you appoint a provider, ask how its invoices reach QuickBooks Online, so that nothing has to be typed twice. Our guide goes through [e-invoicing step by step](/guides/e-invoicing-for-small-businesses/).',
        ],
      }),
  },

  tax: {
    us: country('Sales tax', 'is different in every state.',
      {
        h3: 'Selling into other states',
        p: [
          'Sales tax varies from state to state and from city to city ([SBA](https://www.sba.gov/counseling/launch-your-business/)). Since the Supreme Court decision South Dakota v. Wayfair of 2018, a state can ask you to collect its tax although you have no office or warehouse there.',
          'From which amount of sales this applies is set by each state. That is why it helps to see your sales by state in QuickBooks.',
        ],
      },
      {
        h3: 'Two examples',
        p: [
          '**Texas:** a seller from outside the state needs no permit while its total Texas revenue of the preceding twelve calendar months is below $500,000. Non-taxable sales count too ([Texas Comptroller](https://comptroller.texas.gov/taxes/sales/remote-sellers.php)).',
          '**California:** a seller from outside the state registers once its sales of goods for delivery in California are above $500,000 in the preceding or current calendar year ([CDTFA](https://cdtfa.ca.gov/industry/wayfair/)).',
        ],
      }),
    uk: country('VAT in the UK', 'and what it asks of your records.',
      {
        h3: 'Registration and returns',
        p: [
          'A business must register when its taxable turnover of the last 12 months goes over £90,000, or when it expects to go over £90,000 in the next 30 days. Below that it can register voluntarily ([GOV.UK](https://www.gov.uk/register-for-vat)).',
          'A quarterly return is due online one calendar month and 7 days after the end of the accounting period, and the payment must have reached HMRC by the same day ([GOV.UK](https://www.gov.uk/vat-returns/deadlines)). The Annual Accounting Scheme has [its own dates](https://www.gov.uk/vat-annual-accounting-scheme/return-and-payment-deadlines).',
        ],
      },
      {
        h3: 'Digital records',
        p: 'Under Making Tax Digital, these records are kept digitally unless the business is exempt ([GOV.UK](https://www.gov.uk/charge-reclaim-record-vat/keeping-vat-records)).',
        ticks: ['VAT on everything you sell and buy', 'Time and value of every sale and purchase, without VAT', 'Reverse charge transactions', 'Changes made to a return', 'The VAT schemes you use'],
      }),
    uae: country('VAT in the UAE', 'and what it asks of your records.',
      {
        h3: 'Registration',
        p: [
          'A business must register when its taxable supplies and imports were above AED 375,000 in the previous 12 months, or will be in the next 30 days. This limit does not apply to foreign businesses ([Federal Tax Authority](https://tax.gov.ae/en/taxes/Vat/vat.topics/registration.for.vat.aspx)).',
          'Above AED 187,500 it can register voluntarily. Here its taxable expenses can be counted instead.',
        ],
      },
      {
        h3: 'Return and payment',
        p: [
          'The return is filed and the VAT paid within 28 days from the end of the tax period ([Federal Tax Authority](https://tax.gov.ae/en/taxes/Vat/vat.topics/filing.vat.returns.and.making.payments.aspx)).',
          'That is short. If the last month of the period is closed quickly, your {{adviser}} has time to check the figures before the day comes.',
        ],
      }),
  },

  yearEnd: {
    us: country('When the federal return', 'is due.',
      {
        h3: 'By type of business',
        p: 'The day depends on the form your business files and on the last day of its tax year. If it falls on a weekend or a legal holiday, the next business day counts.',
        ticks: [
          'Corporation, [Form 1120](https://www.irs.gov/instructions/i1120): 15th day of the 4th month after the tax year ends, April 15 for a calendar year',
          'Corporation with a tax year ending June 30: 15th day of the 3rd month',
          'S corporation, [Form 1120-S](https://www.irs.gov/instructions/i1120s): 15th day of the 3rd month, March 15 for a calendar year',
          'Partnership, [Form 1065](https://www.irs.gov/instructions/i1065): 15th day of the 3rd month, March 15 for a calendar year',
        ],
      },
      {
        h3: 'If it gets tight',
        p: [
          'More time to file can be requested with Form 7004, by the regular due date of the return. Interest is charged on tax paid late even if the extension is granted ([IRS](https://www.irs.gov/instructions/i1120)).',
          'So your {{adviser}} needs good figures before the first date, not only before the second. State returns have dates of their own. An LLC with one owner abroad files [Form 5472](/guides/foreign-owned-llc-form-5472/).',
        ],
      }),
    uk: country('The dates', 'after your financial year ends.',
      {
        h3: 'Private limited companies',
        p: 'Three different days follow the end of the year ([GOV.UK](https://www.gov.uk/prepare-file-annual-accounts-for-limited-company)).',
        ticks: ['Annual accounts to Companies House: 9 months after the financial year ends', 'The very first accounts: 21 months after the company was registered', 'Corporation Tax paid: 9 months and 1 day after the accounting period ends', 'Company Tax Return: 12 months after the accounting period ends'],
      },
      {
        h3: 'What late accounts cost',
        p: 'Companies House sends the penalty automatically. It is doubled if the accounts are late two years in a row ([GOV.UK](https://www.gov.uk/annual-accounts/penalties-for-late-filing)).',
        ticks: ['Up to 1 month late: £150', '1 to 3 months: £375', '3 to 6 months: £750', 'More than 6 months: £1,500'],
      }),
    uae: country('Corporate tax', 'after your financial year ends.',
      {
        h3: 'Return and payment',
        p: [
          'The return is filed and the tax paid within nine months after the end of the tax period ([Federal Tax Authority](https://tax.gov.ae/en/media.centre/news/pr.28082025.aspx)). For a year that ends on 31 December 2026, the last day is 30 September 2027.',
          'Both have the same day. There is no later date for the payment. Up to AED 3 million of revenue, [Small Business Relief](/guides/small-business-relief-corporate-tax/) may apply.',
        ],
      },
      {
        h3: 'What the return is built on',
        p: 'The Federal Tax Authority can ask for the records behind the return. They come from the books, so they should be complete before the return is filed.',
        ticks: ['The transactions of the tax period', 'Assets, with every purchase and sale', 'Liabilities', 'Shares held at the end of the period'],
      }),
  },

  setup: {
    us: country('Cash or accrual:', 'decided before the setup.',
      {
        h3: 'The method is chosen once',
        p: [
          'You choose an accounting method with your first tax return. To change it later, you generally need the approval of the IRS ([IRS Publication 538](https://www.irs.gov/publications/p538)).',
          'So we ask your {{adviser}} for the method before we set up the file, not after the first year.',
        ],
      },
      {
        h3: 'What it changes in the books',
        p: 'Under the accrual method, income counts in the year it is earned and costs in the year they are incurred, whenever the money moves. QuickBooks Online can show its reports by either method. Our guide compares them: [cash and accrual accounting](/guides/cash-vs-accrual-accounting/).',
      }),
    uk: country('Sole traders and landlords:', 'digital records for Income Tax.',
      {
        h3: 'Who has to start, and when',
        p: 'Making Tax Digital for Income Tax applies to sole traders and landlords who are registered for Self Assessment. The start depends on the qualifying income of an earlier tax year ([GOV.UK](https://www.gov.uk/guidance/find-out-if-and-when-you-need-to-use-making-tax-digital-for-income-tax)).',
        ticks: ['Over £50,000 in 2024 to 2025: since 6 April 2026', 'Over £30,000 in 2025 to 2026: from 6 April 2027', 'Over £20,000 in 2026 to 2027: from 6 April 2028'],
      },
      {
        h3: 'What it means for the setup',
        p: [
          'If one of these dates is yours, the books should be digital from the first day of that tax year. Opening balances are then entered as of 6 April and not in the middle of a year.',
          'Limited companies are not part of it. They pay Corporation Tax. Our guide lists [the dates and what to prepare](/guides/making-tax-digital-for-income-tax/).',
        ],
      }),
    uae: country('Cash or accrual:', 'decided before the setup.',
      {
        h3: 'The limit for the cash basis',
        p: [
          'For corporate tax, a business may prepare its financial statements on a cash basis while its revenue is not above AED 3 million. Above that it uses the accrual basis, unless the Federal Tax Authority approves an exception ([Ministerial Decision No. 114 of 2023](https://mof.gov.ae/wp-content/uploads/2023/05/Ministerial-Decision-No.-114-of-2023-on-the-Accounting-Standards-and-Methods-for-Corporate-Tax-Purposes.pdf)).',
          'The same decision lets businesses with revenue of up to AED 50 million apply IFRS for SMEs instead of full IFRS.',
        ],
      },
      {
        h3: 'What it means for the setup',
        p: 'If your revenue is close to the limit, it is easier to start on the accrual basis than to change later. We ask your {{adviser}} before we set up the file. Our guide compares both: [cash and accrual accounting](/guides/cash-vs-accrual-accounting/).',
      }),
  },
};
