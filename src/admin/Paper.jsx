// Paper on the screen.
import { useId } from 'react';
import { LOGO } from './pdf.js';

const pointsOf = (shape) => shape.map((point) => point.join(',')).join(' ');

/** One page as a drawing, the same as in the PDF. */
export function Sheet({ page }) {
  const id = useId();
  return (
    <svg className={`sheet-page${page.font ? ' sheet-letter' : ''}`} viewBox={`0 0 ${page.width} ${page.height}`} fontFamily="Helvetica, Arial, sans-serif" aria-hidden="true">
      {page.items.map((item, index) => {
        if (item.logo) return <image key={index} href={LOGO.src} x={item.logo[0]} y={item.logo[1]} width={item.logo[2]} height={item.logo[3]} />;
        if (item.line) return <line key={index} x1={item.line[0]} y1={item.line[1]} x2={item.line[2]} y2={item.line[3]} stroke={item.color} strokeWidth={item.weight} />;
        if (item.shape) return <polygon key={index} points={pointsOf(item.shape)} fill={item.color} />;
        if (item.path) {
          const path = <path d={item.path} transform={`translate(${item.x} ${item.y}) scale(${item.scale})`} fill={item.color} />;
          return item.clip ? <g key={index}><clipPath id={`${id}${index}`}><polygon points={pointsOf(item.clip)} /></clipPath><g clipPath={`url(#${id}${index})`}>{path}</g></g> : <g key={index}>{path}</g>;
        }
        return <text key={index} x={item.x} y={item.y} fontSize={item.size} fontWeight={item.bold ? (page.font ? 600 : 700) : 400} fill={item.color} textAnchor={item.end ? 'end' : 'start'}>{item.text}</text>;
      })}
    </svg>
  );
}
