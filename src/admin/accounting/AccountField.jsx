// The field for the contra account: type its number or a part of its name, take it with Enter or Tab. Enter once more posts.
import { useId, useRef, useState } from 'react';
import { accountName } from './parts.jsx';

const nameOf = (option) => (option ? `${option.number ? `${option.number} ` : ''}${option.label}` : '');

/** The accounts as options, in the order of their numbers. more: other options that stand before them, [{ value, label, side, group }]. */
export const optionsOf = (accounts, more = []) => [...more, ...accounts.map((account) => ({ value: account.id, number: account.number, label: accountName(account), group: 'Accounts' }))];

export default function AccountField({ options, value, onChange, onEnter, label, disabled, invalid }) {
  const id = useId();
  const list = useRef(null);
  const [text, setText] = useState(null); // what is being typed; null: the chosen account stands there
  const [at, setAt] = useState(0);
  const chosen = options.find((option) => option.value === value);
  const words = (text || '').toLowerCase().split(/\s+/).filter(Boolean);
  const found = text === null ? [] : options.filter((option) => words.every((word, index) => (index === 0 && option.number?.startsWith(word)) || `${option.number || ''} ${option.label} ${option.side || ''}`.toLowerCase().includes(word)));
  const rank = (option) => (words[0] && (option.number?.startsWith(words[0]) || option.label.toLowerCase().startsWith(words[0])) ? 0 : 1);
  const shown = (words.length ? found.sort((a, b) => rank(a) - rank(b)) : found).slice(0, 60);
  const take = (option) => { onChange(option.value); setText(null); };
  const go = (to) => { setAt(to); list.current?.children[to]?.scrollIntoView({ block: 'nearest' }); };
  function press(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (text === null) { setText(''); setAt(0); } else go(Math.max(0, Math.min(shown.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1))));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (text !== null && shown[at] && (text || !chosen)) take(shown[at]);
      else if (chosen) { setText(null); onEnter(); }
    } else if (event.key === 'Tab') { if (text && shown[at]) take(shown[at]); } else if (event.key === 'Escape' && text !== null) { event.stopPropagation(); setText(null); }
  }
  return (
    <div className="account-field">
      <input className="input" role="combobox" aria-label={label} aria-expanded={text !== null} aria-controls={id} aria-activedescendant={text !== null && shown[at] ? `${id}-${at}` : undefined} aria-invalid={invalid || undefined}
        autoComplete="off" spellCheck={false} placeholder="Number or name" disabled={disabled} value={text ?? nameOf(chosen)}
        onChange={(event) => { setText(event.target.value); setAt(0); }} onClick={() => { if (text === null) { setText(''); setAt(0); } }} onFocus={(event) => event.target.select()} onBlur={() => setText(null)} onKeyDown={press} />
      {text !== null && (
        <ul className="account-list" id={id} role="listbox" aria-label={label} ref={list}>
          {shown.map((option, index) => (
            <li key={option.value} id={`${id}-${index}`} role="option" aria-selected={index === at} onMouseDown={(event) => { event.preventDefault(); take(option); }} onMouseMove={() => index !== at && setAt(index)}>
              {option.group === 'Accounts' && <span>{option.number}</span>}<strong>{option.label}</strong>{option.side && <em>{option.side}</em>}
            </li>
          ))}
          {!shown.length && <li className="account-none">No account fits</li>}
        </ul>
      )}
    </div>
  );
}
