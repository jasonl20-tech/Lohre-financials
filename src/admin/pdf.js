// What we put on paper. layout() places the words and lines of a QuickBooks report on pages, letter.js those of a letter;
// the preview on the screen draws those pages, and pdfOf() writes the same pages as a PDF file. No figure is changed on the way.
import { figure } from '../shared/format.js';

// ---------- How wide Helvetica is, in thousandths of the size, from the space to the tilde ----------
const WIDTHS = {
  normal: '278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584',
  bold: '278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584',
};
for (const key of Object.keys(WIDTHS)) WIDTHS[key] = WIDTHS[key].split(' ').map(Number);
// Signs outside the plain alphabet that the fonts of a PDF know: [code, width, width in bold]
const EXTRA = {
  '€': [128, 556, 556], '‚': [130, 222, 278], '„': [132, 333, 500], '…': [133, 1000, 1000], '‘': [145, 222, 278], '’': [146, 222, 278], '“': [147, 333, 500], '”': [148, 333, 500], '•': [149, 350, 350], '–': [150, 556, 556], '—': [151, 1000, 1000], '™': [153, 1000, 1000],
  '\u00a0': [160, 278, 278], '§': [167, 556, 556], '«': [171, 556, 556], '°': [176, 400, 400], '·': [183, 278, 278], '»': [187, 556, 556], 'ß': [223, 611, 611],
};
/** Whether the fonts of a PDF have every sign of a text. Arabic, for one, is missing and is drawn as a picture. */
const isKnown = (text) => [...text].every((sign) => EXTRA[sign] || (sign >= ' ' && sign <= '~') || (sign >= ' ' && sign <= 'ÿ'));

let board;
function pen(size, bold) {
  board ||= document.createElement('canvas').getContext('2d');
  board.font = `${bold ? 'bold ' : ''}${size}px Helvetica, Arial, sans-serif`;
  return board;
}
export function widthOf(text, size, bold) {
  if (!isKnown(text)) return pen(size, bold).measureText(text).width;
  const widths = WIDTHS[bold ? 'bold' : 'normal'];
  return [...text].reduce((sum, sign) => sum + (EXTRA[sign]?.[bold ? 2 : 1] ?? widths[sign.normalize('NFD').charCodeAt(0) - 32] ?? 556), 0) * size / 1000;
}

// ---------- The font of our letters: Inter, made for the PDF by scripts/fonts/letter.py ----------
const LETTER = [
  { file: '/assets/fonts/letter-400.ttf', name: 'LOHREA+Inter-Regular', weight: 400, box: '-195 -234 1223 997' },
  { file: '/assets/fonts/letter-600.ttf', name: 'LOHREB+Inter-SemiBold', weight: 600, box: '-195 -234 1273 995' },
];
// The signs a PDF can write with this font, by their code
const CODES = Array.from({ length: 224 }, (_, index) => index + 32).filter((code) => ![127, 129, 141, 143, 144, 157].includes(code));
const CODE_OF = new Map(CODES.map((code) => [new TextDecoder('windows-1252').decode(Uint8Array.of(code)), code]));

/** Loads the font; nothing can be measured before. */
export const letterFont = () => Promise.all(LETTER.map(({ weight }) => document.fonts.load(`${weight} 20px Letter`)));

const measured = new Map();
/** How wide a text is in the font of our letters, with the space between its signs as the font wants it. */
export function measure(text, size, bold) {
  const key = `${bold ? 'b' : 'r'}${text}`;
  if (!measured.has(key)) {
    board ||= document.createElement('canvas').getContext('2d');
    board.font = `${bold ? 600 : 400} 1000px Letter, Helvetica, Arial, sans-serif`;
    measured.set(key, board.measureText(text).width);
  }
  return measured.get(key) * size / 1000;
}

/** Breaks a text into lines of a width. */
function wrap(text, width, size, bold) {
  const lines = [];
  for (const word of String(text).split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && widthOf(`${last} ${word}`, size, bold) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

// ---------- Pages ----------
const PAPER = { us: [612, 792], other: [595, 842] }; // Letter and A4
const INK = '#2c2830';
const GREY = '#6b6672';
const EDGE = 46;
export const LOGO = { src: '/assets/logo.svg', ratio: 877.74 / 206.45 };
const shown = (value) => (/^-?[\d,]*\.?\d+$/.test(value) ? figure(value.replace(/,/g, '')) : value);

/**
 * The pages of a report: [{ width, height, items }], an item being { text, x, y, size, bold, end, color },
 * { line: [x1, y1, x2, y2], weight, color } or { logo: [x, y, width, height] }. y counts from the top. The pages of a letter
 * have a font of their own (font: 'letter') and two more items: { shape: [[x, y], …], color }, an area, and
 * { path, x, y, scale, color, clip }, a drawing in the way of an SVG, cut off by the area clip.
 */
export function layout({ report, title, company, period, country, made }) {
  const rows = report.rows.map((row) => ({ ...row, cells: row.cells.map((cell, index) => (index ? shown(cell) : cell)) }));
  const count = Math.max(report.columns.length, ...rows.map((row) => row.cells.length), 1);
  let [width, height] = PAPER[country] || PAPER.other;
  if (count > 7) [width, height] = [height, width];
  const inner = width - 2 * EDGE;
  // The largest size in which every figure fits beside names of a readable width
  let size = 9;
  let columns;
  for (; ; size -= 0.5) {
    columns = Array.from({ length: count }, (_, index) => (index ? Math.max(
      ...String(report.columns[index] || '').split(/\s+/).map((word) => widthOf(word, size - 1, true)),
      ...rows.map((row) => widthOf(row.cells[index] || '', size, row.kind === 'total')),
    ) + size * 1.3 : 0));
    columns[0] = inner - columns.reduce((sum, value) => sum + value, 0);
    if (columns[0] >= size * 17 || size <= 5) break;
  }
  const ends = columns.map((_, index) => EDGE + columns.slice(0, index + 1).reduce((sum, value) => sum + value, 0));
  const step = size * 1.35;

  const pages = [];
  let page;
  let y;
  const put = (text, x, at, rest) => page.items.push({ text: String(text), x, y: at, size, color: INK, ...rest });
  const rule = (at, weight, color) => page.items.push({ line: [EDGE, at, width - EDGE, at], weight, color });
  const start = () => {
    page = { width, height, items: [] };
    pages.push(page);
    if (pages.length === 1) {
      page.items.push({ logo: [width - EDGE - 24 * LOGO.ratio, EDGE - 6, 24 * LOGO.ratio, 24] });
      put(title, EDGE, EDGE + 12, { size: 18, bold: true });
      put(company, EDGE, EDGE + 32, { size: 10.5 });
      put(period, EDGE, EDGE + 47, { size: 9, color: GREY });
      y = EDGE + 74;
    } else {
      put(`${title}, ${company}`, EDGE, EDGE, { size: 9, color: GREY });
      y = EDGE + 22;
    }
    const heads = report.columns.map((column, index) => (index && column ? wrap(column, columns[index] - size * 0.6, size - 1, true) : []));
    const tall = Math.max(...heads.map((lines) => lines.length), 0);
    if (tall && report.columns.filter(Boolean).length > 1) {
      heads.forEach((lines, index) => lines.forEach((text, line) => put(text, ends[index], y + (tall - lines.length + line) * (size + 1), { size: size - 1, bold: true, end: true, color: GREY })));
      y += tall * (size + 1) - 2;
    }
    rule(y, 0.8, INK);
    y += 2;
  };
  start();
  for (const row of rows) {
    const bold = row.kind !== 'line';
    const x = EDGE + Math.min(row.level, 6) * size * 1.1;
    const lines = wrap(row.cells[0], (row.cells.length === 1 ? width - EDGE : ends[0]) - x - size * 0.5, size, bold);
    const tall = lines.length * step + size * 0.6;
    if (y + tall > height - EDGE - 18) start();
    const isSum = row.kind === 'total' && !row.level;
    const base = y + size * 0.3 + size;
    lines.forEach((text, index) => put(text, x, base + index * step, { bold }));
    row.cells.forEach((cell, index) => { if (index && cell) put(cell, ends[index], base, { bold, end: true }); });
    y += tall;
    rule(y, isSum ? 0.8 : 0.3, isSum ? INK : '#d8d6dd');
    if (isSum) y += size * 0.7;
  }
  if (!rows.length) put('QuickBooks has no figures for this period.', EDGE, y + 18, { color: GREY });
  pages.forEach((one, index) => {
    const at = height - EDGE + 12;
    one.items.push({ text: `Lohre & Co. Financial Group · From QuickBooks Online, ${made}`, x: EDGE, y: at, size: 7.5, color: GREY }, { text: `Page ${index + 1} of ${pages.length}`, x: width - EDGE, y: at, size: 7.5, color: GREY, end: true });
  });
  return pages;
}

// ---------- The file ----------
const num = (value) => String(Math.round(value * 100) / 100);
const rgb = (hex) => [1, 3, 5].map((at) => num(parseInt(hex.slice(at, at + 2), 16) / 255)).join(' ');
const bytesOf = (text) => [...text].map((sign) => String.fromCharCode(EXTRA[sign]?.[0] ?? sign.charCodeAt(0))).join('').replace(/[\\()]/g, '\\$&');

/** An SVG path of the commands M, c, l and z in the commands of a PDF. */
const pathOf = (path) => {
  let [x, y] = [0, 0];
  return [...path.matchAll(/([Mclz])([^Mclz]*)/g)].map(([, command, rest]) => {
    if (command === 'z') return 'h';
    const values = (rest.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (command === 'M') { [x, y] = values; return `${num(x)} ${num(y)} m`; }
    const size = command === 'c' ? 6 : 2;
    const parts = [];
    for (let at = 0; at < values.length; at += size) {
      const points = values.slice(at, at + size).map((value, index) => value + (index % 2 ? y : x));
      [x, y] = points.slice(-2);
      parts.push(`${points.map(num).join(' ')} ${size === 6 ? 'c' : 'l'}`);
    }
    return parts.join(' ');
  }).join(' ');
};

/** A text in the font of our letters, with the spacing between its signs. */
function letterText(text, bold) {
  const signs = [...text];
  return `[${signs.map((sign, index) => {
    const next = signs[index + 1];
    const apart = next ? Math.round(measure(sign, 1000, bold) + measure(next, 1000, bold) - measure(sign + next, 1000, bold)) : 0;
    return `<${CODE_OF.get(sign).toString(16)}>${apart ? ` ${apart} ` : ''}`;
  }).join('').replace(/><(?=[0-9a-f])/g, '')}] TJ`;
}

const textOf = (buffer) => { const bytes = new Uint8Array(buffer); let text = ''; for (let at = 0; at < bytes.length; at += 8192) text += String.fromCharCode(...bytes.subarray(at, at + 8192)); return text; };
/** Makes the data of a file smaller, the way a PDF can read it. */
const packed = async (data) => textOf(await new Response(new Blob([Uint8Array.from(data, (sign) => sign.charCodeAt(0))]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());

/** A drawing as a picture for the PDF: paint(context) on white, width by height points. */
function pictureOf(width, height, paint) {
  const canvas = document.createElement('canvas');
  const scale = 5;
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.scale(scale, scale);
  paint(context);
  return { width: canvas.width, height: canvas.height, data: atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]) };
}

/** Writes pages as one PDF file. */
export async function pdfOf(pages, title) {
  const isLetter = pages.some((page) => page.font);
  const objects = [];
  const add = (body) => objects.push(body); // gives the number of the object
  const stream = (dict, data) => `<< ${dict} /Length ${data.length} >>\nstream\n${data}\nendstream`;
  const picture = ({ width, height, data }) => add(stream(`/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, data));
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(''); // the list of pages, written at the end
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  let mark;
  const own = []; // the numbers of our own fonts
  if (isLetter) {
    await letterFont();
    for (const { file, name, weight, box } of LETTER) {
      const data = textOf(await (await fetch(file)).arrayBuffer());
      const font = add(stream(`/Filter /FlateDecode /Length1 ${data.length}`, await packed(data)));
      const about = add(`<< /Type /FontDescriptor /FontName /${name} /Flags 32 /FontBBox [${box}] /ItalicAngle 0 /Ascent 969 /Descent -241 /CapHeight 728 /StemV ${weight / 5} /FontFile2 ${font} 0 R >>`);
      const widths = Array.from({ length: 224 }, (_, index) => { const sign = [...CODE_OF].find(([, code]) => code === index + 32); return sign ? num(measure(sign[0], 1000, weight === 600)) : 0; });
      own.push(add(`<< /Type /Font /Subtype /TrueType /BaseFont /${name} /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${widths.join(' ')}] /FontDescriptor ${about} 0 R >>`));
    }
  } else {
    const logo = new Image();
    logo.src = LOGO.src;
    await logo.decode();
    mark = picture(pictureOf(200, 200 / LOGO.ratio, (context) => context.drawImage(logo, 0, 0, 200, 200 / LOGO.ratio)));
  }
  const kids = [];
  for (const { width, height, items } of pages) {
    const pictures = mark ? [mark] : [];
    const areaOf = (shape) => `${shape.map(([x, y], index) => `${num(x)} ${num(height - y)} ${index ? 'l' : 'm'}`).join(' ')} h`;
    const image = (object, x, y, w, h) => `q ${num(w)} 0 0 ${num(h)} ${num(x)} ${num(height - y - h)} cm /P${object} Do Q`;
    const content = items.map((item) => {
      if (item.logo) return image(mark, ...item.logo);
      if (item.line) { const [x1, y1, x2, y2] = item.line; return `${rgb(item.color)} RG ${item.weight} w ${num(x1)} ${num(height - y1)} m ${num(x2)} ${num(height - y2)} l S`; }
      if (item.shape) return `${rgb(item.color)} rg ${areaOf(item.shape)} f`;
      if (item.path) return `q ${item.clip ? `${areaOf(item.clip)} W n ` : ''}${rgb(item.color)} rg ${item.scale} 0 0 ${-item.scale} ${num(item.x)} ${num(height - item.y)} cm ${pathOf(item.path)} f Q`;
      const { text, size, bold } = item;
      const wide = isLetter ? measure(text, size, bold) : widthOf(text, size, bold);
      const x = item.end ? item.x - wide : item.x;
      if (isLetter && [...text].every((sign) => CODE_OF.has(sign))) return `BT ${rgb(item.color)} rg /F${bold ? 4 : 3} ${size} Tf ${num(x)} ${num(height - item.y)} Td ${letterText(text, bold)} ET`;
      if (!isLetter && isKnown(text)) return `BT ${rgb(item.color)} rg /F${bold ? 2 : 1} ${size} Tf ${num(x)} ${num(height - item.y)} Td (${bytesOf(text)}) Tj ET`;
      const object = picture(pictureOf(wide, size * 1.3, (context) => { context.font = isLetter ? `${bold ? 600 : 400} ${size}px Letter, Helvetica, Arial, sans-serif` : pen(size, bold).font; context.fillStyle = item.color; context.fillText(text, 0, size); }));
      pictures.push(object);
      return image(object, x, item.y - size, wide, size * 1.3);
    }).join('\n');
    const body = add(stream('/Filter /FlateDecode', await packed(content)));
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents ${body} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R${own.map((font, index) => ` /F${index + 3} ${font} 0 R`).join('')} >> /XObject << ${pictures.map((object) => `/P${object} ${object} 0 R`).join(' ')} >> >> >>`));
  }
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((kid) => `${kid} 0 R`).join(' ')}] >>`;
  const info = add(`<< /Title (${isKnown(title) ? bytesOf(title) : 'Report'}) >>`);
  let file = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const places = objects.map((body, index) => { const at = file.length; file += `${index + 1} 0 obj\n${body}\nendobj\n`; return at; });
  const table = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${places.map((at) => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${table}\n%%EOF`;
  return new Blob([Uint8Array.from(file, (sign) => sign.charCodeAt(0))], { type: 'application/pdf' });
}

/** Hands a file to the person. */
export function saveFile(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ');
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
