// Example documents on the service pages. All figures are made up and scaled to the local currency.

export function figures(region) {
  const { factor, locale, terms: t, currencyName } = region;
  const n = (v) => (v < 0 ? `(${Math.abs(v).toLocaleString(locale)})` : v.toLocaleString(locale));
  const scale = (v) => Math.round((v * factor) / 10) * 10;
  const row = (cells, cls = '') => `            <tr${cls && ` class="${cls}"`}><th scope="row">${cells[0]}</th>${cells.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`;
  const sheet = (title, sub, head, rows) => `        <div class="sheet-stage">
          <div class="sheet">
            <div class="sheet-head">
              <p class="sheet-title">${title}</p>
              <p class="sheet-sub">${sub}</p>
            </div>
            <table>
              <thead><tr>${head.map((h, i) => (h ? `<th scope="col">${h}</th>` : i ? '<td></td>' : '<td></td>')).join('')}</tr></thead>
              <tbody>
${rows.join('\n')}
              </tbody>
            </table>
          </div>
          <p class="sheet-note">Example with made-up figures, in ${currencyName}.</p>
        </div>`;

  // Profit and loss, two years
  const year = (income, cost, overheads) => {
    const [i, c, o] = [income, cost, overheads].map(scale);
    return { i, c, gross: i - c, o, net: i - c - o };
  };
  const now = year(486200, 171400, 198300);
  const before = year(421700, 158900, 187600);
  const change = (a, b) => `${a >= b ? '+' : '−'}${Math.abs(((a - b) / b) * 100).toFixed(1)}%`;
  const pl = (label, k, cls, sign = 1) => row([label, n(sign * now[k]), n(sign * before[k]), change(now[k], before[k])], cls);

  // Bank reconciliation: statement − payments not yet cleared + deposits not yet cleared = books
  const [bank, out, inn] = [48210, 1940, 620].map(scale);

  return {
    annual: sheet('Profit and loss', 'Brightline Studio, full year 2025', ['', '2025', '2024', 'Change'], [
      pl(t.income, 'i'), pl(t.cost, 'c', '', -1), pl(t.gross, 'gross', 'is-total'), pl(t.overheads, 'o', '', -1), pl(t.net, 'net', 'is-total'),
    ]),
    reconciliation: sheet('Bank reconciliation', 'Brightline Studio, November 2026', ['', 'Amount'], [
      row(['Balance on the bank statement', n(bank)]),
      row(['Payments not yet cleared', n(-out)]),
      row(['Deposits not yet cleared', n(inn)]),
      row(['Balance in QuickBooks', n(bank - out + inn)], 'is-total'),
      row(['Difference', n(0)], 'is-total'),
    ]),
    mapping: sheet('Transfer to QuickBooks', 'Brightline Studio, opening month', ['Your old list', 'Account in QuickBooks', 'Amount'], [
      row(['Card payouts', 'Sales, with fees split out', n(scale(18460))]),
      row(['Online ads', 'Advertising', n(-scale(2150))]),
      row(['New laptop', 'Office equipment', n(-scale(1890))]),
      row(['Tax on sales', t.taxAccount, n(scale(1540))]),
      row(['Transfer to owner', t.owner, n(-scale(3000))]),
    ]),
  };
}
