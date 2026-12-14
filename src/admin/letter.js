// A letter on our letterhead, A4. The places follow DIN 5008, form B, so the address shows in the window of a DL envelope
// and the marks on the edge say where to fold. The pages are drawn by Paper.jsx and written as a file by pdfOf (pdf.js).
import { LOGO, widthOf } from './pdf.js';

const MM = 72 / 25.4;
const [WIDTH, HEIGHT] = [595.28, 841.89];
const LEFT = 25 * MM;
const RIGHT = 190 * MM;
const INK = '#2c2830';
const GREY = '#6b6672';
const SIZE = 10.5;
const STEP = 14.5;

export const WORDS = {
  de: { contact: 'Ansprechpartner', email: 'E-Mail', reference: 'Unser Zeichen', date: 'Datum', owner: 'Inhaber:', tax: 'Steuernummer', vat: 'USt-IdNr.', page: (at, of) => `Seite ${at} von ${of}`, greeting: 'Sehr geehrte Damen und Herren,', closing: 'Mit freundlichen Grüßen' },
  en: { contact: 'Contact', email: 'Email', reference: 'Our reference', date: 'Date', owner: 'Owner:', tax: 'Tax number', vat: 'VAT ID', page: (at, of) => `Page ${at} of ${of}`, greeting: 'Dear Sir or Madam,', closing: 'Kind regards' },
};
export const dayOf = (date, language) => (/^\d{4}-\d\d-\d\d$/.test(date) ? new Intl.DateTimeFormat(language === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00Z`)) : '');

/** Cuts a word that is wider than the line, such as a long web address. */
function pieces(word, width, bold) {
  const parts = [''];
  for (const sign of word) {
    if (parts.at(-1) && widthOf(parts.at(-1) + sign, SIZE, bold) > width) parts.push(sign);
    else parts[parts.length - 1] += sign;
  }
  return parts;
}

/** Breaks a text with **bold** words into lines: [[{ text, bold, x }]], x counted from the start of the line. */
function wrap(text, width) {
  const lines = [[]];
  let x = 0;
  let gap = false; // whether a space comes before the next word
  text.split('**').forEach((part, index, all) => {
    const bold = index % 2 === 1 && index < all.length - 1;
    const said = index % 2 === 1 && !bold ? `**${part}` : part; // a ** without its partner stays as it is
    for (const word of said.split(/( +)/)) {
      if (!word) continue;
      if (/^ +$/.test(word)) { gap = true; continue; }
      const space = gap && x ? widthOf(' ', SIZE, false) : 0;
      const wide = widthOf(word, SIZE, bold);
      if (x && x + space + wide > width) { lines.push([]); x = 0; } else x += space;
      pieces(word, width, bold).forEach((piece, at) => {
        if (at) { lines.push([]); x = 0; }
        lines.at(-1).push({ text: piece, bold, x });
        x += widthOf(piece, SIZE, bold);
      });
      gap = false;
    }
  });
  return lines;
}

/** The text of a letter as lines: an empty line is a gap, "- " and "1. " start an entry of a list. keep: how many of the next lines stay on the same page. */
function linesOf(body) {
  const lines = [];
  for (const line of body.split('\n')) {
    const [, mark, rest] = /^\s*([-•]|\d{1,2}[.)])\s+(.*)$/.exec(line) || [];
    if (!line.trim()) lines.push({ words: [], height: STEP * 0.7 });
    else {
      const isDot = mark === '-' || mark === '•';
      const indent = !mark ? 0 : isDot ? 12 : 20;
      wrap(mark ? rest : line, RIGHT - LEFT - indent).forEach((words, index, all) => {
        // No single line of a paragraph at the end or the start of a page, and no heading without what follows
        const left = all.length - 1 - index;
        const keep = words.every(({ bold }) => bold) ? left + 2 : index === 0 ? (left <= 2 ? left : 1) : left === 1 ? 1 : 0;
        lines.push({ words: mark && !index ? [{ text: isDot ? '•' : mark, x: -indent }, ...words] : words, indent, keep, height: STEP });
      });
    }
  }
  return lines;
}

/** The columns of the footer, without what is not filled in: [[line, ...], ...], the first line of the first one in bold. */
function footerOf(head, say) {
  const named = (name, value) => value && `${name} ${value}`;
  return [
    [head.name, named(say.owner, head.owner), head.street, head.city, head.country],
    [head.email, head.website],
    [named(say.tax, head.taxNumber), named(say.vat, head.vatId)],
    [head.bank, named('IBAN', head.iban), named('BIC', head.bic)],
  ].map((column) => column.filter(Boolean)).filter((column) => column.length);
}

/** The pages of a letter, in the form layout() in pdf.js describes. Without any text it is an empty sheet with the letterhead. */
export function letterPages(letter, head) {
  const say = WORDS[letter.language] || WORDS.de;
  const footer = footerOf(head, say);
  const footTop = HEIGHT - 14 * MM - (Math.max(...footer.map((column) => column.length)) - 1) * 9.5;
  const bottom = footTop - 30; // where the text ends
  const pages = [];
  let page;
  let y;
  const put = (text, x, at, rest) => text && page.items.push({ text, x, y: at, size: SIZE, color: INK, ...rest });
  const isBlank = !letter.recipient && !letter.subject && !letter.body;

  const start = () => {
    page = { width: WIDTH, height: HEIGHT, items: [] };
    pages.push(page);
    const first = pages.length === 1;
    const wide = (first ? 58 : 40) * MM;
    page.items.push({ logo: [LEFT, 14 * MM, wide, wide / LOGO.ratio] });
    // Footer: the columns share the width, the last one ends at the right edge of the text
    page.items.push({ line: [LEFT, footTop - 14, RIGHT, footTop - 14], weight: 0.5, color: '#c9c7d0' });
    let size = 7.5;
    const widths = () => footer.map((column, at) => Math.max(...column.map((text, line) => widthOf(text, size, !at && !line))));
    const sum = () => widths().reduce((all, one) => all + one, 0);
    while (size > 5.5 && sum() + (footer.length - 1) * 10 > RIGHT - LEFT) size -= 0.25;
    const gap = footer.length > 1 ? (RIGHT - LEFT - sum()) / (footer.length - 1) : 0;
    let x = LEFT;
    footer.forEach((column, at) => {
      column.forEach((text, line) => put(text, x, footTop + line * 9.5, { size, bold: !at && !line, color: at || line ? GREY : INK }));
      x += widths()[at] + gap;
    });
    if (!first) { y = 46 * MM; return; }
    for (const [mark, length] of [[105, 4], [148.5, 6], [210, 4]]) page.items.push({ line: [4 * MM, mark * MM, (4 + length) * MM, mark * MM], weight: 0.4, color: '#a5a1ac' });
    y = 103 * MM;
    if (isBlank) return;
    // Our address in small print above the address, both inside the window
    put([head.name, head.street, head.city].filter(Boolean).join(' · '), LEFT, 60.5 * MM, { size: 6.5, color: GREY });
    letter.recipient.split('\n').slice(0, 6).forEach((text, line) => put(text.trim(), LEFT, 66.5 * MM + line * 13, {}));
    const facts = [[say.contact, letter.signer?.split('\n')[0]], [say.email, head.email], [say.reference, letter.reference], [say.date, dayOf(letter.date, letter.language)]].filter(([, value]) => value);
    facts.forEach(([name, value], line) => {
      put(name, 120 * MM, 60.5 * MM + line * 14, { size: 8, color: GREY });
      put(value, 147 * MM, 60.5 * MM + line * 14, { size: 9 });
    });
    for (const words of wrap(letter.subject, RIGHT - LEFT)) {
      put(words.map(({ text }) => text).join(' '), LEFT, y, { bold: true });
      y += STEP;
    }
    y += STEP;
  };
  start();
  if (isBlank) return pages;

  const lines = linesOf(letter.body.replace(/\s+$/, ''));
  // The closing, room to sign, and the name. It never stands alone on a page: the last two lines go with it.
  const end = [...(letter.closing ? [{ words: [{ text: letter.closing, x: 0 }], height: STEP * 1.8, before: STEP * 0.8 }] : []),
    ...(letter.signer || '').split('\n').filter((text) => text.trim()).map((text, at) => ({ words: [{ text: text.trim(), x: 0 }], height: STEP, before: at ? 0 : STEP * 2.2 }))];
  const tall = (some) => some.reduce((all, one) => all + one.height + (one.before || 0), 0);
  const together = lines.length - Math.min(2, lines.length);
  lines.concat(end).forEach((line, index, all) => {
    const needed = tall(all.slice(index, end.length && index === together ? undefined : index + 1 + (line.keep || 0)));
    if (y + needed - line.height > bottom) start();
    if (!line.words.length && pages.length > 1 && y === 46 * MM) return; // no gap at the top of a page
    y += line.before || 0;
    line.words.forEach(({ text, bold, x }) => put(text, LEFT + (line.indent || 0) + x, y, { bold }));
    y += line.height;
  });
  if (pages.length > 1) pages.forEach((one, index) => one.items.push({ text: say.page(index + 1, pages.length), x: RIGHT, y: footTop - 20, size: 7.5, color: GREY, end: true }));
  return pages;
}
