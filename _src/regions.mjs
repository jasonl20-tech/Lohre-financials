// One entry per version of the website. Everything that differs between them lives here.
// The default version has no path prefix and is the fallback (x-default) for search engines.
// It is not a country, so the country menu does not list it: there the menu shows "Select country".
//
// price: the published "from" price. It is set by hand per currency, not converted automatically.
// factor: scales the made-up example figures on the service pages to a realistic size in that currency.
// brand and inVariants build the page titles: "<topic> in the UK | Lohre & Co." or "<topic> | Lohre & Co. UK".
// inVariants lists the wording from long to short; the build takes the longest one that fits in 60 characters.
// inShort does the same for descriptions: if "in the United Kingdom" makes one longer than 160 characters,
// the build falls back to "in the UK".

const FIRM = 'Lohre &amp; Co. Financial Group';

export const SITE = 'https://lohregroup.com';

export const regions = [
  {
    key: 'default', path: '', lang: 'en', hreflang: ['x-default', 'en'], label: 'Select country', flag: null,
    price: '$100', currencyName: 'US dollars', currencyCode: 'USD', factor: 1, locale: 'en-US',
    formCountry: '',
    symbol: '$', ogLocale: 'en_US', brand: 'Lohre &amp; Co.', inVariants: [''], countryShort: '', areaServed: ['US', 'AE', 'GB'],
    country: 'the United States, the United Arab Emirates and the United Kingdom',
    forBusinesses: 'for businesses in the US, the UAE and the UK', tax: 'VAT or sales tax', taxCap: 'VAT or sales tax',
    inCountry: '', inShort: [],
    home: {
      title: `Lohre &amp; Co. Financial Group | QuickBooks Accounting Firm`,
      description: `Accounting firm for businesses in the US, the UAE and the UK: bookkeeping in QuickBooks Online, annual evaluations, setup and cleanup. In English and German.`,
      faded: 'that work across borders.',
      lead: `${FIRM} is an accounting firm for businesses in the United States, the United Arab Emirates and the United Kingdom.`,
    },
    footerAbout: 'Accounting in QuickBooks Online for businesses in the United States, the United Arab Emirates and the United Kingdom.',
    taxTitle: 'VAT and sales tax',
    taxText: 'VAT or sales tax recorded separately from your income, so the figures are ready when a return is due.',
    adviser: 'tax adviser',
    adviserText: 'Your tax return stays with your tax adviser. We hand over the year-end figures in the form they need and answer their questions.',
    terms: { income: 'Revenue', cost: 'Cost of sales', gross: 'Gross profit', overheads: 'Operating expenses', net: 'Net profit', owner: 'Owner’s equity', taxAccount: 'VAT or sales tax payable', year: 'financial year', stock: 'inventory', receivable: 'Accounts receivable', payable: 'Accounts payable' },
  },
  {
    key: 'us', path: '/us', lang: 'en-US', hreflang: ['en-US'], label: 'United States', flag: 'us',
    price: '$100', currencyName: 'US dollars', currencyCode: 'USD', factor: 1, locale: 'en-US',
    formCountry: 'us',
    symbol: '$', ogLocale: 'en_US', brand: 'Lohre &amp; Co. US', inVariants: [' in the US'], countryShort: 'US', areaServed: ['US'],
    country: 'the United States', forBusinesses: 'for US businesses', tax: 'sales tax', taxCap: 'Sales tax',
    inCountry: ' in the United States', inShort: [' in the US'],
    home: {
      title: `QuickBooks Accounting Firm for US Businesses | Lohre &amp; Co.`,
      description: `Accounting firm for businesses in the United States: monthly bookkeeping in QuickBooks Online, annual evaluations, setup and cleanup. A named account manager.`,
      faded: 'in the United States.',
      lead: 'We keep your books in QuickBooks Online, check every month before it closes and prepare your year-end numbers in US dollars.',
    },
    footerAbout: 'Accounting in QuickBooks Online for businesses in the United States.',
    taxTitle: 'Sales tax and contractors',
    taxText: 'Sales tax recorded separately from your income, and contractor payments tracked by person, so the figures are ready for filing.',
    adviser: 'CPA or tax preparer',
    adviserText: 'Your tax return stays with your CPA or tax preparer. We hand over the year-end figures in the form they need and answer their questions.',
    terms: { income: 'Revenue', cost: 'Cost of goods sold', gross: 'Gross profit', overheads: 'Operating expenses', net: 'Net income', owner: 'Owner’s draw', taxAccount: 'Sales tax payable', year: 'fiscal year', stock: 'inventory', receivable: 'Accounts receivable', payable: 'Accounts payable' },
  },
  {
    key: 'uk', path: '/uk', lang: 'en-GB', hreflang: ['en-GB'], label: 'United Kingdom', flag: 'uk',
    price: '£80', currencyName: 'pounds sterling', currencyCode: 'GBP', factor: 0.8, locale: 'en-GB',
    formCountry: 'uk',
    symbol: '£', ogLocale: 'en_GB', brand: 'Lohre &amp; Co. UK', inVariants: [' in the UK'], countryShort: 'UK', areaServed: ['GB'],
    country: 'the United Kingdom', forBusinesses: 'for UK businesses', tax: 'VAT', taxCap: 'VAT',
    inCountry: ' in the United Kingdom', inShort: [' in the UK'],
    home: {
      title: `QuickBooks Accounting Firm for UK Businesses | Lohre &amp; Co.`,
      description: `Accounting firm for businesses in the United Kingdom: monthly bookkeeping in QuickBooks Online, annual evaluations, setup and cleanup. A named account manager.`,
      faded: 'in the United Kingdom.',
      lead: 'We keep your books in QuickBooks Online, check every month before it closes and prepare your year-end numbers in pounds sterling.',
    },
    footerAbout: 'Accounting in QuickBooks Online for businesses in the United Kingdom.',
    taxTitle: 'VAT records',
    taxText: 'VAT on sales and purchases recorded digitally in QuickBooks, so the figures are ready when a return is due.',
    adviser: 'tax adviser',
    adviserText: 'Your tax return stays with your tax adviser. We hand over the year-end figures in the form they need and answer their questions.',
    terms: { income: 'Turnover', cost: 'Cost of sales', gross: 'Gross profit', overheads: 'Administrative expenses', net: 'Profit for the year', owner: 'Director’s loan account', taxAccount: 'VAT control account', year: 'financial year', stock: 'stock', receivable: 'Trade debtors', payable: 'Trade creditors' },
  },
  {
    key: 'uae', path: '/uae', lang: 'en-AE', hreflang: ['en-AE'], label: 'Dubai (UAE)', flag: 'uae',
    price: 'AED 370', currencyName: 'UAE dirhams', currencyCode: 'AED', factor: 3.7, locale: 'en-US',
    formCountry: 'dubai',
    symbol: 'AED ', ogLocale: 'en_AE', brand: 'Lohre &amp; Co. UAE', inVariants: [' in Dubai, UAE', ' in Dubai'], countryShort: 'UAE', areaServed: ['AE'],
    country: 'Dubai and the UAE', forBusinesses: 'for businesses in Dubai and the UAE', tax: 'VAT', taxCap: 'VAT',
    inCountry: ' in Dubai and the UAE', inShort: [' in Dubai, UAE', ' in the UAE'],
    home: {
      title: `QuickBooks Accounting Firm in Dubai, UAE | Lohre &amp; Co.`,
      description: `Accounting firm for businesses in Dubai and the UAE: monthly bookkeeping in QuickBooks Online, annual evaluations, setup and cleanup. A named account manager.`,
      faded: 'in Dubai and the UAE.',
      lead: 'We keep your books in QuickBooks Online, check every month before it closes and prepare your year-end numbers in UAE dirhams.',
    },
    footerAbout: 'Accounting in QuickBooks Online for businesses in Dubai and the United Arab Emirates.',
    taxTitle: 'VAT records',
    taxText: 'VAT on sales and purchases recorded with the matching tax invoice, so the figures are ready when a return is due.',
    adviser: 'tax agent',
    adviserText: 'Your VAT and corporate tax returns stay with your tax agent. We hand over the figures in the form they need and answer their questions.',
    terms: { income: 'Revenue', cost: 'Cost of sales', gross: 'Gross profit', overheads: 'Operating expenses', net: 'Net profit', owner: 'Shareholder’s current account', taxAccount: 'VAT payable', year: 'financial year', stock: 'inventory', receivable: 'Accounts receivable', payable: 'Accounts payable' },
  },
];

// The texts are written in British spelling. The US version gets American spelling.
// Only whole words from these lists are changed, so "analysis" or "specialist" stay as they are.
const ISE = 'categor|organ|recogn|summar|final|special|capital|author|priorit|custom|optim|minim|maxim|standard|central|item|emphas|real|util|modern|familiar|digit|personal|normal|local|general|formal';
const keepCase = (from, to) => (from[0] === from[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to);
const rules = [
  [new RegExp(`\\b((?:un|re|dis|mis|de)?(?:${ISE}))is(e|ed|es|ing|ation|ations|er|ers)\\b`, 'gi'), (m, stem, end) => `${stem}iz${end}`],
  [/\b(anal|paral)ys(e|ed|es|ing)\b/gi, (m, stem, end) => `${stem}yz${end}`],
  [/\b(lab|col|fav|behavi|hon|neighb)our/gi, (m, stem) => `${stem}or`],
  [/\b(model|label|total|level|cancel|travel)l(ed|ing|er|ers)\b/gi, (m, stem, end) => `${stem}${end}`],
  [/\bcentre(s?)\b/gi, (m, s) => keepCase(m, `center${s}`)],
  [/\bprogramme(s?)\b/gi, (m, s) => keepCase(m, `program${s}`)],
  [/\blicence(s?)\b/gi, (m, s) => keepCase(m, `license${s}`)],
  [/\badviser(s?)\b/gi, (m, s) => keepCase(m, `advisor${s}`)],
  [/\bcheque(s?)\b/gi, (m, s) => keepCase(m, `check${s}`)],
  [/\bageing\b/gi, (m) => keepCase(m, 'aging')],
  [/\binstalment(s?)\b/gi, (m, s) => keepCase(m, `installment${s}`)],
  [/\bcurrent account(s?)\b/gi, (m, s) => keepCase(m, `checking account${s}`)],
];
export const americanSpelling = (html) => rules.reduce((text, [from, to]) => text.replace(from, to), html);
// The build stops if one of these is still on a US page: then a rule above is missing.
export const britishLeft = new RegExp(`\\b(?:un|re|dis|mis|de)?(?:${ISE})is(?:e|ed|es|ing|ation)\\b|\\b(?:anal)ys(?:e|ed|ing)\\b|colour|labour|favour|\\bcentre|licence|ageing|adviser|cheque|programme|travell|cancelled|instalment|\\bwhilst\\b|per cent`, 'i');
