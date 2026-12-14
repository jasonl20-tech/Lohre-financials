// Pages about ways to work with the firm ("solution"), plus How it works, the FAQ and the sitemap.

import { R, sheet } from '../texts.js';

const START = [
  ['Intro call', 'A free 30-minute call on Zoom about your business and your books.'],
  ['Quote', 'A written quote based on your accounts and transactions.'],
  ['Setup', 'We set up or take over your QuickBooks Online file.'],
  ['Every month', 'We keep the books and you get your reports.'],
];

export default [
  {
    slug: '/small-business-accounting/', group: 'solution', parent: '/services/',
    nav: 'Small business accounting',
    card: 'Complete books for small businesses, from the first transaction to year-end.',
    title: 'Small business accounting services{{in}}',
    description: 'Accounting for small businesses{{inCountry}}: monthly bookkeeping in QuickBooks Online, clear reports and a named account manager who answers your questions.',
    blocks: [
      {
        type: 'hero', h1: 'Small business accounting,', faded: 'handled every month.', photo: 'desk',
        lead: 'You run the business. We keep the books in QuickBooks Online, close every month and tell you in plain words where you stand.',
      },
      {
        type: 'reasons', h2: 'What a small business gets from us.', lead: 'Everything the books need, without hiring anyone.',
        items: [
          ['Books that are current', 'Transactions recorded and categorised every month, not once a year.'],
          ['Accounts that match', 'Every bank and card account reconciled against its statement.'],
          ['Reports you can read', 'Profit and loss and balance sheet each month, in {{currencyName}}.'],
          ['One person to ask', 'A named account manager who knows your business and answers quickly.'],
          ['Figures for your {{adviser}}', 'At year-end they get what they need, in the form they need.'],
          ['An offer that fits', 'Every offer is set up for the size of your business. See [pricing](/pricing/).'],
        ],
      },
      {
        type: 'photo', photo: 'call', h2: 'Talk to a person,', faded: 'not a ticket system.',
        lead: 'We meet on Zoom to set up your books, answer questions during the year and walk you through your numbers. You see the figures on screen while we explain them.',
        button: ['How it works', '/how-it-works/'],
      },
      { type: 'steps', h2: 'Starting is simple.', lead: 'From the first message to the first closed month.', items: START },
      {
        type: 'prose', h2: 'Accounting for a small business.',
        cols: [
          {
            h3: 'When to hand over the books',
            p: 'Most owners start by doing the books themselves. That works until the evenings spent on it cost more than they save, or until a bank, an investor or your {{adviser}} needs numbers you cannot produce. Our guide helps you decide [when to outsource your bookkeeping](/guides/when-to-outsource-your-bookkeeping/).',
          },
          {
            h3: 'What stays with you',
            p: 'You send invoices, pay bills and upload documents. Everything after that is our work. You keep full access to your books at all times.',
            ticks: ['[Separating business and personal money](/guides/separating-business-and-personal-finances/)', '[Bookkeeping for a new company](/guides/bookkeeping-for-a-new-company/)'],
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions from small businesses.',
        items: [
          ['Is my business too small for you?', 'No. We work with new and small companies too. Tell us what you have and we make an offer that fits.'],
          ['What does it cost?', 'Every offer is set up for the business. How quotes work and where the smallest package starts is on the [pricing page](/pricing/).'],
          ['Do I need to know accounting?', 'No. We explain your numbers in plain words and tell you exactly what we need from you.'],
          ['Can I switch from my current accountant?', 'Yes. See [switching accountants](/switching-accountants/) for how the change works.'],
        ],
      },
      { type: 'related', links: ['/services/bookkeeping/', '/industries/startups/', '/how-it-works/'] },
      { type: 'cta' },
    ],
  },

  {
    slug: '/outsourced-accounting/', group: 'solution', parent: '/services/',
    nav: 'Outsourced accounting',
    card: 'Your accounting done by a permanent outside team instead of an in-house hire.',
    title: 'Outsourced accounting services{{in}}',
    description: 'Outsourced accounting and bookkeeping for businesses{{inCountry}}: a permanent team keeps your books in QuickBooks Online, with a named account manager.',
    blocks: [
      {
        type: 'hero', h1: 'Outsourced accounting', faded: 'with a team that stays.', photo: 'call',
        lead: 'Instead of hiring, hand your books to a permanent team. We keep them in QuickBooks Online with fixed routines, and one named person is your contact.',
      },
      {
        type: 'reasons', h2: 'Why companies outsource their accounting.', lead: 'The work is the same. What changes is who makes sure it gets done.',
        items: [
          ['No gap when someone is away', 'Time off, illness or a resignation do not stop your books. A team covers.'],
          ['Fixed routines', 'Every month is reconciled, checked and closed the same way.'],
          ['Cost that follows the work', 'You pay for the accounting you need, not for a full position.'],
          ['A team, not freelancers', 'Your books are kept by our permanent team, not passed to outside contractors.'],
          ['Vetted people', 'Every team member is vetted before they work on client books.'],
          ['Your data stays yours', 'The QuickBooks Online file is your subscription. You see everything we do.'],
        ],
      },
      {
        type: 'figure', h2: 'What changes', faded: 'when you outsource.',
        lead: 'The books are the same. The way they are kept is different.',
        sheet: sheet('In-house or with us', 'What changes for you', ['', 'In-house', 'With us'], [
          ['Who keeps the books', 'One employee', 'A permanent team'],
          ['When someone is away', 'You arrange cover', 'The team covers'],
          ['Monthly close', 'Your own routine', 'Fixed checks every month'],
          ['Your contact', 'The employee', 'A named account manager'],
          ['The QuickBooks file', 'Yours', 'Yours'],
        ], false),
      },
      {
        type: 'steps', h2: 'Taking over from your team.', lead: 'A hand-over that does not interrupt the month.',
        items: [
          ['Review', 'We look at your books and your current routine.'],
          ['Plan', 'We agree who does what from which date, and what your team keeps.'],
          ['Hand-over', 'We take over access, open items and recurring tasks.'],
          ['Routine', 'From the first month you get the same close and the same reports.'],
        ],
      },
      {
        type: 'prose', h2: 'Outsourcing in practice.',
        cols: [
          {
            h3: 'What you keep in-house',
            p: 'Approving payments, sending invoices and deciding about money stay with you. Recording, reconciling, closing and reporting move to us. If you have a finance lead, we work for them; if not, we report to you directly.',
          },
          {
            h3: 'How we stay close',
            p: 'Outsourced does not mean far away. You reach your account manager by email or in the [client portal](/client-portal/), and we meet on Zoom when something needs explaining.',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about outsourcing.',
        items: [
          ['Who exactly works on my books?', 'Members of our permanent team. One named account manager is your contact from setup to year-end.'],
          ['Is outsourced accounting safe?', 'You keep ownership of your QuickBooks Online file and decide who has access. We never need your banking login and cannot move money.'],
          ['Can you work alongside our own finance person?', 'Yes. We can take the monthly routine and leave planning and decisions with them, or only take the parts you want to hand over.'],
          ['What happens to the books if we part ways?', 'They stay in your own QuickBooks Online file, complete and current. You simply remove our access.'],
        ],
      },
      { type: 'related', links: ['/online-accounting/', '/switching-accountants/', '/services/bookkeeping/'] },
      { type: 'cta' },
    ],
  },

  {
    slug: '/online-accounting/', group: 'solution', parent: '/services/',
    nav: 'Online accounting',
    card: 'Accounting that works fully online: QuickBooks Online, Zoom and a client portal.',
    title: 'Online accountants and bookkeeping{{in}}',
    description: 'Online accounting for businesses{{inCountry}}: your books in QuickBooks Online, meetings on Zoom, documents and reports in one client portal.',
    blocks: [
      {
        type: 'hero', h1: 'Online accounting,', faded: 'with real people.', portal: true,
        lead: 'Everything happens online: your books in QuickBooks Online, meetings on Zoom, documents and reports in your client portal. You never have to bring a folder anywhere.',
      },
      {
        type: 'reasons', h2: 'How working online looks.', lead: 'Four tools, each with one job.',
        items: [
          ['QuickBooks Online', 'Your books, always current, visible to you at any time.'],
          ['Zoom', 'Setup, questions and the year-end walk-through, face to face on screen.'],
          ['Client portal', 'Upload documents, download reports and write to your account manager.'],
          ['Email', 'For everything short. We reply within one business day.'],
        ],
      },
      {
        type: 'photo', photo: 'call', h2: 'Face to face,', faded: 'on screen.',
        lead: 'Online does not mean anonymous. You have a named account manager, you see who you talk to, and you look at the same figures while we explain them.',
        button: ['Contact us', '/contact/'],
      },
      { type: 'steps', h2: 'From first message to first month.', lead: 'All of it from your desk.', items: START },
      {
        type: 'prose', h2: 'Is an online accountant right for you?',
        cols: [
          {
            h3: 'Where it works well',
            p: 'If your bank, your invoices and your receipts are digital anyway, nothing is lost by working online. Documents arrive faster, questions are answered sooner and the books are current instead of waiting for the next visit.',
          },
          {
            h3: 'What about paper',
            p: 'Paper receipts can be photographed with a phone and uploaded to the portal. We match each one to its payment and tell you which ones are still missing.',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about working online.',
        items: [
          ['Do we ever meet in person?', 'We work online. Meetings take place on Zoom, where we share the screen and go through your figures together.'],
          ['How do I send you documents?', 'You upload them in the client portal, from your computer or your phone.'],
          ['How quickly do you answer?', 'We reply within one business day.'],
          ['In which languages do you work?', 'English and German.'],
        ],
      },
      { type: 'related', links: ['/client-portal/', '/how-it-works/', '/outsourced-accounting/'] },
      { type: 'cta' },
    ],
  },

  {
    slug: '/switching-accountants/', group: 'solution', parent: '/services/',
    nav: 'Switching accountants',
    card: 'How to change your accountant without a gap in the books.',
    title: 'Switching accountants{{in}}: how it works',
    description: 'Changing your accountant or bookkeeper{{inCountry}} without a gap: what we need from you, what we take over and how the first month runs.',
    blocks: [
      {
        type: 'hero', h1: 'Switching accountants,', faded: 'without a gap.', photo: 'setup',
        lead: 'Changing who keeps your books is easier than most owners expect. We tell you exactly what we need, take over the technical side and start with the current month.',
      },
      {
        type: 'reasons', h2: 'Good reasons to switch.', lead: 'If one of these sounds familiar, a conversation is worth it.',
        items: [
          ['Answers take weeks', 'You wait for replies and never know who is working on your books.'],
          ['Books are always behind', 'Reports arrive months late, when they no longer help.'],
          ['Nobody explains the numbers', 'You get figures, but no one tells you what they mean.'],
          ['Your business changed', 'New countries, new currencies or more volume than your current setup can handle.'],
        ],
      },
      {
        type: 'steps', h2: 'How the switch works.', lead: 'Four steps, and you do very little of it.',
        items: [
          ['Intro call', 'We look at your business and the state of your books.'],
          ['Access', 'You invite us to your QuickBooks Online file, or we move your books into one.'],
          ['Review', 'We check the last closed period and tell you if anything needs correcting.'],
          ['First month', 'We keep the current month and you get your first reports.'],
        ],
      },
      {
        type: 'photo', photo: 'call', h2: 'We handle', faded: 'the technical side.',
        lead: 'Bank feeds, user access and the transfer from other software are our job. You get a short list of what we need and help with every point on it.',
        ticks: ['Access to QuickBooks Online, or an export from your old system', 'Bank and card statements for the open months', 'The last reports from your previous accountant'],
      },
      {
        type: 'prose', h2: 'What owners ask before they switch.',
        cols: [
          {
            h3: 'When is the best time',
            p: 'The start of a {{terms.year}} or a quarter is clean, but not required. We can take over in the middle of a year; then we first check the months so far.',
          },
          {
            h3: 'What about the previous accountant',
            p: 'If you have access to your own QuickBooks Online file, you do not need their help for the books. If the file is theirs, ask for an export or a transfer of the subscription. We tell you what to ask for.',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions about switching.',
        items: [
          ['Do I have to tell my current accountant first?', 'That is up to you and your agreement with them. We can look at your books before you decide.'],
          ['Will there be a gap in my books?', 'No. We agree a date. Everything up to that date is checked, everything after it is kept by us.'],
          ['What if the old books have mistakes?', 'We tell you what we find. Small things are corrected in the first month; larger ones become a [cleanup](/services/quickbooks-cleanup/) with its own quote.'],
          ['My books are not in QuickBooks Online. Can I still switch?', 'Yes. We move them. See [migration to QuickBooks Online](/services/quickbooks-migration/).'],
        ],
      },
      { type: 'related', links: ['/how-it-works/', '/services/quickbooks-migration/', '/pricing/'] },
      { type: 'cta' },
    ],
  },

  {
    slug: '/german-speaking-accountants/', group: 'solution', parent: '/services/',
    nav: 'German-speaking accountants',
    card: 'Accounting for US, UAE and UK companies, explained in German if you prefer.',
    title: 'German-speaking accountants{{in}}',
    description: R('German-speaking accounting firm for companies in the US, the UAE and the UK: your books in QuickBooks Online, explained in German or English.', {
      us: 'German-speaking accounting firm for US companies: your books kept in QuickBooks Online in US dollars and explained in German or English.',
      uk: 'German-speaking accounting firm for UK companies: your books kept in QuickBooks Online in pounds sterling and explained in German or English.',
      uae: 'German-speaking accounting firm for companies in Dubai and the UAE: your books in QuickBooks Online in UAE dirhams, explained in German or English.',
    }),
    blocks: [
      {
        type: 'hero', h1: 'German-speaking accountants', photo: 'call',
        faded: R('for your company abroad.', { us: 'for your US company.', uk: 'for your UK company.', uae: 'for your company in Dubai.' }),
        lead: R('We keep the books of companies in the United States, the United Arab Emirates and the United Kingdom in QuickBooks Online, and explain them in German or English, whichever you prefer.', {
          us: 'We keep the books of companies in the United States in QuickBooks Online, and explain them in German or English, whichever you prefer.',
          uk: 'We keep the books of companies in the United Kingdom in QuickBooks Online, and explain them in German or English, whichever you prefer.',
          uae: 'We keep the books of companies in Dubai and the UAE in QuickBooks Online, and explain them in German or English, whichever you prefer.',
        }),
      },
      {
        type: 'reasons', h2: 'What working in German means.', lead: 'The books follow local rules. The conversation follows you.',
        items: [
          ['Calls in German', 'Setup, questions and the year-end walk-through, in German if you like.'],
          ['Emails in German', 'Write to us in German or English. We answer in the same language.'],
          ['Books in English', R('Books and reports are kept in English and in the local currency.', { us: 'Books and reports are kept in English and in US dollars.', uk: 'Books and reports are kept in English and in pounds sterling.', uae: 'Books and reports are kept in English and in UAE dirhams.' })],
          ['Explained, not translated', 'We explain what a figure means for you, not just what the line is called.'],
        ],
      },
      {
        type: 'prose', lang: 'de', tone: '', h2: 'Auf Deutsch,', faded: 'kurz erklärt.',
        cols: [
          {
            h3: 'Für wen wir arbeiten',
            p: [
              'Wir führen die Buchhaltung für Unternehmen in den USA, in den Vereinigten Arabischen Emiraten und in Großbritannien, und zwar in QuickBooks Online. Mit uns sprechen Sie Deutsch oder Englisch.',
              'Für Unternehmen mit Sitz in Deutschland arbeiten wir nicht. Steuererklärungen und Steuerberatung bleiben bei Ihrem Steuerberater vor Ort.',
              'Mehr auf Deutsch, mit den Regeln des Landes: [Dubai](/de/buchhaltung-dubai/), [USA](/de/buchhaltung-usa/) und [Großbritannien](/de/buchhaltung-grossbritannien/).',
            ],
          },
          {
            h3: 'So läuft es ab',
            p: 'Nach einem kostenlosen Erstgespräch von etwa 30 Minuten erhalten Sie ein schriftliches Angebot. Danach richten wir QuickBooks Online ein oder übernehmen Ihre bestehende Buchhaltung. Jeden Monat gleichen wir alle Konten ab, prüfen die Zahlen und schließen den Monat ab.',
            ticks: ['Ein fester Ansprechpartner', 'Antwort innerhalb eines Werktags', 'Gespräche per Zoom'],
          },
        ],
      },
      {
        type: 'prose', tone: 'section-paper', h2: 'Good to know.',
        cols: [
          {
            h3: 'Who this is for',
            p: R('German-speaking founders and owners with a company in the United States, the United Arab Emirates or the United Kingdom, who want to understand their numbers without a language barrier.', {
              us: 'German-speaking founders and owners of a US company, who want to understand their numbers without a language barrier.',
              uk: 'German-speaking founders and owners of a UK company, who want to understand their numbers without a language barrier.',
              uae: 'German-speaking founders and owners of a company in Dubai or elsewhere in the UAE, who want to understand their numbers without a language barrier.',
            }),
          },
          {
            h3: 'What we do not do',
            p: 'We do not keep books for companies registered in Germany, and we do not give tax advice in any country. For the tax side we work with your {{adviser}}.',
          },
        ],
      },
      {
        type: 'faq', h2: 'Questions from German-speaking owners.',
        items: [
          ['Do you keep books for German companies?', 'No. We work for companies registered in the United States, the United Arab Emirates and the United Kingdom.'],
          ['Are my reports in German?', 'No. Books and reports are in English. We explain them in German in calls and emails.'],
          ['Can my tax adviser in Germany get access?', 'Yes. You can invite any adviser to your QuickBooks Online file, and we answer their questions in German or English.'],
          ['Is there an extra charge for German?', 'No. German and English are our two working languages.'],
        ],
      },
      { type: 'related', links: ['/about/', '/how-it-works/', '/services/multi-entity-accounting/'] },
      { type: 'cta' },
    ],
  },

  {
    slug: '/how-it-works/', group: 'company',
    nav: 'How it works',
    card: 'From the first call to the first closed month, step by step.',
    title: 'How our accounting service works{{in}}',
    description: 'How working with Lohre & Co. works{{inCountry}}: a free intro call, a written quote, setup in QuickBooks Online and a fixed routine every month.',
    blocks: [
      {
        type: 'hero', h1: 'How it works,', faded: 'from first call to closed month.', photo: 'call',
        lead: 'A free intro call, a written quote, a setup done with you and then the same routine every month. Here is what happens and what we need from you.',
      },
      {
        type: 'steps', h2: 'Getting started.', lead: 'Most clients go from first message to a working setup without leaving their desk.', tone: 'section-paper',
        items: [
          ['Message', 'You write to us. We reply within one business day.'],
          ['Intro call', 'A free 30-minute call on Zoom about your business, your transactions and your accounts.'],
          ['Quote', 'You receive a written quote set up for your business.'],
          ['Setup', 'We set up QuickBooks Online or take over your file, together with you.'],
        ],
      },
      {
        type: 'figure', h2: 'Every month,', faded: 'the same routine.',
        lead: 'You always know what happens when, and what is still open.',
        sheet: sheet('A month with us', 'Who does what, and when', ['When', 'What happens', 'Who'], [
          ['During the month', 'Receipts and statements uploaded to the portal', 'You'],
          ['During the month', 'Transactions recorded and categorised', 'Lohre & Co.'],
          ['After month-end', 'Every bank and card account reconciled', 'Lohre & Co.'],
          ['After month-end', 'Open questions asked and answered', 'Both'],
          ['Close', 'Numbers checked, month locked, reports ready', 'Lohre & Co.'],
        ], false),
      },
      {
        type: 'reasons', h2: 'What we need from you.', lead: 'A short list. If something is missing, we help you find it.',
        items: [
          ['Access', 'An invitation to your QuickBooks Online file, or the go-ahead to set one up.'],
          ['Bank feeds', 'Your bank and card accounts connected in QuickBooks. We guide you through it.'],
          ['Documents', 'Receipts and bills uploaded as they come, from your computer or phone.'],
          ['Answers', 'A short reply when we ask about a transaction we cannot place.'],
        ],
      },
      {
        type: 'photo', photo: 'reports', h2: 'What you get', faded: 'back.',
        lead: 'Books that are current, reports you can read and one person who knows your business.',
        ticks: ['Profit and loss and balance sheet after every close', 'An annual evaluation with a written summary', 'Fast answers from your named account manager'],
        button: ['See all services', '/services/'],
      },
      {
        type: 'steps', h2: 'At year-end.', lead: 'Three steps, because the months are already closed.',
        items: [
          ['Year closed', 'All accounts reconciled to the last day of the year.'],
          ['Evaluation', 'Your year in numbers, with a short written summary, explained on a call.'],
          ['Hand-over', 'Your {{adviser}} gets the figures in the form they need.'],
        ],
      },
      {
        type: 'faq', h2: 'Questions about how we work.',
        items: [
          ['How quickly can we start?', 'Right after you accept the quote. For a new company we can begin at once; taking over existing books starts with a short review.'],
          ['How much of my time does it take?', 'After the setup, mostly uploading documents and answering a few questions a month.'],
          ['Who is my contact?', 'A named account manager who stays your contact from setup to year-end.'],
          ['How do we communicate?', 'By email, in the client portal and on Zoom. We reply within one business day.'],
          ['What if I have a question about QuickBooks itself?', 'Ask us. Bank connections, user access and QuickBooks questions are part of our support.'],
        ],
      },
      { type: 'related', h2: 'Next steps.', links: ['/pricing/', '/client-portal/', '/switching-accountants/'] },
      { type: 'cta' },
    ],
  },

  {
    slug: '/faq/', group: 'company', type: 'faq', scripts: ['filter'],
    nav: 'FAQ',
    card: 'Answers to the questions we hear most, in one place.',
    title: 'Frequently asked questions',
    description: 'Answers about working with Lohre & Co.{{inCountry}}: getting started, monthly bookkeeping, QuickBooks Online, pricing, the client portal and year-end.',
    h1: 'Questions,', faded: 'answered.',
    lead: 'What clients ask before they start and during the first months. If your question is not here, one message gets you a personal reply.',
    groups: [
      {
        h: 'Getting started', lead: 'From the first message to the first closed month.',
        items: [
          ['How do I become a client?', 'Write to us through the [contact form](/contact/). We reply within one business day and arrange a free 30-minute intro call. After the call you get a written quote.'],
          ['What does the intro call cover?', 'Your business, your transactions and your accounts. Afterwards we know what we would need to start, and you know how we work.'],
          ['How quickly can you start?', 'For a new company, right away. For existing books we first review the file.'],
          ['What do you need from me to start?', 'Access to QuickBooks Online or your old books, bank and card statements for the open months, and a list of open invoices and bills.'],
          ['Can I switch from another accountant?', 'Yes. [Switching accountants](/switching-accountants/) explains the steps.'],
          ['Which businesses do you work with?', 'Businesses registered in the United States, the United Arab Emirates and the United Kingdom, from new companies to groups with several entities. See [industries](/industries/).'],
        ],
      },
      {
        h: 'Monthly bookkeeping', lead: 'What happens every month.',
        items: [
          ['What is included in monthly bookkeeping?', 'Recording and categorising transactions, reconciling every bank and card account, matching receipts, checks before the close and monthly reports. See [bookkeeping](/services/bookkeeping/).'],
          ['How do I send you receipts?', 'You upload them in the client portal, from your computer or your phone.'],
          ['When do I get my reports?', 'After each month is closed. The timing depends mainly on how quickly documents arrive; we agree a rhythm at the start.'],
          ['What if a transaction is unclear?', 'We ask you once, with the amount and the date. Your answer goes into the books.'],
          ['My books are months behind. Can you help?', 'Yes. See [catch-up bookkeeping](/services/catch-up-bookkeeping/).'],
          ['Do you run payroll?', 'No. We record payroll in the books and give your payroll provider the figures they need.'],
        ],
      },
      {
        h: 'QuickBooks Online', lead: 'The software we keep your books in.',
        items: [
          ['Why QuickBooks Online?', 'It runs in the browser, connects to your bank and lets you, us and your {{adviser}} look at the same books at the same time.'],
          ['Do I need my own subscription?', 'Yes. The subscription and the data are yours.'],
          ['Can you move my books from other software?', 'Yes, from QuickBooks Desktop, other software or spreadsheets. See [migration](/services/quickbooks-migration/).'],
          ['Do you work with other accounting software?', 'No. We work in QuickBooks Online.'],
          ['Can my team keep using QuickBooks?', 'Yes. Your team keeps its access, for example to create invoices. We agree who does what.'],
          ['My QuickBooks file is a mess. Where do we start?', 'With a review. Then we correct it month by month. See [QuickBooks cleanup](/services/quickbooks-cleanup/).'],
        ],
      },
      {
        h: 'Tax and year-end', lead: 'Where our work ends and your tax adviser takes over.',
        items: [
          ['Do you prepare tax returns?', 'No. {{adviserText}}'],
          ['Do you give tax advice?', 'No. Questions about how something is taxed go to your {{adviser}}. We set up the books the way they decide.'],
          ['What do I get at year-end?', 'A profit and loss and a balance sheet for the full year, next to the year before, with a short written summary. See [annual evaluations](/services/annual-evaluations/).'],
          ['Do you record {{tax}}?', 'Yes. {{taxText}}'],
        ],
      },
      {
        h: 'Pricing', lead: 'How quotes work.',
        items: [
          ['What does it cost?', 'Every offer is set up for the business. How quotes work and where our smallest package starts is on the [pricing page](/pricing/).'],
          ['What decides the price?', 'The number of bank and card accounts, the number of transactions, the number of companies and the scope of the work.'],
          ['Is the intro call free?', 'Yes. It takes about 30 minutes.'],
          ['Do you have special terms for startups?', 'Yes. Startups can start with us right away, on very fair terms.'],
        ],
      },
      {
        h: 'Working with us', lead: 'People, languages and tools.',
        items: [
          ['Who works on my books?', 'Our permanent team. We do not pass your books to freelancers or other outside contractors.'],
          ['How much experience do you have?', 'Three years. More than 96 clients trust us with their accounting.'],
          ['Will I have one contact?', 'Yes, a named account manager from setup to year-end.'],
          ['Which languages do you work in?', 'English and German. See [German-speaking accountants](/german-speaking-accountants/).'],
          ['How do we meet?', 'On Zoom. You see the figures on screen while we explain them.'],
          ['What is the client portal?', 'One login for uploading documents, downloading reports and writing to your account manager. See [client portal](/client-portal/).'],
          ['How fast do you answer?', 'We reply within one business day.'],
        ],
      },
    ],
  },

  {
    slug: '/sitemap/', group: 'resource', type: 'sitemap',
    nav: 'Sitemap',
    card: 'Every page of this website on one page.',
    title: 'Sitemap: all pages',
    description: 'All pages of the Lohre & Co. website for businesses{{inCountry}} on one page: services, industries, guides, glossary, pricing and contact.',
    h1: 'Sitemap.', faded: 'Every page in one place.',
    lead: 'Services, industries, guides and everything about the firm.',
  },
];
