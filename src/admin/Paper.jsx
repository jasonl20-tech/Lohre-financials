// Paper on the screen.
import { LOGO } from './pdf.js';

/** One page as a drawing, the same as in the PDF. */
export const Sheet = ({ page }) => (
  <svg className="sheet-page" viewBox={`0 0 ${page.width} ${page.height}`} fontFamily="Helvetica, Arial, sans-serif" aria-hidden="true">
    {page.items.map((item, index) => {
      if (item.logo) return <image key={index} href={LOGO.src} x={item.logo[0]} y={item.logo[1]} width={item.logo[2]} height={item.logo[3]} />;
      if (item.line) return <line key={index} x1={item.line[0]} y1={item.line[1]} x2={item.line[2]} y2={item.line[3]} stroke={item.color} strokeWidth={item.weight} />;
      return <text key={index} x={item.x} y={item.y} fontSize={item.size} fontWeight={item.bold ? 700 : 400} fill={item.color} textAnchor={item.end ? 'end' : 'start'}>{item.text}</text>;
    })}
  </svg>
);
