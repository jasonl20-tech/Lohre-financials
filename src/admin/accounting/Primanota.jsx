// The primanota, as in DATEV: every posting record of the month in the order of its columns there (amount, debit or
// credit, tax key, contra account, invoice number, date, account, text). A transaction over several accounts has a row
// for each of them, and every account ends with its total. Lines of the bank that wait to be posted stand among them.
import { useEffect, useRef } from 'react';
import { dayText, figure, plural } from '../../shared/format.js';
import { Icon } from '../../shared/ui.jsx';
import { cents, choicesFor, keyOf, numbered, placeOf, shownText, taxNameIn } from './lines.js';
import { byNumber, isMoney, txnOf } from './parts.jsx';

const isParked = (record) => /(^|:)(unposted|uncategori[sz]ed (income|expenses?|assets?)|ask my accountant)$/i.test(record.contra || '');

/**
 * The rows: [{ key, item, amount, contra, tax, number, no }]. items: the lines of the bank, records: everything that is
 * posted in the month. What the posting line can change is taken from the bank, so it stands there at once.
 */
export function rowsOf(items, records, accounts) {
  const known = new Map(accounts.map((account) => [account.id, account]));
  const byTxn = Map.groupBy(records, txnOf);
  const bank = new Map(items.map((item) => [txnOf(item), item]));
  const paid = new Set(items.map((item) => item.paid && `${item.entity === 'Purchase' ? 'BillPayment' : 'Payment'}/${item.paid.payment}`)); // it stands there with the money on the bank
  const rows = items.flatMap((item) => {
    const own = byTxn.get(txnOf(item)) || [];
    const isPlain = item.open || item.paid || (item.category_id && known.get(item.category_id)?.type !== 'Accounts Receivable') || !own.length || own.some(isParked);
    if (isPlain) return [{ key: keyOf(item), item, amount: item.amount, contra: item.open ? '' : placeOf(item, accounts), tax: item.tax, text: shownText(item) }];
    // Money that goes to two bank accounts at once stands in their list twice, but is one transaction
    if (own[0].account_id !== item.account_id && items.some((other) => txnOf(other) === txnOf(item) && other.account_id === own[0].account_id)) return [];
    return own.map((record, index) => ({ key: `${keyOf(item)}/${index}`, item, amount: record.amount, contra: placeOf({ ...record, category_id: record.contra_id, category: record.contra }, accounts), tax: record.tax, text: shownText(record) }));
  });
  for (const [txn, own] of byTxn) {
    if (bank.has(txn) || paid.has(txn)) continue;
    const [{ contra, contra_id: at, ...first }] = own;
    const item = { ...first, amount: cents(own.reduce((sum, record) => sum + record.amount, 0)), open: false, postable: false, ...(own.length > 1 ? { tax: null, category_id: null, categories: [...new Set(own.map((record) => record.contra))] } : { category: contra, category_id: at }) };
    rows.push(...own.map((record, index) => ({ key: `${keyOf(item)}/${index}`, item, amount: record.amount, contra: placeOf({ ...record, category_id: record.contra_id, category: record.contra }, accounts), tax: record.tax, text: shownText(record) })));
  }
  // Bank, cards, customers, suppliers, and then everything else
  const rankOf = (account) => { const rank = ['Bank', 'Credit Card', 'Accounts Receivable', 'Accounts Payable'].indexOf(account?.type); return rank < 0 ? 4 : rank; };
  const places = new Map([...accounts].sort((a, b) => rankOf(a) - rankOf(b) || byNumber(a, b)).map((account, index) => [account.id, index]));
  rows.sort((a, b) => (places.get(a.item.account_id) ?? 1e6) - (places.get(b.item.account_id) ?? 1e6) || String(a.item.date).localeCompare(String(b.item.date)));
  let last = 0;
  return rows.map((row) => ({ ...row, no: row.item.open ? null : last += 1 }));
}

const Side = ({ amount }) => <td title={amount > 0 ? 'Debit' : 'Credit'}>{amount > 0 ? 'D' : 'C'}</td>;

/** The sum of what is posted among some rows, as "Gruppensumme" in DATEV. */
function Total({ rows, name, vat }) {
  const total = cents(rows.reduce((sum, row) => sum + (row.item.open ? 0 : row.amount), 0));
  return <tr className="note-total"><td colSpan={2} /><td className="num">{figure(Math.abs(total))}</td>{total ? <Side amount={total} /> : <td />}<td colSpan={vat ? 5 : 4} /><td>{name}</td></tr>;
}

function Note({ row, data, isChosen, choose, files = [], clip }) {
  const { item } = row;
  const line = useRef(null);
  useEffect(() => { if (isChosen) line.current.scrollIntoView({ block: 'nearest' }); }, [isChosen]);
  const own = data.accounts.find((account) => account.id === item.account_id);
  const proposal = item.open && !item.twin && item.postable ? choicesFor(item, data) : null;
  const account = own && !isMoney(own) ? placeOf({ ...item, category_id: own.id }, data.accounts) : own ? numbered(own) : item.account;
  return (
    <tr ref={line} className={isChosen ? 'is-chosen' : item.open ? undefined : 'is-posted'} onClick={choose}>
      <td className="sheet-clips">{item.entity && <button type="button" className={files.length ? 'has-files' : undefined} title={files.length ? files.map((file) => file.name).join(', ') : 'Attach a document'} onClick={(event) => { event.stopPropagation(); choose(); clip(); }}><Icon name="clip" /><span className="sr-only">{files.length ? plural(files.length, 'document') : 'Attach a document'}</span></button>}</td>
      <td className="num">{row.no}</td>
      <td className="num">{figure(Math.abs(row.amount))}</td>
      <Side amount={row.amount} />
      {data.vat && <td>{!item.open && taxNameIn(data, row.tax)}</td>}
      <td title={row.contra}>{!item.open ? row.contra : item.twin ? <span className="late">Double of {placeOf(item.twin, data.accounts)}, {dayText(item.twin.date)}</span> : !item.postable ? <span className="late">Partly posted</span>
        : proposal.parts[0].account && <span className="row-meta">{proposal.options.find((option) => option.value === proposal.parts[0].account)?.label}?</span>}</td>
      <td title={item.paid?.number || undefined}>{item.paid?.number || item.number}</td>
      <td>{dayText(item.date)}</td>
      <td title={account}>{account}</td>
      <td title={row.text}><button type="button" aria-pressed={isChosen} onClick={choose}>{row.text}</button></td>
    </tr>
  );
}

export default function Primanota({ rows, data, active, choose, clip, files }) {
  const groups = [...Map.groupBy(rows, (row) => row.item.account_id).values()];
  return (
    <table className="sheet sheet-post sheet-notes">
      <thead><tr>
        <th scope="col" className="note-clip"><span className="sr-only">Documents</span></th><th scope="col" className="num note-no">No.</th><th scope="col" className="num note-amount">Amount</th><th scope="col" className="note-side" title="Debit or credit of the account">D/C</th>
        {data.vat && <th scope="col" className="note-tax">VAT</th>}<th scope="col" className="note-contra">Contra account</th><th scope="col" className="note-number">Invoice no.</th><th scope="col" className="note-date">Date</th><th scope="col" className="note-account">Account</th><th scope="col">Text</th>
      </tr></thead>
      {groups.map((group) => (
        <tbody key={group[0].key}>
          {group.map((row) => <Note key={row.key} row={row} data={data} isChosen={keyOf(row.item) === active} choose={() => choose(row.item)} clip={() => clip(row.item)} files={files[txnOf(row.item)]} />)}
          <Total rows={group} name="Group total" vat={data.vat} />
        </tbody>
      ))}
    </table>
  );
}
