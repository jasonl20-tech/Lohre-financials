// The field for the VAT: type the percentage or a part of the name, take it with Enter or Tab. The codes and their rates
// are those of the client in QuickBooks. Nothing is proposed, because only the invoice says whether VAT was paid.
import { useId, useRef, useState } from 'react';
import { percentOf, taxHint, taxName, vatText } from './lines.js';

/** side: 'purchases' or 'sales'; amount: what was paid, the VAT being in it. onMove and onTurn as in AccountField. */
export default function TaxField({ codes, side, value, amount, onChange, onEnter, onMove, onTurn, disabled }) {
  const id = useId();
  const list = useRef(null);
  const [text, setText] = useState(null); // what is being typed; null: the chosen code stands there
  const [at, setAt] = useState(0);
  const chosen = codes.find((code) => code.id === value);
  const typed = (text || '').trim().toLowerCase();
  const found = codes.filter((code) => `${percentOf(code, side)}%`.startsWith(typed) || `${code.name} ${taxHint(code, side)}`.toLowerCase().includes(typed));
  const shown = [...found].sort((a, b) => percentOf(b, side) - percentOf(a, side) || Boolean(a.reverse) - Boolean(b.reverse));
  const open = () => { setText(''); setAt(0); };
  const take = (code) => { onChange(code.id); setText(null); };
  const go = (to) => { setAt(to); list.current?.children[to]?.scrollIntoView({ block: 'nearest' }); };
  function press(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const by = event.key === 'ArrowDown' ? 1 : -1;
      if (text === null) onMove(by); else go(Math.max(0, Math.min(shown.length - 1, at + by)));
    } else if (text === null && onTurn && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault(); onTurn(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (text !== null && shown[at] && (text || !chosen)) take(shown[at]);
      else if (chosen) { setText(null); onEnter(); } else open();
    } else if (event.key === 'Tab') { if (text && shown[at]) take(shown[at]); } else if (event.key === 'Escape' && text !== null) { event.stopPropagation(); setText(null); }
  }
  return (
    <div className="account-field">
      <input className="input post-tax" role="combobox" aria-label="VAT" aria-expanded={text !== null} aria-controls={id} aria-activedescendant={text !== null && shown[at] ? `${id}-${at}` : undefined}
        autoComplete="off" spellCheck={false} placeholder="Choose" disabled={disabled} value={text ?? (chosen ? taxName(chosen) : '')}
        onChange={(event) => { setText(event.target.value); setAt(0); }} onClick={() => { if (text === null) open(); }} onFocus={(event) => event.target.select()} onBlur={() => setText(null)} onKeyDown={press} />
      {chosen && text === null && <small className="account-kind">{vatText(chosen, amount, side)}</small>}
      {text !== null && (
        <ul className="account-list tax-list" id={id} role="listbox" aria-label="VAT" ref={list}>
          {shown.map((code, index) => (
            <li key={code.id} id={`${id}-${index}`} role="option" aria-selected={index === at} onMouseDown={(event) => { event.preventDefault(); take(code); }} onMouseMove={() => index !== at && setAt(index)}>
              <span>{percentOf(code, side)}%</span><strong>{taxName(code)}</strong><em>{taxHint(code, side)}</em>
            </li>
          ))}
          {!shown.length && <li className="account-none">No VAT code fits</li>}
          {!typed && side === 'purchases' && !codes.some((code) => code.reverse) && <li className="account-none">Reverse charge is switched on in QuickBooks, under Taxes.</li>}
        </ul>
      )}
    </div>
  );
}
