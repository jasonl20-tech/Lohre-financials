// All accounts that can be posted to, in a window over the page and side by side by their kind. A click takes one.
import { useEffect, useRef, useState } from 'react';
import { plural } from '../../shared/format.js';
import { Icon } from '../../shared/ui.jsx';
import { TYPES } from './parts.jsx';

const HEADINGS = { customer: 'Customers', supplier: 'Suppliers', transit: 'Between own accounts', tax: 'Sales tax and VAT', 'Fixed Asset': 'Fixed assets', 'Other Current Asset': 'Current assets', 'Other Asset': 'Other assets' };
const ORDER = ['customer', 'supplier', 'transit', 'Expense', 'Cost of Goods Sold', 'Other Expense', 'Income', 'Other Income', 'Fixed Asset', 'Other Current Asset', 'Other Asset', 'Other Current Liability', 'Long Term Liability', 'Equity', 'tax'];

/** options: those of optionsOf(); take(value) with the chosen one; onNew(name): what was searched for shall become an account. */
export default function AccountWindow({ options, value, incoming, take, onNew, close }) {
  const dialog = useRef(null);
  const [text, setText] = useState('');
  useEffect(() => { dialog.current.showModal(); dialog.current.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }); }, []);
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = options.filter((option) => words.every((word) => `${option.number || ''} ${option.label} ${option.words || ''}`.toLowerCase().includes(word)));
  const order = incoming ? [...ORDER.slice(0, 3), 'Income', 'Other Income', ...ORDER.slice(3).filter((type) => !type.includes('Income'))] : ORDER;
  const kinds = order.map((type) => [type, found.filter((option) => option.type === type)]).filter(([, list]) => list.length);
  const done = (work) => { dialog.current.close(); work(); };
  return (
    <dialog className="files accounts-window" ref={dialog} aria-label="Accounts" onClose={close} onClick={(event) => { if (event.target === dialog.current) dialog.current.close(); }}>
      <header>
        <h2>Accounts</h2>
        <input className="input" type="search" aria-label="Search the accounts" placeholder="Number or name" autoFocus value={text} onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); const [first] = kinds.flatMap(([, list]) => list).filter((option) => !option.locked); if (text && first) done(() => take(first.value)); } }} />
        <span>{plural(found.length, 'account')}</span>
        {onNew && <button className="btn btn-line" type="button" onClick={() => done(() => onNew(text.trim()))}>New account</button>}
        <button type="button" aria-label="Close" onClick={() => dialog.current.close()}><Icon name="close" /></button>
      </header>
      <div className="accounts-kinds">
        {kinds.map(([type, list]) => (
          <section key={type}>
            <h3>{HEADINGS[type] || TYPES[type]}</h3>
            {type === 'tax' && <p>QuickBooks keeps these itself. A payment to the tax office is recorded there under Taxes.</p>}
            <ul>
              {list.map((option) => (
                <li key={option.value}><button type="button" disabled={option.locked} aria-current={option.value === value || undefined} onClick={() => done(() => take(option.value))}>{option.number && <span>{option.number}</span>}{option.label}{option.side && <em>{option.side}</em>}</button></li>
              ))}
            </ul>
          </section>
        ))}
        {!kinds.length && <p className="row-meta">No account fits.</p>}
      </div>
    </dialog>
  );
}
