// Reads the statement of a bank from a CSV file. Every bank writes it differently, so the columns are guessed from their
// headings and can be corrected before anything is imported.

/** The text of a file. Older bank programs do not write UTF-8. */
export async function textOf(file) {
  const bytes = await file.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

function split(text, mark) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const end = () => { row.push(cell.trim()); cell = ''; };
  for (let at = 0; at < text.length; at += 1) {
    const sign = text[at];
    if (quoted) { if (sign !== '"') cell += sign; else if (text[at + 1] === '"') { cell += '"'; at += 1; } else quoted = false; }
    else if (sign === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (sign === mark) end();
    else if (sign === '\n') { end(); rows.push(row); row = []; }
    else if (sign !== '\r') cell += sign;
  }
  if (cell || row.length) { end(); rows.push(row); }
  return rows.filter((entry) => entry.some(Boolean));
}

const HEADS = {
  date: /^(transaction |posting |posted |value |booking )?date$|^(date|posted|completed date|started date)\b/i,
  text: /desc|narrat|detail|memo|payee|merchant|particular|reference|^name$/i,
  amount: /^(transaction )?amount\b|^value( \(|$)|^amount/i,
  out: /debit|paid out|money out|withdraw|^out$/i,
  in: /credit|paid in|money in|deposit|^in$/i,
};

/** The amount in a cell as a number, or null: "(1,234.50)" and "1.234,50-" are both negative. */
export function numberIn(cell) {
  let text = String(cell ?? '').replace(/[^\d.,()+\-−]/g, '').replace('−', '-');
  if (!/\d/.test(text)) return null;
  const isNegative = /^\(.*\)$/.test(text) || text.includes('-');
  text = text.replace(/[()+-]/g, '');
  // The last of both signs is the decimal one; a single comma with two digits behind it is one as well
  if (text.lastIndexOf(',') > text.lastIndexOf('.') && (text.includes('.') || /,\d{1,2}$/.test(text))) text = text.replace(/\./g, '').replace(',', '.');
  const value = Number(text.replace(/,/g, ''));
  return Number.isFinite(value) ? (isNegative ? -value : value) : null;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** order: 'dmy' or 'mdy', for dates such as 03/04/2026. Returns '2026-04-03' or null. */
export function dateIn(cell, order) {
  const text = String(cell ?? '').trim();
  const make = (year, month, day) => {
    const full = Number(year) < 100 ? 2000 + Number(year) : Number(year);
    const date = new Date(Date.UTC(full, month - 1, day));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === Number(day) ? date.toISOString().slice(0, 10) : null;
  };
  let found = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(text) || /^(\d{4})(\d\d)(\d\d)$/.exec(text);
  if (found) return make(found[1], Number(found[2]), found[3]);
  found = /^(\d{1,2})[ \-/.]([a-z]{3})[a-z]*[ \-/.,]+(\d{2,4})/i.exec(text);
  if (found) return make(found[3], MONTHS.indexOf(found[2].toLowerCase()) + 1, found[1]);
  found = /^([a-z]{3})[a-z]*\.? (\d{1,2}),? (\d{4})/i.exec(text);
  if (found) return make(found[3], MONTHS.indexOf(found[1].toLowerCase()) + 1, found[2]);
  found = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/.exec(text);
  if (!found) return null;
  return order === 'mdy' ? make(found[3], Number(found[1]), found[2]) : make(found[3], Number(found[2]), found[1]);
}

/** A file as { head, rows, columns, order }. columns: which column is what, { date, text: [columns], amount, out, in }, -1 for none. */
export function readTable(text, country) {
  const start = text.replace(/^﻿/, '');
  const [rows] = [',', ';', '\t'].map((mark) => split(start, mark)).sort((a, b) => Math.max(...b.slice(0, 20).map((row) => row.length), 0) - Math.max(...a.slice(0, 20).map((row) => row.length), 0));
  if (!rows?.length) return null;
  // Some banks write their name and the account above the table
  const at = rows.slice(0, 30).findIndex((row) => row.some((cell) => HEADS.date.test(cell)) && row.some((cell) => HEADS.amount.test(cell) || HEADS.out.test(cell) || HEADS.in.test(cell)));
  const head = at < 0 ? rows[0].map((_, index) => `Column ${index + 1}`) : rows[at];
  const body = at < 0 ? rows : rows.slice(at + 1);
  const column = (kind) => (at < 0 ? -1 : head.findIndex((cell) => HEADS[kind].test(cell)));
  const columns = { date: column('date'), amount: column('amount'), out: -1, in: -1, text: at < 0 ? [] : head.flatMap((cell, index) => (HEADS.text.test(cell) && !HEADS.date.test(cell) ? [index] : [])) };
  if (columns.amount < 0) Object.assign(columns, { out: column('out'), in: column('in') });
  // A day above twelve says in which order the dates are written; otherwise the country does
  const pairs = body.map((row) => /^(\d{1,2})[-/.](\d{1,2})[-/.]/.exec(row[columns.date] || '')).filter(Boolean);
  const order = pairs.some((pair) => Number(pair[1]) > 12) ? 'dmy' : pairs.some((pair) => Number(pair[2]) > 12) ? 'mdy' : country === 'us' ? 'mdy' : 'dmy';
  return { head, rows: body, columns, order };
}

/** The lines of a table, and how many rows could not be read. turned: the bank writes money that went out without a minus. */
export function linesOf({ rows, columns, order }, turned) {
  const lines = [];
  let unread = 0;
  for (const row of rows) {
    const date = dateIn(row[columns.date], order);
    const amount = columns.amount >= 0 ? (numberIn(row[columns.amount]) ?? 0) * (turned ? -1 : 1) : Math.abs(numberIn(row[columns.in]) ?? 0) - Math.abs(numberIn(row[columns.out]) ?? 0);
    if (!date || !amount) { if (date || amount) unread += 1; continue; }
    lines.push({ date, amount: Math.round(amount * 100) / 100, text: [...new Set(columns.text.map((at) => row[at]).filter(Boolean))].join(' ').replace(/\s+/g, ' ') });
  }
  return { lines, unread };
}
