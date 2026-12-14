// A letter on our letterhead, A4, in the colours of the firm. The places follow DIN 5008, form B, so the address shows in
// the window of a DL envelope and the marks on the edge say where to fold. The pages are drawn by Paper.jsx and written as
// a file by pdfOf (pdf.js). Everything coloured is a drawing, not a picture, so it stays sharp in print.
import logo from '../../public/assets/logo.svg?raw';
import { measure } from './pdf.js';

const MM = 72 / 25.4;
const [WIDTH, HEIGHT] = [595.28, 841.89];
const LEFT = 25 * MM;
const RIGHT = 190 * MM;
const INK = '#2c2830';
const INK_SOFT = '#3b3541';
const GREY = '#6b6672';
const ROSE = '#c4907e';
const ROSE_DEEP = '#8a5a4a';
const ROSE_LIGHT = '#e6c3b5';
const ROSE_TINT = '#f6ebe6';
const SIZE = 9.75;
const STEP = 14.75;
const EDGE = 4.5; // how much rose shows below the dark area

const LOGO_PATH = /\bd="([^"]+)"/.exec(logo)[1];
const LOGO_SIZE = [877.74, 206.45];
/** The "&" of the logo alone: the part with its upper left corner at 484, 1. */
const AND_PATH = LOGO_PATH.match(/M[^M]*/g).slice(10, 12).join('');

export const WORDS = {
  de: { contact: 'Ansprechpartner', email: 'E-Mail', reference: 'Unser Zeichen', date: 'Datum', owner: 'Inhaber', tax: 'Steuernummer', vat: 'USt-IdNr.', contacts: 'Kontakt', taxes: 'Steuern', account: 'Bankverbindung', page: (at, of) => `Seite ${at} von ${of}`, greeting: 'Sehr geehrte Damen und Herren,', closing: 'Mit freundlichen Grüßen' },
  en: { contact: 'Contact', email: 'Email', reference: 'Our reference', date: 'Date', owner: 'Owner', tax: 'Tax number', vat: 'VAT ID', contacts: 'Contact', taxes: 'Tax', account: 'Bank account', page: (at, of) => `Page ${at} of ${of}`, greeting: 'Dear Sir or Madam,', closing: 'Kind regards' },
};
export const dayOf = (date, language) => (/^\d{4}-\d\d-\d\d$/.test(date) ? new Intl.DateTimeFormat(language === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00Z`)) : '');

/** Cuts a word that is wider than the line, such as a long web address. */
function pieces(word, width, size, bold) {
  const parts = [''];
  for (const sign of word) {
    if (parts.at(-1) && measure(parts.at(-1) + sign, size, bold) > width) parts.push(sign);
    else parts[parts.length - 1] += sign;
  }
  return parts;
}

/** Breaks a text with **bold** words into lines: [[{ text, bold, x }]], x counted from the start of the line. */
function wrap(text, width, size = SIZE, isBold = false) {
  const lines = [[]];
  let x = 0;
  let gap = false; // whether a space comes before the next word
  text.split('**').forEach((part, index, all) => {
    const inside = index % 2 === 1 && index < all.length - 1;
    const bold = isBold || inside;
    const said = index % 2 === 1 && !inside ? `**${part}` : part; // a ** without its partner stays as it is
    for (const word of said.split(/( +)/)) {
      if (!word) continue;
      if (/^ +$/.test(word)) { gap = true; continue; }
      const space = gap && x ? measure(' ', size, bold) : 0;
      const wide = measure(word, size, bold);
      if (x && x + space + wide > width) { lines.push([]); x = 0; } else x += space;
      pieces(word, width, size, bold).forEach((piece, at) => {
        if (at) { lines.push([]); x = 0; }
        lines.at(-1).push({ text: piece, bold, x });
        x += measure(piece, size, bold);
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
      const indent = !mark ? 0 : isDot ? 13 : 20;
      wrap(mark ? rest : line, RIGHT - LEFT - indent).forEach((words, index, all) => {
        // No single line of a paragraph at the end or the start of a page, and no heading without what follows
        const left = all.length - 1 - index;
        const keep = words.every(({ bold }) => bold) ? left + 2 : index === 0 ? (left <= 2 ? left : 1) : left === 1 ? 1 : 0;
        lines.push({ words: mark && !index && !isDot ? [{ text: mark, x: -indent, bold: true, color: ROSE_DEEP }, ...words] : words, dot: isDot && !index, indent, keep, height: STEP });
      });
    }
  }
  return lines;
}

/** The columns of the footer, without what is not filled in: [[heading, line, ...], ...]. */
function footerOf(head, say) {
  const named = (name, value) => value && `${name} ${value}`;
  return [
    [head.name, named(say.owner, head.owner), head.street, head.city, head.country],
    [say.contacts, head.email, head.website],
    [say.taxes, named(say.tax, head.taxNumber), named(say.vat, head.vatId)],
    [say.account, head.bank, named('IBAN', head.iban), named('BIC', head.bic)],
  ].map((column) => column.filter(Boolean)).filter((column, at) => !at || column.length > 1);
}

/** A dark area across the top with a cut corner on the right, and a rose edge along it. */
function band(page, height, cut) {
  const far = EDGE * Math.SQRT2;
  page.items.push(
    { shape: [[0, 0], [WIDTH, 0], [WIDTH, height - cut + far], [WIDTH - cut + far - EDGE, height + EDGE], [0, height + EDGE]], color: ROSE },
    { shape: [[0, 0], [WIDTH, 0], [WIDTH, height - cut], [WIDTH - cut, height], [0, height]], color: INK },
  );
}

/** The pages of a letter, in the form layout() in pdf.js describes. Without any text it is an empty sheet with the letterhead. */
export function letterPages(letter, head) {
  const say = WORDS[letter.language] || WORDS.de;
  const footer = footerOf(head, say);
  const footTop = HEIGHT - 33 - (Math.max(...footer.map((column) => column.length), 4) - 1) * 10.5 - 14; // where the dark area at the bottom starts
  const bottom = footTop - 34; // where the text ends
  const pages = [];
  let page;
  let y;
  const put = (text, x, at, rest) => text && page.items.push({ text, x, y: at, size: SIZE, color: INK, ...rest });
  const draw = (path, x, at, scale, color, rest) => page.items.push({ path, x, y: at, scale, color, ...rest });
  const isBlank = !letter.recipient && !letter.subject && !letter.body;

  const foot = () => {
    const cut = 30;
    const far = EDGE * Math.SQRT2;
    page.items.push(
      { shape: [[0, HEIGHT], [WIDTH, HEIGHT], [WIDTH, footTop - EDGE], [cut - far + EDGE, footTop - EDGE], [0, footTop + cut - far]], color: ROSE },
      { shape: [[0, HEIGHT], [WIDTH, HEIGHT], [WIDTH, footTop], [cut, footTop], [0, footTop + cut]], color: INK },
    );
    // The columns share the width, the last one ends at the right edge of the text
    let size = 7.25;
    const widths = () => footer.map((column) => Math.max(...column.map((text, line) => measure(text, size, !line))));
    const sum = () => widths().reduce((all, one) => all + one, 0);
    while (size > 5.5 && sum() + (footer.length - 1) * 12 > RIGHT - LEFT) size -= 0.25;
    const gap = footer.length > 1 ? Math.min((RIGHT - LEFT - sum()) / (footer.length - 1), 60) : 0;
    let x = LEFT;
    footer.forEach((column, at) => {
      column.forEach((text, line) => put(text, x, footTop + 22 + line * 10.5 + (line ? 2 : 0), { size, bold: !line, color: line ? '#e4e0e6' : at ? ROSE : '#ffffff' }));
      x += widths()[at] + gap;
    });
  };

  const start = () => {
    page = { width: WIDTH, height: HEIGHT, font: 'letter', items: [] };
    pages.push(page);
    if (pages.length > 1) {
      band(page, 15 * MM, 17);
      draw(LOGO_PATH, LEFT, 10.5, 92 / LOGO_SIZE[0], '#ffffff');
      foot();
      y = 34 * MM;
      return;
    }
    const tall = 37 * MM;
    band(page, tall, 38);
    // A large "&" in the dark, its foot cut off by the edge of the area
    draw(AND_PATH, 428 - 484 * 1.38, 12, 1.38, INK_SOFT, { clip: [[0, 0], [WIDTH, 0], [WIDTH, tall - 38], [WIDTH - 38, tall], [0, tall]] });
    draw(LOGO_PATH, LEFT, (tall - 178 / LOGO_SIZE[0] * LOGO_SIZE[1]) / 2 + 1, 178 / LOGO_SIZE[0], '#ffffff');
    foot();
    for (const [mark, length] of [[105, 4], [148.5, 6], [210, 4]]) page.items.push({ line: [4 * MM, mark * MM, (4 + length) * MM, mark * MM], weight: 0.4, color: '#a5a1ac' });
    if (isBlank) return;
    // Our address in small print above the address, both inside the window
    put([head.name, head.street, head.city].filter(Boolean).join(' · '), LEFT, 60.5 * MM, { size: 6, color: GREY });
    letter.recipient.split('\n').slice(0, 6).forEach((text, line) => put(text.trim(), LEFT, 67 * MM + line * 12.75, {}));
    const facts = [[say.contact, letter.signer?.split('\n')[0]], [say.email, head.email], [say.reference, letter.reference], [say.date, dayOf(letter.date, letter.language)]].filter(([, value]) => value);
    const [from, to, top] = [117 * MM, RIGHT, 55 * MM];
    const end = top + 19 + facts.length * 14.5;
    if (facts.length) page.items.push({ shape: [[from, top], [to, top], [to, end - 14], [to - 14, end], [from, end]], color: ROSE_TINT }, { shape: [[from, top], [from + 2.5, top], [from + 2.5, end], [from, end]], color: ROSE });
    facts.forEach(([name, value], line) => {
      put(name, from + 14, top + 20 + line * 14.5, { size: 7.5, color: ROSE_DEEP });
      put(value, from + 82, top + 20 + line * 14.5, { size: 8.25, bold: !line });
    });
    y = 105 * MM;
    for (const words of wrap(letter.subject.replaceAll('**', ''), RIGHT - LEFT, 15, true)) {
      words.forEach(({ text, x }) => put(text, LEFT + x, y, { size: 15, bold: true }));
      y += 19;
    }
    page.items.push({ shape: [[LEFT, y - 9], [LEFT + 30, y - 9], [LEFT + 30, y - 6.5], [LEFT, y - 6.5]], color: ROSE });
    y += 17;
  };
  start();
  if (isBlank) return pages;

  const lines = linesOf(letter.body.replace(/\s+$/, ''));
  // The closing, room to sign, and the name. It never stands alone on a page: the last two lines go with it.
  const end = [...(letter.closing ? [{ words: [{ text: letter.closing, x: 0 }], height: STEP * 1.8, before: STEP * 0.8 }] : []),
    ...(letter.signer || '').split('\n').filter((text) => text.trim()).map((text, at) => ({ words: [{ text: text.trim(), x: 0, bold: !at, color: at ? GREY : INK }], height: STEP, before: at ? 0 : STEP * 2.2 }))];
  const sumOf = (some) => some.reduce((all, one) => all + one.height + (one.before || 0), 0);
  const together = lines.length - Math.min(2, lines.length);
  lines.concat(end).forEach((line, index, all) => {
    const needed = sumOf(all.slice(index, end.length && index === together ? undefined : index + 1 + (line.keep || 0)));
    if (y + needed - line.height > bottom) start();
    if (!line.words.length && pages.length > 1 && y === 34 * MM) return; // no gap at the top of a page
    y += line.before || 0;
    if (line.dot) page.items.push({ shape: [[LEFT, y - 5], [LEFT + 3.4, y - 5], [LEFT + 3.4, y - 1.6], [LEFT, y - 1.6]], color: ROSE });
    line.words.forEach(({ text, bold, x, color = INK }) => put(text, LEFT + (line.indent || 0) + x, y, { bold, color }));
    y += line.height;
  });
  if (pages.length > 1) {
    pages.forEach((one, index) => one.items.push({ text: say.page(index + 1, pages.length), x: RIGHT, y: footTop - EDGE - 9, size: 7.25, color: ROSE_DEEP, end: true }));
    // The following pages say what they belong to
    const [title] = wrap(letter.subject.replaceAll('**', ''), 300, 8);
    for (const one of pages.slice(1)) one.items.push({ text: title.map(({ text }) => text).join(' '), x: RIGHT, y: 25, size: 8, color: ROSE_LIGHT, end: true });
  }
  return pages;
}
