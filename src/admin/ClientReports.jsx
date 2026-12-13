// The reports of a client as sheets of paper: each with a preview, to open large or to download as a PDF. The figures
// are those of QuickBooks, unchanged (pdf.js).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApi } from '../shared/api.js';
import { BASES, dateText, joined, plural } from '../shared/format.js';
import { Icon, Notice } from '../shared/ui.jsx';
import { MonthPicker } from './ClientBooks.jsx';
import { LOGO, layout, pdfOf, saveFile } from './pdf.js';

// [title, report of QuickBooks, more for its address]
const SHEETS = [
  ['Profit and loss', 'ProfitAndLoss', '&columns=total'],
  ['Profit and loss by month', 'ProfitAndLoss', '', 'year'],
  ['Balance sheet', 'BalanceSheet'],
  ['Cash flow', 'CashFlow'],
  ['Trial balance', 'TrialBalance'],
  ['Tax', 'Tax'],
  ['Customers owe', 'AgedReceivables'],
  ['Owed to suppliers', 'AgedPayables'],
  ['Sales by customer', 'CustomerSales'],
  ['Spending by supplier', 'VendorExpenses'],
];

/** One page as a drawing, the same as in the PDF. */
const Sheet = ({ page }) => (
  <svg className="sheet-page" viewBox={`0 0 ${page.width} ${page.height}`} fontFamily="Helvetica, Arial, sans-serif" aria-hidden="true">
    {page.items.map((item, index) => {
      if (item.logo) return <image key={index} href={LOGO.src} x={item.logo[0]} y={item.logo[1]} width={item.logo[2]} height={item.logo[3]} />;
      if (item.line) return <line key={index} x1={item.line[0]} y1={item.line[1]} x2={item.line[2]} y2={item.line[3]} stroke={item.color} strokeWidth={item.weight} />;
      return <text key={index} x={item.x} y={item.y} fontSize={item.size} fontWeight={item.bold ? 700 : 400} fill={item.color} textAnchor={item.end ? 'end' : 'start'}>{item.text}</text>;
    })}
  </svg>
);

/** The reports for a period, one query each, with their pages. */
function useSheets(client, month, range) {
  return SHEETS.map(([sheet, name, more = '', fixed]) => {
    const title = name !== 'Tax' ? sheet : client.country === 'us' ? 'Sales tax' : 'VAT';
    // The number of sheets never changes, so every one can have its own query
    const { data: report, error } = useApi(`/clients/${client.id}/accounting/report?name=${name}&month=${month}&range=${fixed || range}${more}`, { keep: 600 }); // eslint-disable-line react-hooks/rules-of-hooks
    const pages = useMemo(() => report && layout({ // eslint-disable-line react-hooks/rules-of-hooks
      report, title, company: client.legal_name || client.name, country: client.country, made: dateText(client.today),
      period: joined(report.from ? `${dateText(report.from)} to ${dateText(report.to)}` : `As of ${dateText(report.to)}`, report.currency, BASES[report.basis?.toLowerCase()] && `${BASES[report.basis.toLowerCase()]} basis`),
    }), [report, title, client.legal_name, client.name, client.country, client.today]);
    return { title, pages, error, until: report?.to, isEmpty: report && !report.rows.length };
  });
}

export default function Reports({ client }) {
  const [month, setMonth] = useState(`${client.today.slice(0, 7)}-01`);
  const [range, setRange] = useState('year');
  const [open, setOpen] = useState(null); // title of the report that is shown large
  const [problem, setProblem] = useState('');
  const sheets = useSheets(client, month, range);
  const full = sheets.filter((sheet) => sheet.pages && !sheet.isEmpty);
  const ready = sheets.every((sheet) => sheet.pages || sheet.error);
  const save = async (title, pages, until) => {
    setProblem('');
    try { saveFile(await pdfOf(pages, `${title}, ${client.name}`), `${client.name} - ${title} - ${until}.pdf`); } catch { setProblem('The PDF could not be made. Please try again.'); }
  };
  const large = sheets.find((sheet) => sheet.title === open);
  return (
    <>
      <div className="client-bar">
        <select className="input input-short" aria-label="Period" value={range} onChange={(event) => setRange(event.target.value)}><option value="year">Financial year up to</option><option value="month">Only the month</option></select>
        <MonthPicker today={client.today} month={month} choose={setMonth} />
        <button className="btn btn-ink client-bar-end" type="button" disabled={!ready || !full.length} onClick={() => save('All reports', full.flatMap((sheet) => sheet.pages), full[0].until)}><Icon name="download" />{ready ? 'All as one PDF' : 'Reading from QuickBooks…'}</button>
      </div>
      {problem && <Notice>{problem}</Notice>}
      <ul className="papers">
        {sheets.map(({ title, pages, error, until, isEmpty }) => (
          <li key={title}>
            <button className="paper" type="button" disabled={!pages} aria-label={`Open ${title}`} onClick={() => setOpen(title)}>
              {pages ? <Sheet page={pages[0]} /> : <span className="row-meta">{error ? error.message : 'Reading…'}</span>}
            </button>
            <div className="paper-foot">
              <span><strong>{title}</strong><span className="row-meta">{isEmpty ? 'No figures' : pages ? plural(pages.length, 'page') : ''}</span></span>
              <button className="icon-plain" type="button" disabled={!pages || isEmpty} aria-label={`Download ${title} as PDF`} title="Download PDF" onClick={() => save(title, pages, until)}><Icon name="download" /></button>
            </div>
          </li>
        ))}
      </ul>
      {large?.pages && <Large {...large} save={() => save(large.title, large.pages, large.until)} close={() => setOpen(null)} />}
    </>
  );
}

/** All pages of one report, large. */
function Large({ title, pages, isEmpty, save, close }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return (
    <dialog className="viewer" ref={dialog} aria-label={title} onClose={close} onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <header>
        <h2>{title}</h2>
        <button className="btn btn-ink" type="button" disabled={isEmpty} onClick={save}><Icon name="download" />Download PDF</button>
        <button className="icon-plain" type="button" aria-label="Close" onClick={() => dialog.current.close()}><Icon name="close" /></button>
      </header>
      <div className="viewer-pages">{pages.map((page, index) => <Sheet key={index} page={page} />)}</div>
    </dialog>
  );
}
