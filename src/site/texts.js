// Helpers for writing content, and for turning it into the wording of one country version.

// A text that differs by country: R('Default text', { us: '...', uk: '...', uae: '...' })
export const R = (standard, byRegion = {}) => ({ default: standard, ...byRegion });
// An example document. rows is a list of rows, or a function ({ m, t, region, T }) => rows, where
// m(1200) scales an amount to the local currency, t holds the local terms and T(...) marks a total row.
export const sheet = (title, sub, head, rows, note = true) => ({ kind: 'sheet', title, sub, head, rows, note });
export const T = (...cells) => ({ total: true, cells });
export const photo = (name) => ({ kind: 'photo', name });

/** Amounts in the currency of a country version. */
export function money(region) {
  const { factor, locale, symbol } = region;
  const m = (v) => Math.round((v * factor) / 10) * 10;
  const fmt = (v) => (v < 0 ? `(${Math.abs(v).toLocaleString(locale)})` : v.toLocaleString(locale));
  return { m, fmt, cur: (v) => `${symbol}${m(v).toLocaleString(locale)}` };
}

// "Revenue" -> "revenue", but "VAT control account" stays as it is
const lowerTerms = (region) => Object.fromEntries(Object.entries(region.terms).map(([k, v]) => [k, /^[A-Z]{2}/.test(v) ? v : v[0].toLowerCase() + v.slice(1)]));

/** The wording of a text for one country, with its {{placeholders}} still in it. */
export const pick = (value, region) => (value && typeof value === 'object' && 'default' in value ? (value[region.key] ?? value.default) : value);

/** text(value) picks the wording of this country and fills in {{currencyName}}, {{terms.income}}, {{money 1200}} ... */
export function textFor(region) {
  const values = { ...region, lower: lowerTerms(region) };
  const { cur } = money(region);
  return (value) => {
    return String(pick(value, region))
      .replace(/\{\{money (\d+)\}\}/g, (_, amount) => cur(Number(amount)))
      .replace(/\{\{([\w.]+)\}\}/g, (_, path) => {
        const found = path.split('.').reduce((o, k) => o?.[k], values);
        if (found === undefined) throw new Error(`Unknown value: ${path}`);
        return found;
      });
  };
}

/** The same text without links and bold, for the data search engines read. */
export const plain = (text) => String(text).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1');
export const slugify = (text) => plain(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
