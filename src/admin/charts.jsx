// A small chart over months: columns for what happened in a month, a line for how something stands at its end. The month
// under the pointer, or chosen with the arrow keys, shows its details. The same numbers stand in a table for readers
// who cannot see the chart.
import { useEffect, useRef, useState } from 'react';

const HEIGHT = 150;
const TOP = 10; // room above the highest tick
const THICK = 24; // the widest a column gets
const GAP = 2; // between the two parts of a column

/** The end of the scale: a round number that can be halved. whole: for things that are counted. */
function endOf(value, whole) {
  if (whole && value <= 4) return value <= 2 ? 2 : 4;
  const power = 10 ** Math.floor(Math.log10(value || 1));
  return [1, 2, 4, 6, 8, 10].find((step) => step * power >= value) * power;
}

/** A column with round corners at its top only. */
const column = (x, y, width, height) => {
  const round = Math.min(4, height, width / 2);
  return `M${x} ${y + height}V${y + round}q0 ${-round} ${round} ${-round}h${width - 2 * round}q${round} 0 ${round} ${round}V${y + height}z`;
};

function useWidth() {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
  return [box, width];
}

/**
 * points: [{ key, label, short, value, extra, details: [[name, text]] }], the latest last. extra: a second part on top of
 * the column. tick: writes a number at the scale, text: one in full. line: draws a line instead of columns.
 */
export default function Chart({ title, points, names = [], tick = String, text = tick, whole = false, line = false, left = 30 }) {
  const [box, width] = useWidth();
  const [chosen, setChosen] = useState(null);
  const total = (point) => point.value + (point.extra || 0);
  const end = endOf(Math.max(...points.map(total)), whole);
  const slot = Math.max(width - left, 0) / points.length;
  const x = (index) => left + slot * (index + 0.5);
  const y = (value) => TOP + HEIGHT - (value / end) * HEIGHT;
  const thick = Math.min(THICK, Math.max(slot * 0.62, 3));
  const every = Math.max(1, Math.ceil(34 / (slot || 34))); // how many months share one name below
  const point = points[chosen];
  const step = (event) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === 'Escape') setChosen(null);
    if (!by) return;
    event.preventDefault();
    setChosen((now) => Math.min(points.length - 1, Math.max(0, (now ?? points.length - (by > 0 ? 1 : 0)) + by)));
  };
  const path = points.map((entry, index) => `${index ? 'L' : 'M'}${x(index)} ${y(entry.value)}`).join('');
  return (
    <div className="trend" ref={box} tabIndex={0} role="group" aria-label={`${title}. Arrow keys show single months.`} onKeyDown={step} onBlur={() => setChosen(null)} onMouseLeave={() => setChosen(null)}>
      {width > 0 && (
        <svg width={width} height={TOP + HEIGHT + 24} aria-hidden="true">
          {[0, end / 2, end].map((value) => (
            <g key={value}><line className="trend-grid" x1={left} x2={width} y1={y(value)} y2={y(value)} /><text x={left - 8} y={y(value) + 4} textAnchor="end">{tick(value)}</text></g>
          ))}
          {point && <rect className="trend-here" x={left + slot * chosen} y={TOP} width={slot} height={HEIGHT} />}
          {line ? (
            <>
              <path className="trend-area" d={`${path}L${x(points.length - 1)} ${y(0)}L${x(0)} ${y(0)}z`} />
              <path className="trend-line" d={path} pathLength="1" />
              <circle className="trend-dot" cx={x(chosen ?? points.length - 1)} cy={y(points[chosen ?? points.length - 1].value)} r="5" />
            </>
          ) : points.map((entry, index) => {
            const base = entry.value > 0 ? Math.max((entry.value / end) * HEIGHT, 2) : 0;
            const more = entry.extra > 0 ? Math.max((entry.extra / end) * HEIGHT - (base && GAP), 2) : 0;
            return (
              <g key={entry.key} className="trend-column" style={{ '--at': `${index * (240 / points.length)}ms` }}>
                {base > 0 && (more ? <rect className="trend-bar" x={x(index) - thick / 2} y={TOP + HEIGHT - base} width={thick} height={base} /> : <path className="trend-bar" d={column(x(index) - thick / 2, TOP + HEIGHT - base, thick, base)} />)}
                {more > 0 && <path className="trend-extra" d={column(x(index) - thick / 2, TOP + HEIGHT - base - (base && GAP) - more, thick, more)} />}
              </g>
            );
          })}
          {points.map((entry, index) => (points.length - 1 - index) % every === 0 && <text key={entry.key} className={index === chosen ? 'is-here' : undefined} x={x(index)} y={TOP + HEIGHT + 19} textAnchor="middle">{entry.short}</text>)}
          {points.map((entry, index) => <rect key={entry.key} fill="transparent" x={left + slot * index} y="0" width={slot} height={TOP + HEIGHT + 24} onMouseEnter={() => setChosen(index)} />)}
        </svg>
      )}
      {point && (
        <div className="trend-tip" role="status" style={x(chosen) > width / 2 ? { right: width - x(chosen) + thick / 2 + 8 } : { left: x(chosen) + thick / 2 + 8 }}>
          <strong>{point.label}</strong>
          <dl>{[[names[0] || title, text(point.value)], ...(point.extra ? [[names[1], text(point.extra)]] : []), ...(point.details || [])].map(([name, value], index) => <div key={index}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th scope="col">Month</th><th scope="col">{names[0] || title}</th>{names[1] && <th scope="col">{names[1]}</th>}</tr></thead>
        <tbody>{points.map((entry) => <tr key={entry.key}><th scope="row">{entry.label}</th><td>{text(entry.value)}</td>{names[1] && <td>{text(entry.extra || 0)}</td>}</tr>)}</tbody>
      </table>
    </div>
  );
}
