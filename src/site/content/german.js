// The three pages in German, for owners who speak German and have a company in Dubai, the US or the UK.
// They exist once, under /de/, and have their own header and footer (GermanFrame in Document.jsx).
//
// Rules for these texts:
// - Every figure and date was read in the official source linked next to it, in December 2026. Read them again every
//   year, together with rules.js, then change STAND.
// - What we offer is the recording of current transactions for companies abroad. No tax advice, no tax returns and no
//   help with German taxes: in Germany that is reserved to tax advisers (StBerG, sections 1, 5 and 6).
import { regions } from '../regions.js';
import { sheet } from '../texts.js';

const STAND = 'Dezember 2026';

/** The wording of a country in German. The rest, such as the currency factor, comes from regions.js. */
const inGerman = (key, words) => ({ ...regions.find((region) => region.key === key), path: '', lang: 'de', locale: 'de-DE', ogLocale: 'de_DE', ...words });

const german = (region, { slug, nav, label, english, title, description, h1, lead, company, tax, rules, questions }) => ({
  slug: `/de/${slug}/`, group: 'service', serviceType: 'Laufende Buchhaltung', nav, label, english, title, description, region,
  blocks: [
    {
      type: 'hero', h1, faded: 'auf Deutsch erklärt.', lead, button: ['Kostenloses Erstgespräch', '#contact-form'],
      sheet: sheet('Ihre Zahlen, übersetzt', 'Dieselben Posten, andere Namen', ['In Deutschland', 'In Ihren Berichten'], ({ t }) => [
        ['Umsatzerlöse', t.income], ['Wareneinsatz', t.cost], ['Rohertrag', t.gross],
        ['Forderungen', t.receivable], ['Verbindlichkeiten', t.payable], ['Jahresüberschuss', t.net],
      ], 'Wir erklären Ihnen jeden Posten auf Deutsch.'),
    },
    {
      type: 'reasons', h2: 'Was wir übernehmen.', lead: 'Die laufende Buchhaltung, jeden Monat nach demselben Ablauf.',
      items: [
        ['Laufende Buchungen', 'Alle Ein- und Ausgänge werden in QuickBooks Online auf das richtige Konto gebucht.'],
        ['Abgestimmte Konten', 'Jedes Bank- und Kartenkonto wird mit dem Auszug verglichen, bis die Differenz null ist.'],
        ['Belege', 'Rechnungen und Quittungen werden der Buchung zugeordnet. Fehlt ein Beleg, fragen wir danach.'],
        tax,
        ['Monatliche Berichte', `Gewinn- und Verlustrechnung und Bilanz nach jedem Monat, in ${region.currency}. Wir gehen sie mit Ihnen auf Deutsch durch.`],
        ['Übergabe', `${region.adviserWith} bekommt die Zahlen in der gewünschten Form. Rückfragen beantworten wir.`],
      ],
    },
    {
      type: 'prose', h2: 'Was anders ist', faded: 'als in Deutschland.',
      lead: `Aus den amtlichen Quellen, Stand ${STAND}. Was für Ihre Firma gilt, entscheidet ${region.adviserYour}.`,
      cols: rules,
    },
    {
      type: 'steps', h2: 'So fangen wir an.', lead: 'Alles per E-Mail und Zoom, auf Deutsch oder Englisch.',
      items: [
        ['Erstgespräch', 'Etwa 30 Minuten, kostenlos. Wir sehen uns Ihre Firma und Ihre Konten an.'],
        ['Angebot', 'Sie bekommen einen schriftlichen Preis. Erst danach entscheiden Sie.'],
        ['Start', 'Wir richten QuickBooks Online ein oder übernehmen Ihre bisherige Buchhaltung.'],
        ['Jeden Monat', 'Buchen, abstimmen, prüfen. Dann wird der Monat geschlossen und Sie bekommen die Berichte.'],
      ],
    },
    {
      type: 'faq', h2: 'Häufige Fragen.', lead: 'Ihre Frage ist nicht dabei? Schreiben Sie uns, wir antworten persönlich.', button: ['Frage stellen', '#contact-form'],
      items: [
        ...questions,
        ['Machen Sie auch die Steuererklärung?', `Nein. Wir führen die Bücher und geben keine Steuerberatung. Die Erklärung macht ${region.adviserYour}. Wir liefern die Zahlen dafür.`],
        ['Und die Steuern in Deutschland?', 'Dazu beraten wir nicht. Ob Sie oder Ihre Firma auch in Deutschland Steuern zahlen müssen, klärt ein Steuerberater in Deutschland. Er kann Zugriff auf Ihre Bücher bekommen.'],
        ['Arbeiten Sie auch für Firmen in Deutschland?', `Nein. Wir arbeiten für Firmen in den USA, in Großbritannien und in den Vereinigten Arabischen Emiraten.`],
        ['Sind die Berichte auf Deutsch?', `Die Bücher und Berichte sind auf Englisch, damit vor Ort jeder damit arbeiten kann. Wir erklären sie Ihnen auf Deutsch.`],
        ['Was kostet es?', `Das hängt davon ab, wie viele Buchungen ${company} im Monat hat. Das kleinste Paket beginnt bei ${region.price} im Monat. Den genauen Preis bekommen Sie nach dem Erstgespräch schriftlich.`],
      ],
    },
  ],
});

const UAE = inGerman('uae', { price: '370 AED', currency: 'Dirham', adviserYour: 'Ihr Tax Agent vor Ort', adviserWith: 'Ihr Tax Agent' });
const US = inGerman('us', { price: '100 $', currency: 'US-Dollar', adviserYour: 'Ihr CPA in den USA', adviserWith: 'Ihr CPA' });
const UK = inGerman('uk', { price: '80 £', currency: 'Pfund', adviserYour: 'Ihr Steuerberater in Großbritannien', adviserWith: 'Ihr Steuerberater vor Ort' });

const FTA_RETURN = 'https://tax.gov.ae/en/media.centre/news/pr.28082025.aspx';

export default [
  german(UAE, {
    slug: 'buchhaltung-dubai', nav: 'Buchhaltung in Dubai', label: 'Dubai', english: '/uae/', company: 'Ihre Firma',
    title: 'Buchhaltung in Dubai auf Deutsch | Lohre & Co.',
    description: 'Laufende Buchhaltung für Ihre Firma in Dubai und den VAE: in QuickBooks Online gebucht, jeden Monat abgestimmt und auf Deutsch erklärt.',
    h1: 'Buchhaltung für Ihre Firma in Dubai,',
    lead: 'Sie haben eine Firma in Dubai oder in einem anderen Emirat? Wir führen die Bücher in QuickBooks Online und sprechen mit Ihnen Deutsch.',
    tax: ['VAT getrennt gebucht', 'Die Umsatzsteuer aus Verkäufen und Einkäufen steht auf eigenen Konten, jeweils mit der Rechnung dazu.'],
    rules: [
      {
        h3: 'Körperschaftsteuer',
        p: [
          'Für Geschäftsjahre, die ab dem 1. Juni 2023 begonnen haben, gibt es auch in den VAE eine Steuer auf den Gewinn: 0 % bis 375.000 AED und 9 % auf alles darüber ([Regierung der VAE](https://u.ae/en/information-and-services/finance-and-investment/taxation/corporate-tax)).',
          `Erklärung und Zahlung sind innerhalb von neun Monaten nach dem Ende des Steuerzeitraums fällig ([Federal Tax Authority](${FTA_RETURN})). Für ein Jahr bis 31. Dezember 2026 ist das der 30. September 2027.`,
        ],
      },
      {
        h3: 'Firmen in einer Free Zone',
        p: [
          'Auch sie melden sich für die Steuer an und geben eine Erklärung ab. Die 0 % gelten nur für bestimmte Einkünfte und nur, wenn alle Bedingungen erfüllt sind. Dazu gehört ein geprüfter Jahresabschluss.',
          'Für diese Firmen gilt die Grenze von 375.000 AED nicht: Alle übrigen Einkünfte werden mit 9 % besteuert ([Federal Tax Authority](https://tax.gov.ae/Datafolder/Files/Pdf/2024/CT%20Bulletin/Basic%20Tax%20Information%20bulletin-%20Free%20Zone%20Person-English.pdf)).',
        ],
      },
      {
        h3: 'Umsatzsteuer (VAT)',
        p: [
          'Die Anmeldung ist Pflicht, wenn die steuerpflichtigen Umsätze und Importe der letzten 12 Monate über 375.000 AED lagen oder in den nächsten 30 Tagen darüber liegen werden. Über 187.500 AED ist sie freiwillig möglich ([Federal Tax Authority](https://tax.gov.ae/en/taxes/Vat/vat.topics/registration.for.vat.aspx)).',
          'Für Erklärung und Zahlung haben Sie [28 Tage](https://tax.gov.ae/en/taxes/Vat/vat.topics/filing.vat.returns.and.making.payments.aspx) nach dem Ende des Steuerzeitraums. In Deutschland sind es für die Voranmeldung [zehn Tage](https://www.gesetze-im-internet.de/ustg_1980/__18.html).',
        ],
      },
      {
        h3: 'Elektronische Rechnungen ab 2027',
        p: 'Rechnungen zwischen Firmen laufen dann über einen zugelassenen Anbieter ([Federal Tax Authority](https://tax.gov.ae/en/media.centre/news/federal.tax.authority.calls.on.persons.subject.to.einvoicing.to.comply.wit.the.prescribed.legal.deadlines.and.avoid.administrative.penalties.aspx)).',
        ticks: ['Jahresumsatz ab 50 Millionen AED: ab 1. Januar 2027', 'Jahresumsatz darunter: Anbieter bis 31. März 2027 beauftragen, Start bis 1. Juli 2027'],
      },
    ],
    questions: [
      ['Brauche ich eine Buchhaltung, wenn ich 0 % Steuern zahle?', `Ja. Die Steuerbehörde verlangt Unterlagen, die die Angaben in der Erklärung belegen, und zwar mindestens 7 Jahre lang. Das gilt auch für Firmen, die von der Steuer befreit sind ([Federal Tax Authority](${FTA_RETURN})).`],
    ],
  }),

  german(US, {
    slug: 'buchhaltung-usa', nav: 'Buchhaltung in den USA', label: 'USA', english: '/us/', company: 'Ihre Firma',
    title: 'Buchhaltung für US-Firmen auf Deutsch | Lohre & Co.',
    description: 'Laufende Buchhaltung für Ihre LLC oder Corporation in den USA: in QuickBooks Online gebucht, jeden Monat abgestimmt und auf Deutsch erklärt.',
    h1: 'Buchhaltung für Ihre US-Firma,',
    lead: 'Sie haben eine LLC oder eine Corporation in den USA? Wir führen die Bücher in QuickBooks Online und sprechen mit Ihnen Deutsch.',
    tax: ['Sales Tax getrennt gebucht', 'Die Sales Tax, die Sie von Kunden einnehmen, steht auf einem eigenen Konto und nicht im Umsatz.'],
    rules: [
      {
        h3: 'Sales Tax statt Umsatzsteuer',
        p: [
          'Einen Vorsteuerabzug wie in Deutschland gibt es nicht. Sales Tax, die Sie beim Einkauf zahlen, gehört zu den Kosten des Einkaufs ([IRS](https://www.irs.gov/publications/p334)).',
          'Ab wann Sie selbst Sales Tax berechnen müssen, legt jeder Bundesstaat fest. Texas verlangt von Verkäufern aus anderen Staaten keine Anmeldung, solange ihr Umsatz in Texas in den letzten zwölf Monaten unter 500.000 $ lag ([Texas Comptroller](https://comptroller.texas.gov/taxes/sales/remote-sellers.php)).',
        ],
      },
      {
        h3: 'Die LLC, die Ihnen allein gehört',
        p: [
          'Gehört eine LLC ganz einer Person im Ausland und wird sie steuerlich nicht als eigene Gesellschaft behandelt, muss sie Geschäfte mit ihrem Eigentümer auf Form 5472 melden. Dazu zählen auch Einlagen und Entnahmen ([IRS](https://www.irs.gov/instructions/i5472)).',
          'Fehlt das Formular oder fehlen die Aufzeichnungen dazu, beträgt die Strafe 25.000 $. Deshalb buchen wir jede Einlage und jede Entnahme einzeln und mit Beleg.',
        ],
      },
      {
        h3: 'Wann die Erklärung fällig ist',
        p: 'Es zählt die Rechtsform und das Ende des Steuerjahres. Fällt der Tag auf ein Wochenende oder einen Feiertag, gilt der nächste Werktag.',
        ticks: [
          'Corporation, [Form 1120](https://www.irs.gov/instructions/i1120): 15. April, wenn das Steuerjahr am 31. Dezember endet',
          'Partnership, [Form 1065](https://www.irs.gov/instructions/i1065): 15. März, wenn das Steuerjahr am 31. Dezember endet',
        ],
      },
      {
        h3: 'Zahlungen an Freelancer in den USA',
        p: [
          'Was Sie selbstständigen Auftragnehmern zahlen, melden Sie auf Form 1099-NEC. Für Zahlungen aus dem Jahr 2026 beginnt die Pflicht bei 2.000 $ ([IRS](https://www.irs.gov/instructions/i1099mec)).',
          'Das Formular ist am 31. Januar fällig, für 2026 am 1. Februar 2027, weil der 31. Januar ein Sonntag ist. In den Büchern muss also stehen, wer wie viel und auf welchem Weg bekommen hat.',
        ],
      },
    ],
    questions: [
      ['Ich habe eine LLC ohne US-Umsatz. Brauche ich trotzdem Bücher?', 'Ja. Schon Ihre Einlage oder eine Entnahme kann eine Meldung auf Form 5472 auslösen. Ob das bei Ihnen so ist, entscheidet Ihr CPA. Dafür braucht er vollständige Aufzeichnungen.'],
    ],
  }),

  german(UK, {
    slug: 'buchhaltung-grossbritannien', nav: 'Buchhaltung in Großbritannien', label: 'Großbritannien', english: '/uk/', company: 'Ihre Limited',
    title: 'Buchhaltung für Ihre UK Limited auf Deutsch | Lohre & Co.',
    description: 'Laufende Buchhaltung für Ihre Limited in Großbritannien: in QuickBooks Online gebucht, jeden Monat abgestimmt und auf Deutsch erklärt.',
    h1: 'Buchhaltung für Ihre UK Limited,',
    lead: 'Sie haben eine Limited in Großbritannien? Wir führen die Bücher in QuickBooks Online und sprechen mit Ihnen Deutsch.',
    tax: ['VAT getrennt gebucht', 'Die Umsatzsteuer aus Verkäufen und Einkäufen steht auf eigenen Konten und wird digital aufgezeichnet.'],
    rules: [
      {
        h3: 'Umsatzsteuer (VAT)',
        p: [
          'Die Anmeldung ist Pflicht, wenn der steuerpflichtige Umsatz der letzten 12 Monate über 90.000 £ lag oder in den nächsten 30 Tagen darüber liegen wird. Darunter ist sie freiwillig ([GOV.UK](https://www.gov.uk/register-for-vat)). Der Regelsatz ist [20 %](https://www.gov.uk/vat-rates).',
          'Eine Erklärung für ein Quartal ist einen Monat und 7 Tage nach dessen Ende fällig, die Zahlung am selben Tag ([GOV.UK](https://www.gov.uk/vat-returns/deadlines)).',
        ],
      },
      {
        h3: 'Jahresabschluss beim Companies House',
        p: 'Jede private Limited reicht ihren Abschluss innerhalb von 9 Monaten nach Ende des Geschäftsjahres ein, den allerersten innerhalb von 21 Monaten nach der Eintragung ([GOV.UK](https://www.gov.uk/prepare-file-annual-accounts-for-limited-company)). Wer zu spät ist, zahlt automatisch eine [Strafe](https://www.gov.uk/annual-accounts/penalties-for-late-filing).',
        ticks: ['Bis 1 Monat zu spät: 150 £', '1 bis 3 Monate: 375 £', '3 bis 6 Monate: 750 £', 'Mehr als 6 Monate: 1.500 £'],
      },
      {
        h3: 'Erst zahlen, dann erklären',
        p: [
          'Die Körperschaftsteuer (Corporation Tax) ist 9 Monate und 1 Tag nach Ende des Abrechnungszeitraums fällig. Die Steuererklärung selbst hat 12 Monate Zeit ([GOV.UK](https://www.gov.uk/prepare-file-annual-accounts-for-limited-company)).',
          'Die Zahlen müssen also fertig sein, bevor die Erklärung fällig ist.',
        ],
      },
      {
        h3: 'Aufbewahrung',
        p: [
          'Eine Limited bewahrt ihre Unterlagen 6 Jahre ab dem Ende des Geschäftsjahres auf, zu dem sie gehören. In einigen Fällen ist es länger, zum Beispiel bei Maschinen, die länger als 6 Jahre halten sollen ([GOV.UK](https://www.gov.uk/running-a-limited-company/company-and-accounting-records)).',
          'Wer keine Bücher führt, dem drohen 3.000 £ Strafe. Der Geschäftsführer kann sein Amt verlieren.',
        ],
      },
    ],
    questions: [
      ['Meine Limited macht keinen Umsatz. Muss ich etwas tun?', 'Ja. Auch dann reichen Sie beim Companies House einen Jahresabschluss und die jährliche Bestätigung der Firmendaten ein ([GOV.UK](https://www.gov.uk/dormant-company/dormant-for-companies-house)). Was genau nötig ist, entscheidet Ihr Steuerberater in Großbritannien. Wir halten die Bücher dafür bereit.'],
    ],
  }),
];
