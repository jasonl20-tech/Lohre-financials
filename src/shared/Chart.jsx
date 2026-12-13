// Revenue and expenses of the last months as bars. The month under the pointer, or chosen with the
// keyboard, shows its amounts above the chart.
import { useState } from 'react';
import { money, monthLabel } from './format.js';

/** The next round number above the highest value, so the scale reads easily. */
function niceMax(value) {
  const power = 10 ** Math.floor(Math.log10(value || 1));
  return [1, 2, 4, 5, 8, 10].find((step) => step * power >= value) * power;
}

const HEIGHT = 100;
const SLOT = 100;
const BAR = 26;

/** periods: newest first. country: a country of ours or a currency code. month: shown at first instead of the latest. */
export default function Chart({ periods, country, count = 6, month }) {
  const months = periods.filter((period) => period.revenue != null || period.expenses != null).slice(0, count).reverse();
  const [chosen, setChosen] = useState(null);
  if (!months.length) return <p className="empty">Revenue and expenses appear here once your first month has figures.</p>;
  const current = months.find((period) => period.month === (chosen || month)) || months.at(-1);
  const max = niceMax(Math.max(...months.flatMap((period) => [Number(period.revenue), Number(period.expenses)])));
  const height = (value) => (Math.max(Number(value) || 0, 0) / max) * HEIGHT;
  const choose = (period) => ({ onMouseEnter: () => setChosen(period.month), onFocus: () => setChosen(period.month), onClick: () => setChosen(period.month) });
  return (
    <>
      <div className="figures-line">
        <dl className="figures" aria-live="polite">
          <div><dt>Revenue, {monthLabel(current.month)}</dt><dd>{current.revenue == null ? 'Not yet' : money(current.revenue, country)}</dd></div>
          <div><dt>Expenses</dt><dd>{current.expenses == null ? 'Not yet' : money(current.expenses, country)}</dd></div>
        </dl>
        <p className="legend"><span className="key key-ink" />Revenue<span className="key key-rose" />Expenses</p>
      </div>
      <div className="chart">
        <div className="chart-y" aria-hidden="true"><span>{money(max, country, true)}</span><span>{money(max / 2, country, true)}</span><span>{money(0, country)}</span></div>
        <div className="chart-plot">
          <svg viewBox={`0 0 ${months.length * SLOT} ${HEIGHT}`} preserveAspectRatio="none" onMouseLeave={() => setChosen(null)}>
            {[0, 50, 100].map((y) => <line key={y} className="chart-grid" x1="0" x2={months.length * SLOT} y1={y} y2={y} />)}
            {months.map((period, index) => {
              const x = index * SLOT;
              return (
                <g key={period.month} className={`chart-month${period === current ? ' is-current' : ''}`} tabIndex={0} role="img" {...choose(period)}
                  aria-label={`${monthLabel(period.month)}: revenue ${money(period.revenue, country)}, expenses ${money(period.expenses, country)}`}>
                  <rect className="chart-hit" x={x} y="0" width={SLOT} height={HEIGHT} />
                  <rect className="bar-ink" x={x + SLOT / 2 - BAR - 2} y={HEIGHT - height(period.revenue)} width={BAR} height={height(period.revenue)} />
                  <rect className="bar-rose" x={x + SLOT / 2 + 2} y={HEIGHT - height(period.expenses)} width={BAR} height={height(period.expenses)} />
                </g>
              );
            })}
          </svg>
          <div className="chart-x" aria-hidden="true">{months.map((period) => <span key={period.month} className={period === current ? 'is-current' : ''}>{monthLabel(period.month, 'short')}</span>)}</div>
        </div>
      </div>
    </>
  );
}
