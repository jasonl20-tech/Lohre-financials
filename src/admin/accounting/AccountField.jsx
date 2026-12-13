// The field for the contra account: type its number or a part of its name, take it with Enter or Tab. Enter once more posts.
// The cards beside it open a window with all accounts.
import { useId, useRef, useState } from 'react';
import { Icon } from '../../shared/ui.jsx';
import AccountWindow from './AccountWindow.jsx';
import { accountName, kindOf } from './parts.jsx';

const NEW = 'new';
const nameOf = (option) => (option ? `${option.number ? `${option.number} ` : ''}${option.label}` : '');

/** The accounts as options, in the order of their numbers. more: customers, suppliers and what else stands before them, [{ value, type, label, side, words }], words being what they are found by as well; locked: accounts that are only shown. */
const optionOf = (account) => ({ value: account.id, number: account.number || '', label: accountName(account), type: account.type });
export const optionsOf = (accounts, more = [], locked = []) => [...more, ...accounts.map(optionOf), ...locked.map((account) => ({ ...optionOf(account), type: 'tax', locked: true }))];

/** onNew(name): what is typed shall become an account of its own. incoming: money came in. onMove(by) and onTurn(by): the arrow keys up and down, left and right, while nothing is being typed. */
export default function AccountField({ options, value, onChange, onNew, onEnter, onMove, onTurn, label, incoming, disabled, invalid }) {
  const id = useId();
  const list = useRef(null);
  const [text, setText] = useState(null); // what is being typed; null: the chosen account stands there
  const [at, setAt] = useState(0);
  const field = useRef(null);
  const [all, setAll] = useState(false); // whether the window with all accounts is open
  const chosen = options.find((option) => option.value === value);
  const words = (text || '').toLowerCase().split(/\s+/).filter(Boolean);
  const found = text === null ? [] : options.filter((option) => !option.locked && words.every((word, index) => (index === 0 && option.number?.startsWith(word)) || `${option.number || ''} ${option.label} ${option.words || ''}`.toLowerCase().includes(word)));
  const rank = (option) => (words[0] && (option.number?.startsWith(words[0]) || option.label.toLowerCase().startsWith(words[0])) ? 0 : 1);
  const shown = [...(words.length ? found.sort((a, b) => rank(a) - rank(b)) : found).slice(0, 60), ...(onNew && text !== null ? [{ value: NEW, label: words.length ? `New account “${text.trim()}”` : 'New account' }] : [])];
  const take = (option) => { if (option.value === NEW) onNew(text.trim()); else onChange(option.value); setText(null); };
  const go = (to) => { setAt(to); list.current?.children[to]?.scrollIntoView({ block: 'nearest' }); };
  function press(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (text === null && onMove) onMove(event.key === 'ArrowDown' ? 1 : -1); else if (text === null) { setText(''); setAt(0); } else go(Math.max(0, Math.min(shown.length - 1, at + (event.key === 'ArrowDown' ? 1 : -1))));
    } else if (text === null && onTurn && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault(); onTurn(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (text !== null && shown[at] && (text || !chosen)) take(shown[at]);
      else if (chosen) { setText(null); onEnter(); }
    } else if (event.key === 'Tab') { if (text && shown[at]) take(shown[at]); } else if (event.key === 'Escape' && text !== null) { event.stopPropagation(); setText(null); }
  }
  const marked = text === null ? chosen : shown[at]; // while typing, the one that Enter would take
  const kind = marked && marked.value !== NEW && (marked.side || kindOf(marked));
  return (
    <div className="account-field">
      <input className="input" role="combobox" ref={field} aria-label={label} aria-expanded={text !== null} aria-controls={id} aria-activedescendant={text !== null && shown[at] ? `${id}-${at}` : undefined} aria-invalid={invalid || undefined}
        autoComplete="off" spellCheck={false} placeholder="Number or name" disabled={disabled} value={text ?? nameOf(chosen)}
        onChange={(event) => { setText(event.target.value); setAt(0); }} onClick={() => { if (text === null) { setText(''); setAt(0); } }} onFocus={(event) => event.target.select()} onBlur={() => setText(null)} onKeyDown={press} />
      <button className="account-all" type="button" aria-label="All accounts" title="All accounts" disabled={disabled} onClick={() => setAll(true)}><Icon name="cards" /></button>
      {all && <AccountWindow options={options} value={value} incoming={incoming} onNew={onNew} take={(account) => { onChange(account); setTimeout(() => field.current?.focus()); }} close={() => setAll(false)} />}
      {kind && <small className="account-kind">{kind}</small>}
      {text !== null && (
        <ul className="account-list" id={id} role="listbox" aria-label={label} ref={list}>
          {shown.map((option, index) => (
            <li key={option.value} className={option.value === NEW ? 'is-new' : undefined} id={`${id}-${index}`} role="option" aria-selected={index === at} onMouseDown={(event) => { event.preventDefault(); take(option); }} onMouseMove={() => index !== at && setAt(index)}>
              {option.number !== undefined && <span>{option.number}</span>}<strong>{option.label}</strong>{option.value !== NEW && <em>{option.side || kindOf(option)}</em>}
            </li>
          ))}
          {!shown.length && <li className="account-none">No account fits</li>}
        </ul>
      )}
    </div>
  );
}
