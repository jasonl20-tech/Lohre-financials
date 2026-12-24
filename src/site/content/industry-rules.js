// What the law of each country asks of an industry, shown on the industry pages of that country only.
// The topic is the last part of the page's address. The rules for this file are the same as in rules.js:
// every figure and date was read in the official source linked next to it, in December 2026, and is read again every year.
import { country } from './rules.js';

const UAE_VAT = 'https://tax.gov.ae/datafolder/Files/Legislation/2026/Law-No-8-of-2017-and-its-amendments--09-2026.pdf';
const UAE_VAT_LAW = 'https://tax.gov.ae/DataFolder/Files/Pdf/VAT-Decree-Law-No-8-of-2017.pdf';
const UAE_REGISTRATION = 'https://tax.gov.ae/Datafolder/Files/Legislation/FTA%20Decision%20No.%203%20of%202024%20on%20Registration%20Timeline%20for%20Corporate%20Tax%20-%20For%20publishing.pdf';
const IRS_1099 = 'https://www.irs.gov/instructions/i1099mec';

export const INDUSTRY_RULES = {
  'online-shops': {
    us: country('Selling through a marketplace', 'in the US.',
      {
        h3: 'Who collects the sales tax',
        p: [
          'In Texas, the marketplace collects and reports the sales tax on the orders it brings you, and has to certify this to you. A seller based in Texas still needs a permit and files its own returns ([Texas Comptroller](https://comptroller.texas.gov/taxes/sales/marketplace-providers-sellers.php)).',
          'In California, the marketplace is generally responsible for the tax on its sales too ([CDTFA](https://www.cdtfa.ca.gov/industry/MPFAct.htm)). Orders from your own shop are not covered by this. So the books have to show the two channels apart.',
        ],
      },
      {
        h3: 'Form 1099-K',
        p: [
          'Payment apps and marketplaces report what you received on Form 1099-K once it is more than $20,000 and more than 200 transactions in the year. They may also send it for less ([IRS](https://www.irs.gov/businesses/understanding-your-form-1099-k)).',
          'The form shows the gross amount, before fees and refunds. If your books only hold the net payouts, the two figures cannot be compared.',
        ],
      }),
    uk: country('Selling to customers', 'in the UK.',
      {
        h3: 'VAT, if your business is abroad',
        p: [
          'A business based outside the UK has to register for VAT when it supplies goods or services to the UK, whatever its turnover. The threshold of £90,000 is for businesses based in the UK ([GOV.UK](https://www.gov.uk/register-for-vat)).',
          'If goods worth up to £135 are sent from abroad and sold through an online marketplace to customers in Great Britain, the marketplace charges and accounts for the VAT. The exception is a business customer who has given its VAT number ([GOV.UK](https://www.gov.uk/guidance/vat-and-overseas-goods-sold-to-customers-in-the-uk-using-online-marketplaces)).',
        ],
      },
      {
        h3: 'What platforms report to HMRC',
        p: [
          'Digital platforms report the income of their sellers to HMRC every January and give each seller a copy. Left out are sellers with fewer than 30 sales of goods that brought in less than €2,000 in the calendar year ([GOV.UK](https://www.gov.uk/guidance/selling-goods-or-services-on-a-digital-platform)).',
          'The report covers a calendar year and is shown after fees. Your books should be able to show both, so that the two can be compared.',
        ],
      }),
    uae: country('Invoices and records of an online shop', 'in the UAE.',
      {
        h3: 'What your customer gets',
        p: `A private customer needs only a simplified tax invoice. So does a VAT-registered business if the order is not above AED 10,000. Published prices include the VAT ([Cabinet Decision No. 52 of 2017, Articles 27 and 59](${UAE_VAT})).`,
        ticks: ['The words “Tax Invoice”', 'Your name, address and tax registration number', 'The date and what was sold', 'The total and the VAT in dirhams'],
      },
      {
        h3: 'Sales by emirate',
        p: [
          'Your records have to show the emirate each sale belongs to. As a rule that is the emirate of your own establishment. Once you sell more than AED 100 million online in a calendar year, it is the emirate in which the customer received the supply (Article 72 of the same decision).',
          'E-invoicing does not cover sales to private persons. If you also sell to businesses, see our guide to [e-invoicing in the UAE](/guides/e-invoicing-for-small-businesses/).',
        ],
      }),
  },

  'software-and-saas': {
    us: country('Development costs and sales tax', 'in the US.',
      {
        h3: 'Research and development',
        p: [
          'For tax years that begin after December 31, 2024, the costs of research in the United States can be deducted in the year they are paid or incurred. A company can also choose to spread them over at least 60 months ([IRS](https://www.irs.gov/instructions/i6765)).',
          'Research carried out abroad is spread over 15 years ([IRS](https://www.irs.gov/irb/2025-38_IRB)). So the books should show developers in the US and developers abroad in separate accounts.',
        ],
      },
      {
        h3: 'Sales tax on software',
        p: [
          'Whether software and online services are taxed is decided by each state. Texas, for example, taxes data processing: entering, storing, manipulating or retrieving a customer\'s data ([Texas Comptroller](https://comptroller.texas.gov/taxes/publications/94-127.php)).',
          'Your {{adviser}} decides what applies to your product. For that, your sales have to be visible by state.',
        ],
      }),
    uk: country('Tax relief for research and development', 'in the UK.',
      {
        h3: 'What it is worth',
        p: [
          'For accounting periods that begin on or after 1 April 2024, most companies claim under the merged scheme. The credit is 20% of the qualifying costs and is itself taxed as trading income. Loss-making companies that spend a large share of their costs on research have a scheme of their own ([GOV.UK](https://www.gov.uk/guidance/research-and-development-rd-tax-relief-the-merged-scheme-and-enhanced-rd-intensive-support)).',
        ],
      },
      {
        h3: 'What has to be sent, and when',
        p: 'Two forms can come before the claim. If one is missing, the claim is not valid.',
        ticks: [
          'Claim notification, if you claim for the first time or your last claim is more than 3 years back: within 6 months after the end of the period of account. It is no longer needed for claims made on or after 1 April 2027 ([GOV.UK](https://www.gov.uk/guidance/tell-hmrc-that-youre-planning-to-claim-research-and-development-rd-tax-relief))',
          'Additional information form, with the costs and a description of the projects: for every claim ([GOV.UK](https://www.gov.uk/guidance/submit-detailed-information-before-you-claim-research-and-development-rd-tax-relief))',
        ],
      }),
    uae: country('VAT on software sold abroad', 'from the UAE.',
      {
        h3: 'When the rate is 0%',
        p: `Services to a customer abroad are zero-rated if the conditions of Article 31 are met ([Cabinet Decision No. 52 of 2017](${UAE_VAT})). The main ones are:`,
        ticks: ['The customer has no place of residence in a GCC state that applies the common VAT rules', 'The customer is outside the UAE when the service is performed', 'The service is not directly connected with real estate or movable goods in the UAE'],
      },
      {
        h3: 'What the books have to show',
        p: [
          'Software sold to customers inside the UAE carries 5%. So each customer needs a country and an address in QuickBooks, and sales at 0% and at 5% are kept apart from the first invoice.',
          'If the location of a customer is not on record, nobody can later show why no VAT was charged. Which sales qualify is decided by your {{adviser}}.',
        ],
      }),
  },

  'agencies-and-consultancies': {
    us: country('Freelancer or employee?', 'What the IRS looks at.',
      {
        h3: 'Three questions',
        p: 'The IRS looks at how much control you have over the work. No single point decides, the whole relationship counts ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/independent-contractor-self-employed-or-employee)).',
        ticks: ['Behavior: do you decide what is done and how?', 'Money: who pays expenses, who provides the tools, how is the person paid?', 'Relationship: is there a contract, are there benefits, does the work go on?'],
      },
      {
        h3: 'What you need from each freelancer',
        p: [
          'Ask for Form W-9 before the first payment. It tells you whether the payments have to be reported at all. If a freelancer gives no taxpayer number, you hold back 24% and send it to the IRS ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/backup-withholding)).',
          'For 2026, payments of $2,000 or more go on [Form 1099-NEC](/guides/form-1099-nec-for-contractors/).',
        ],
      }),
    uk: country('Freelancers with their own company:', 'the off-payroll rules.',
      {
        h3: 'Who decides',
        p: [
          'If a freelancer works through a company of their own, somebody has to decide whether they would count as your employee for tax. For a medium or large client that is the client. For a small client outside the public sector it is the freelancer\'s own company ([GOV.UK](https://www.gov.uk/guidance/understanding-off-payroll-working-ir35)).',
          'The size limits are listed [by HMRC](https://www.gov.uk/guidance/off-payroll-working-for-clients). They are checked before each tax year. A small client has to confirm its size when asked.',
        ],
      },
      {
        h3: 'What it means for your books',
        p: 'If the rules apply, Income Tax and National Insurance are deducted before the freelancer\'s company is paid. An invoice booked as a normal supplier bill would then be wrong.',
        ticks: ['Freelancers with a company kept apart from sole traders', 'The decision filed with the first invoice', 'Totals per person and tax year'],
      }),
    uae: country('Costs you pass on to clients', 'and VAT in the UAE.',
      {
        h3: 'Reimbursement or disbursement',
        p: [
          'If you buy something in your own name and charge it on, it is a reimbursement. It is treated like your main service, so VAT is added to it.',
          'If you only pay a bill that is your client\'s own, it is a disbursement and outside the scope of VAT ([Federal Tax Authority, VATP013](https://tax.gov.ae/DataFolder/Files/Pdf/VATP013%20-%20Disbursements%20and%20Reimbursements.pdf)).',
        ],
      },
      {
        h3: 'What decides it',
        p: 'The Federal Tax Authority names several conditions. Two of them have to be visible in the books: in whose name the supplier\'s invoice is, and who was obliged to pay it.',
        ticks: ['Media budgets in an account of their own', 'The supplier\'s invoice attached to every cost you pass on', 'One way of doing it per client, agreed at the start'],
      }),
  },

  'real-estate': {
    us: country('Deposits and depreciation', 'in the US.',
      {
        h3: 'Security deposits',
        p: [
          'A deposit you may have to give back is not income. It becomes income in the year you keep it, for example because the tenant leaves early. If it is meant to be the last month\'s rent, it is advance rent and counts when you receive it ([IRS](https://www.irs.gov/taxtopics/tc414)).',
        ],
      },
      {
        h3: 'Depreciation',
        p: 'The cost of a building is spread over the years. Land is not depreciated, so the purchase price has to be split in the books.',
        ticks: ['Residential rental property: 27.5 years ([IRS](https://www.irs.gov/publications/p527))', 'Other business property: 39 years ([IRS](https://www.irs.gov/publications/p946))', 'A new roof: the same period as the building, counted from the day it is in service'],
      }),
    uk: country('Letting property', 'in the UK.',
      {
        h3: 'Mortgage interest',
        p: [
          'Individuals who let residential property cannot deduct mortgage interest from their rental income. They get a tax reduction at the basic rate of 20% instead ([GOV.UK](https://www.gov.uk/guidance/changes-to-tax-relief-for-residential-landlords-how-its-worked-out-including-case-studies)).',
          'Companies are not affected ([GOV.UK](https://www.gov.uk/guidance/income-tax-when-you-rent-out-a-property-working-out-your-rental-income)). In both cases the books have to split each loan payment into interest and repayment.',
        ],
      },
      {
        h3: 'Deposits and digital records',
        p: [
          'In England and Wales, a landlord places the deposit of a tenant in a protection scheme within 30 days of receiving it ([GOV.UK](https://www.gov.uk/deposit-protection-schemes-and-landlords)). It is the tenant\'s money and stays out of your income.',
          'Landlords with more than £30,000 of income from property and self-employment start with [Making Tax Digital for Income Tax](/guides/making-tax-digital-for-income-tax/) in April 2027.',
        ],
      }),
    uae: country('VAT on property', 'in the UAE.',
      {
        h3: 'It depends on the building',
        p: 'The rate follows the use of the property, for a sale and for a lease ([Federal Tax Authority](https://tax.gov.ae/DownloadOpenTextFile?fileUrl=en%2FVAT_VAT_Guides%2FReal_Estate_Guide%2FReal_Estate_Guide_VATGRE1_EN_19_04_2021_EN.pdf)).',
        ticks: ['Commercial property: 5%', 'New residential building, first supply within 3 years of completion: 0%', 'Residential building after that: exempt', 'Bare land: exempt'],
      },
      {
        h3: 'What it means for the books',
        p: [
          'In a building with shops below and flats above, each part has its own treatment. So income and costs are recorded by unit and not only by building. VAT on costs for exempt lettings cannot be claimed back in general.',
          `Records about real estate are kept for 15 years under the VAT rules ([Cabinet Decision No. 52 of 2017, Article 71](${UAE_VAT})).`,
        ],
      }),
  },

  'restaurants-and-hospitality': {
    us: country('Tips and service charges', 'in the US.',
      {
        h3: 'They are not the same',
        p: [
          'A tip is what the guest decides to give. A charge you add to the bill, for example for a large party, is not a tip. If you pass it on to your staff, it is wages ([IRS](https://www.irs.gov/taxtopics/tc761)).',
          'Employees report their cash tips to you by the 10th day of the following month. So the point of sale has to show tips and service charges as two separate figures.',
        ],
      },
      {
        h3: 'Forms for larger restaurants',
        p: [
          'If you normally employ more than 10 people on a business day, food and drinks are consumed on the premises and tipping is customary, you file Form 8027 once a year, for each location. Fast food is left out ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/tip-recordkeeping-and-reporting)).',
          'It asks for your receipts from food and drinks and for the tips your employees reported. Both come from the books and from payroll.',
        ],
      }),
    uk: country('Tips and takeaway food', 'in the UK.',
      {
        h3: 'Tips belong to the staff',
        p: 'All tips and service charges go to the workers without deductions, apart from tax. A revised code of practice applies from 1 January 2027 ([GOV.UK](https://www.gov.uk/government/publications/fair-and-transparent-distribution-of-tips-revised-statutory-code-of-practice)).',
        ticks: ['Paid out by the end of the month after the guest paid', 'A written policy, reviewed at least every 3 years after consulting the staff', 'A record of all tips and of who received them'],
      },
      {
        h3: 'VAT on food',
        p: [
          'Food eaten on the premises and hot takeaway food carry the standard rate. Cold takeaway food is zero-rated, unless it is of a kind that never is, such as crisps, sweets and bottled water ([GOV.UK](https://www.gov.uk/guidance/catering-takeaway-food-and-vat-notice-7091)).',
          'If the till only gives one total per day, this split is lost. We ask for a daily report by VAT rate.',
        ],
      }),
    uae: country('Bills and prices', 'in the UAE.',
      {
        h3: 'Prices include VAT',
        p: [
          `The prices on your menu have to include the 5% VAT ([Federal Decree-Law No. 8 of 2017, Article 38](${UAE_VAT_LAW})).`,
          `For guests, a simplified tax invoice is enough. It shows your name, address and tax registration number, the date, what was served, the total and the VAT ([Cabinet Decision No. 52 of 2017, Article 59](${UAE_VAT})).`,
        ],
      },
      {
        h3: 'What the books record',
        p: 'Your sales figure is the amount without VAT. We record one entry per day from the point of sale and keep apart what does not belong to you.',
        ticks: ['Sales without VAT', 'VAT collected', 'Tips passed on to staff', 'Commission kept by delivery apps, with the full order value as your sale'],
      }),
  },

  'construction-and-trades': {
    us: country('Long jobs and subcontractors', 'in the US.',
      {
        h3: 'When a job counts as income',
        p: [
          'Larger contractors generally report long jobs as they progress and not when they are finished. Exempt are, among others, construction contracts expected to be completed within 2 years by a business with low average receipts ([IRS](https://www.irs.gov/instructions/i8697)).',
          'For tax years beginning in 2026, the limit is $32 million on average over the 3 years before ([IRS](https://www.irs.gov/irb/2025-45_IRB)). Your {{adviser}} chooses the method. It needs costs per job in either case.',
        ],
      },
      {
        h3: 'Paying subcontractors',
        p: [
          `A subcontractor who is not a corporation gets Form 1099-NEC once you have paid at least $2,000 in 2026. Parts and materials that came with the work are included ([IRS](${IRS_1099})).`,
          'Our guide shows [who gets a 1099-NEC](/guides/form-1099-nec-for-contractors/) and by when.',
        ],
      }),
    uk: country('The Construction Industry Scheme', 'and the VAT reverse charge.',
      {
        h3: 'Deductions from subcontractors',
        p: 'A contractor deducts money from what it pays a subcontractor and sends it to HMRC as an advance on the subcontractor\'s tax. The rate comes from HMRC when you verify the subcontractor ([GOV.UK](https://www.gov.uk/what-you-must-do-as-a-cis-contractor)).',
        ticks: ['Registered: 20%', 'Not registered: 30%', 'With gross payment status: 0%', 'Monthly return: by the 19th. One day late costs £100'],
      },
      {
        h3: 'VAT between construction businesses',
        p: [
          'For most construction services between VAT-registered businesses within the scheme, the customer accounts for the VAT and not the supplier ([GOV.UK](https://www.gov.uk/guidance/vat-domestic-reverse-charge-for-building-and-construction-services)).',
          'The subcontractor\'s invoice then shows no VAT to pay. In the books, such invoices need a treatment of their own, or the VAT return will be wrong.',
        ],
      }),
    uae: country('Progress payments', 'and VAT in the UAE.',
      {
        h3: 'When VAT becomes due',
        p: `For a contract with periodic payments or consecutive invoices, VAT is due on the earliest of three days, and at the latest one year after the work was provided ([Federal Decree-Law No. 8 of 2017, Article 26](${UAE_VAT_LAW})).`,
        ticks: ['The day the tax invoice is issued', 'The day the payment is due as shown on the invoice', 'The day the money arrives'],
      },
      {
        h3: 'What it means for the books',
        p: [
          `The invoice is issued within 14 days of that date ([Cabinet Decision No. 52 of 2017, Article 59](${UAE_VAT})). So an advance payment already needs a tax invoice, before any work has been done.`,
          'We record every stage of a job with its invoice, its due date and the amount held back. Most of your customers are businesses, so [e-invoicing](/guides/e-invoicing-for-small-businesses/) will apply to you as well.',
        ],
      }),
  },

  'private-practices-and-clinics': {
    us: country('Payments to doctors and patient data', 'in the US.',
      {
        h3: 'Form 1099-MISC',
        p: [
          `If your practice pays $2,000 or more in 2026 to another physician or supplier of medical services, it goes on Form 1099-MISC, box 6. For most other services, payments to corporations are left out. For medical and health care payments they are not ([IRS](${IRS_1099})).`,
          'So the books need every outside practitioner and laboratory as a vendor of its own.',
        ],
      },
      {
        h3: 'Why we ask for totals only',
        p: [
          'Under the federal privacy rules, an accounting service that receives protected health information is a business associate of the practice ([45 CFR 160.103](https://www.ecfr.gov/current/title-45/section-160.103)).',
          'We work without such data. Your practice software gives us totals, and patient names stay with you. Please do not upload documents that show them.',
        ],
      }),
    uk: country('VAT on treatments', 'in the UK.',
      {
        h3: 'What is exempt and what is not',
        p: [
          'Services of registered health professionals are exempt from VAT if they serve the health of the patient. Treatments done purely for cosmetic reasons carry the standard rate ([GOV.UK](https://www.gov.uk/guidance/health-professionals-pharmaceutical-products-and-vat-notice-70157)).',
          'The reason for the treatment counts, not its name. So it has to be known when the income is recorded.',
        ],
      },
      {
        h3: 'The threshold of £90,000',
        p: [
          'Exempt income does not count towards the registration threshold. Taxable income does ([GOV.UK](https://www.gov.uk/register-for-vat)). A clinic with £400,000 of exempt treatments and £95,000 of cosmetic ones within 12 months has to register.',
          'We keep the two apart from the first month and look at the taxable part of the last 12 months.',
        ],
      }),
    uae: country('VAT on treatments', 'in the UAE.',
      {
        h3: 'What is zero-rated',
        p: `Healthcare services carry 0% VAT if all of this is true ([Cabinet Decision No. 52 of 2017, Article 41](${UAE_VAT})):`,
        ticks: ['The service is generally accepted as necessary for the treatment of the patient, prevention included', 'It is supplied by a licensed healthcare body, doctor, nurse, technician, dentist or pharmacy', 'It relates to the wellbeing of a human being'],
      },
      {
        h3: 'What is not',
        p: [
          'Elective cosmetic treatment is not a healthcare service under this rule, unless a doctor prescribed it to treat or prevent a medical condition. It then carries 5%.',
          'A clinic that offers both needs two income accounts and a prescription on file for the cases in between. We take the totals from your practice software, without patient names.',
        ],
      }),
  },

  'professional-services': {
    us: country('Cash or accrual', 'for a professional firm in the US.',
      {
        h3: 'Who can use the cash method',
        p: [
          'A corporation of professionals can use the cash method whatever its size if it passes two tests: at least 95% of its work is in fields such as law, health, engineering, architecture, accounting or consulting, and substantially all of its stock is held by the people who work in it ([IRS Publication 538](https://www.irs.gov/publications/p538)).',
          'Other corporations and partnerships can use it while their average gross receipts of the 3 years before are not above $32 million, for tax years beginning in 2026 ([IRS](https://www.irs.gov/irb/2025-45_IRB)).',
        ],
      },
      {
        h3: 'If you pay a law firm',
        p: [
          `Attorneys' fees are reported on Form 1099-NEC even if the law firm is a corporation. For 2026 this starts at $2,000 ([IRS](${IRS_1099})).`,
          'For most other corporations no form is needed. Our guide shows [who gets a 1099-NEC](/guides/form-1099-nec-for-contractors/).',
        ],
      }),
    uk: country('Expenses you charge to clients', 'and VAT in the UK.',
      {
        h3: 'Recharge or disbursement',
        p: [
          'Your own costs of doing the work, such as travel or postage, are recharges. You add VAT to them, even if you paid none yourself.',
          'A payment you make for your client can be a disbursement and stay out of the VAT calculation ([GOV.UK](https://www.gov.uk/guidance/vat-costs-or-disbursements-passed-to-customers)).',
        ],
      },
      {
        h3: 'When it is a disbursement',
        p: 'HMRC names eight conditions, and all of them have to be met. These are the ones the books have to prove:',
        ticks: ['It was your client\'s job to pay for it, not yours', 'Your client allowed the payment and knew who the supplier was', 'You pass on the exact amount', 'It is shown separately on your invoice'],
      }),
    uae: country('Retainers and invoices', 'in the UAE.',
      {
        h3: 'VAT on a retainer',
        p: [
          `Under a contract with periodic payments, VAT is due on the earliest of three days: the invoice, the due date shown on it or the payment ([Federal Decree-Law No. 8 of 2017, Article 26](${UAE_VAT_LAW})).`,
          'So a retainer paid in advance can owe VAT now although you earn it later. The books have to show both: the VAT at once and the income in the month of the work.',
        ],
      },
      {
        h3: 'The invoice',
        p: [
          `A tax invoice is issued within 14 days of that date ([Cabinet Decision No. 52 of 2017, Article 59](${UAE_VAT})). For a VAT-registered customer above AED 10,000 it has to be a full tax invoice.`,
          'From 2027, invoices to businesses are sent electronically. Our guide lists [the dates and the steps](/guides/e-invoicing-for-small-businesses/).',
        ],
      }),
  },

  'nonprofits-and-associations': {
    us: country('Which Form 990', 'and by when.',
      {
        h3: 'It depends on your size',
        p: 'Most tax-exempt organizations file one of these forms every year. The figures are gross receipts of the year and total assets at its end ([IRS](https://www.irs.gov/charities-non-profits/form-990-series-which-forms-do-exempt-organizations-file-filing-phase-in)).',
        ticks: ['Receipts normally up to $50,000: Form 990-N', 'Receipts below $200,000 and assets below $500,000: Form 990-EZ or 990', 'Above either of the two: Form 990', 'Private foundations of any size: Form 990-PF'],
      },
      {
        h3: 'Dates and receipts',
        p: [
          'The form is due on the 15th day of the 5th month after the year ends, May 15 for a calendar year ([IRS](https://www.irs.gov/charities-non-profits/annual-exempt-organization-return-due-date)). Whoever does not file for 3 years in a row loses the tax-exempt status automatically ([IRS](https://www.irs.gov/charities-non-profits/automatic-revocation-of-exemption)).',
          'Donors need a written acknowledgment for each gift of $250 or more ([IRS](https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-contributions-written-acknowledgments)).',
        ],
      }),
    uk: country('New limits for charity accounts', 'since 30 September 2026.',
      {
        h3: 'What has changed',
        p: 'For charities that report to the Charity Commission for England and Wales, the limits have gone up for financial years that end on or after 30 September 2026 ([GOV.UK](https://www.gov.uk/guidance/changes-to-charity-accounting-and-reporting)).',
        ticks: ['Independent examination: income above £40,000, before £25,000', 'Examiner with a professional qualification: above £500,000, before £250,000', 'Audit: above £1.5 million, before £1 million. A limit for assets applies too', 'Simple receipts and payments accounts, not for companies: below £500,000, before £250,000'],
      },
      {
        h3: 'Annual return and Gift Aid',
        p: [
          'The annual return is sent within 10 months of the end of the financial year ([GOV.UK](https://www.gov.uk/guidance/prepare-a-charity-annual-return)).',
          'With Gift Aid, a charity claims back 25p for every £1 given. Declarations are kept for 6 years after the last donation they were used for ([GOV.UK](https://www.gov.uk/claim-gift-aid)). So donations with and without a declaration are recorded apart.',
        ],
      }),
    uae: country('Corporate tax', 'for associations in the UAE.',
      {
        h3: 'Exempt only if listed',
        p: [
          'An association is exempt from corporate tax as a Qualifying Public Benefit Entity if it meets the conditions of the law and is named in a decision of the Cabinet. Doing good is not enough on its own.',
          'An organization that is not on the list is a taxable person like any company and registers as one ([Federal Tax Authority](https://tax.gov.ae/Datafolder/Files/Guides/CT/Exempt%20Persons%20-%20Public%20Benefit%20Entities%20Pension%20Funds%20and%20Social%20Security%20Funds%20-%2001%2012%202023.pdf)).',
        ],
      },
      {
        h3: 'What a listed entity still does',
        p: 'The exemption does not end the paperwork. The books have to show that income and assets were used for the purpose of the organization.',
        ticks: ['Register for corporate tax and get a registration number', 'Send an annual declaration instead of a tax return, within 9 months after the tax period', 'Keep the records that prove the conditions'],
      }),
  },

  startups: {
    us: country('The first year', 'of a US company.',
      {
        h3: 'Costs before you open',
        p: [
          'What you spend before the business begins is generally not deducted at once. You can choose to deduct up to $5,000 of start-up costs and up to $5,000 of the costs of forming the company. Above $50,000 this amount shrinks, and the rest is spread over time ([IRS Publication 583](https://www.irs.gov/publications/p583)).',
          'So the day you open matters. We record the costs before and after it apart.',
        ],
      },
      {
        h3: 'If the company is in Delaware',
        p: 'Delaware wants something every year, also from a company without sales. Being late costs $200 plus 1.5% interest per month ([Delaware Division of Corporations](https://corp.delaware.gov/paytaxes/)).',
        ticks: ['Corporation: annual report and franchise tax by March 1. The tax is at least $175, or $400 with the second method of calculation', 'LLC: $400 by June 1, no report ([Delaware](https://corp.delaware.gov/alt-entitytaxinstructions/))', 'LLC with a single owner who lives abroad: also [Form 5472](/guides/foreign-owned-llc-form-5472/) for the IRS'],
      }),
    uk: country('Money from investors', 'under the Seed Enterprise Investment Scheme.',
      {
        h3: 'Who can use it',
        p: 'The scheme gives tax relief to people who buy new shares in a young company. A company can receive up to £250,000 through it ([GOV.UK](https://www.gov.uk/guidance/venture-capital-schemes-apply-to-use-the-seed-enterprise-investment-scheme)). Among the conditions:',
        ticks: ['Gross assets of not more than £350,000 when the shares are issued', 'Fewer than 25 full-time employees', 'Established in the UK, with a new trade that qualifies', 'No earlier money from the Enterprise Investment Scheme or a venture capital trust'],
      },
      {
        h3: 'What the books have to prove',
        p: [
          'The money has to be spent within 3 years of the share issue, on the trade, on preparing it or on research for it. If the rules are broken, investors can lose their relief.',
          'So we record the investment in an account of its own and can show what it was spent on. The application is made by your {{adviser}}.',
        ],
      }),
    uae: country('Corporate tax', 'from the first day in the UAE.',
      {
        h3: 'Register within three months',
        p: [
          `A company set up in the UAE has three months from its incorporation to register for corporate tax. This includes companies in free zones ([Federal Tax Authority, Decision No. 3 of 2024](${UAE_REGISTRATION})).`,
          'Late registration costs AED 10,000 ([Federal Tax Authority](https://tax.gov.ae/en/services/corporate.tax.registration.aspx)). This applies whether you have sales or not.',
        ],
      },
      {
        h3: 'Then, every year',
        p: 'A small company can choose the relief for small businesses and then pays no corporate tax. It still has to register and to file.',
        ticks: ['The return within nine months after the end of the tax period', '[Small Business Relief](/guides/small-business-relief-corporate-tax/) up to AED 3 million of revenue, chosen in the return', 'VAT registration once taxable supplies are above AED 375,000 in 12 months'],
      }),
  },

  'logistics-and-transport': {
    us: country('Two tax reports for trucks', 'in the US.',
      {
        h3: 'Heavy vehicle use tax',
        p: [
          'Whoever has a truck of 55,000 pounds or more registered in their name files Form 2290. The tax year runs from July 1 to June 30. The form is due by the last day of the month after the first use, so August 31 for trucks on the road in July ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/trucking-tax-center)).',
          'A truck expected to drive 5,000 miles or less in the period can be suspended from the tax, but still has to be reported ([IRS](https://www.irs.gov/instructions/i2290)).',
        ],
      },
      {
        h3: 'Fuel tax across state lines',
        p: [
          'Carriers that drive in several states report their fuel tax under the International Fuel Tax Agreement, in one return to their home state. It is due every quarter, on the last day of the following month ([Texas Comptroller](https://comptroller.texas.gov/taxes/fuels/ifta.php)).',
          'It needs miles and gallons by state. We keep fuel card statements by vehicle, so that the amounts can be compared.',
        ],
      }),
    uk: country('VAT on freight and the HGV levy', 'in the UK.',
      {
        h3: 'Freight into and out of the UK',
        p: [
          'Moving goods into the UK from abroad, or out of it, is zero-rated to the extent that the place of supply is the UK. A leg inside the country can be included if it is part of an import or export ([GOV.UK](https://www.gov.uk/guidance/vat-on-freight-transport-and-associated-services-notice-744b)).',
          'You need documents that connect the job with the import or export, such as contracts or transport documents. We keep them with the invoice.',
        ],
      },
      {
        h3: 'The levy for heavy vehicles',
        p: 'Vehicles of 12,000 kg or more pay the HGV levy. Those registered in the UK pay it together with the vehicle tax, others for the days on which they use a main road. Yearly rates since 1 April 2026 for Euro 6 engines ([GOV.UK](https://www.gov.uk/guidance/how-to-use-the-hgv-levy-service)):',
        ticks: ['12,000 to 31,000 kg: £161', '31,001 to 38,000 kg: £387', '38,001 kg and over: £619'],
      }),
    uae: country('VAT on transport', 'in the UAE.',
      {
        h3: 'Three treatments',
        p: `The route and the load decide ([Cabinet Decision No. 52 of 2017, Articles 33 and 45](${UAE_VAT})).`,
        ticks: ['Passengers or goods from the UAE to another country, or the other way: 0%', 'Goods inside the UAE, if the same supplier carries them on an international transport: 0%', 'Passengers inside the UAE, for example by taxi or bus: exempt', 'Other transport of goods inside the UAE: 5%'],
      },
      {
        h3: 'What it means for the books',
        p: [
          'Every job needs its start and its destination in the record, otherwise the rate cannot be shown later. Sightseeing trips do not count as local passenger transport.',
          'Exempt is not the same as 0%. VAT on the costs of exempt transport cannot be claimed back in general, so fuel and repairs are recorded by vehicle and by type of work.',
        ],
      }),
  },

  'creators-and-media': {
    us: country('Self-employed creators', 'in the US.',
      {
        h3: 'What is due besides income tax',
        p: [
          'Whoever earns $400 or more net from self-employment pays self-employment tax. The rate is 15.3%: 12.4% for social security, for 2026 on the first $184,500 of wages and earnings together, and 2.9% for Medicare ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes)).',
          'A platform may send you Form 1099-K or none at all. The income has to be reported in either case ([IRS](https://www.irs.gov/businesses/understanding-your-form-1099-k)).',
        ],
      },
      {
        h3: 'Paid in four parts',
        p: 'Nobody withholds tax from your payouts, so you generally pay an estimate during the year. On a weekend or holiday, the next business day counts ([IRS](https://www.irs.gov/faqs/estimated-tax/individuals/individuals-2)).',
        ticks: ['January to March: April 15', 'April and May: June 15', 'June to August: September 15', 'September to December: January 15 of the next year'],
      }),
    uk: country('When creator income', 'has to be reported in the UK.',
      {
        h3: 'The first £1,000',
        p: [
          'Trading income of up to £1,000 in a tax year is generally free of tax and does not have to be reported. It counts before costs. Above it you can deduct either the £1,000 or your real costs ([GOV.UK](https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income)).',
          'If you need to send a tax return for the first time, you register for Self Assessment by 5 October after the end of the tax year ([GOV.UK](https://www.gov.uk/register-for-self-assessment)).',
        ],
      },
      {
        h3: 'HMRC sees the payouts too',
        p: [
          'Platforms through which you sell goods or services report your income to HMRC every January and give you a copy ([GOV.UK](https://www.gov.uk/guidance/selling-goods-or-services-on-a-digital-platform)). Your books should lead to the same figure.',
          'With more than £30,000 of income in 2025 to 2026, digital records are required from April 2027. See [Making Tax Digital for Income Tax](/guides/making-tax-digital-for-income-tax/).',
        ],
      }),
    uae: country('Corporate tax', 'for creators in the UAE.',
      {
        h3: 'From AED 1 million',
        p: [
          'If you work in your own name, corporate tax applies once your business turnover is above AED 1 million in a calendar year. Wages and personal investment or real estate income do not count ([Cabinet Decision No. 49 of 2023](https://mof.gov.ae/wp-content/uploads/2023/05/Cabinet-Decision-No.-49-of-2023.pdf)).',
          `You then register by 31 March of the following year ([Federal Tax Authority, Decision No. 3 of 2024](${UAE_REGISTRATION})).`,
        ],
      },
      {
        h3: 'If you have a company',
        p: [
          'The limit of AED 1 million is for individuals only. A company registers within three months of its incorporation, whatever it earns.',
          'In both cases, [Small Business Relief](/guides/small-business-relief-corporate-tax/) can bring the tax to zero up to AED 3 million of revenue. To show where you stand, the books need all platforms and sponsors in dirhams.',
        ],
      }),
  },
};
