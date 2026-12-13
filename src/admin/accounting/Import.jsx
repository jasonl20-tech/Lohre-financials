// Takes over the statement of a bank as a CSV file: the columns as they were guessed, the first lines to look at, and go.
import { useState } from 'react';
import { post, useAction } from '../../shared/api.js';
import { dayText, exact, plural } from '../../shared/format.js';
import { Notice } from '../../shared/ui.jsx';
import { linesOf, readTable, textOf } from './csv.js';
import { accountName, useClient } from './parts.jsx';

export default function Import({ account, currency, onDone, close }) {
  const { path, client, tell } = useClient();
  const [table, setTable] = useState(null);
  const [turned, setTurned] = useState(false);
  const [problem, setProblem] = useState('');
  const open = async (file) => {
    setProblem('');
    const found = /\.(csv|txt|tsv)$/i.test(file.name) ? readTable(await textOf(file), client.country) : null;
    setTable(found && { ...found, name: file.name });
    if (!found) setProblem('Please choose the statement as a CSV file. Most banks offer it under “Download” or “Export”.');
  };
  const { lines, unread } = table ? linesOf(table, turned) : { lines: [] };
  const send = useAction(() => post(`${path}/bank/lines`, { account: account.id, lines }), {
    onDone: (done) => {
      const parts = [`${done.added} to post`, done.found && `${done.found} already in the books`, done.known && `${done.known} imported before`, done.closed && `${done.closed} in closed months`].filter(Boolean);
      tell(`${plural(lines.length, 'line')} read: ${parts.join(', ')}.`, done.added + done.found > 0 ? () => post(`${path}/bank/lines/remove`, { import: done.import }) : null);
      onDone(done);
    },
  });
  const column = (kind, label, none) => (
    <label className="field"><span className="field-label">{label}</span>
      <select className="input" value={table.columns[kind]} onChange={(event) => setTable({ ...table, columns: { ...table.columns, [kind]: Number(event.target.value) } })}>
        <option value={-1}>{none || 'Choose the column'}</option>{table.head.map((name, index) => <option key={index} value={index}>{name || `Column ${index + 1}`}</option>)}
      </select>
    </label>
  );
  const setText = (value) => setTable({ ...table, columns: { ...table.columns, text: value < 0 ? [] : [value] } });
  return (
    <section className="import">
      <h2 className="client-part">Bank statement for {accountName(account)}</h2>
      <p className="row-meta">A CSV file from the bank. What is in the books already is recognised and left out.</p>
      <label className="btn btn-line">{table ? 'Another file' : 'Choose the file'}<input className="sr-only" type="file" accept=".csv,.txt,.tsv,text/csv" onChange={(event) => { if (event.target.files[0]) open(event.target.files[0]); event.target.value = ''; }} /></label>
      {!table && <button className="btn-text btn-text-quiet" type="button" onClick={close}>Cancel</button>}
      {table && (
        <>
          <div className="import-columns">
            {column('date', 'Date')}
            <label className="field"><span className="field-label">Text</span>
              <select className="input" value={table.columns.text.length > 1 ? 'all' : table.columns.text[0] ?? -1} onChange={(event) => event.target.value !== 'all' && setText(Number(event.target.value))}>
                {table.columns.text.length > 1 && <option value="all">{table.columns.text.map((at) => table.head[at]).join(' and ')}</option>}
                <option value={-1}>Choose the column</option>{table.head.map((name, index) => <option key={index} value={index}>{name || `Column ${index + 1}`}</option>)}
              </select>
            </label>
            {column('amount', 'Amount', 'In two columns')}
            {table.columns.amount < 0 ? <>{column('out', 'Money out')}{column('in', 'Money in')}</> : (
              <label className="field"><span className="field-label">Money out is written</span><select className="input" value={turned ? 'plus' : 'minus'} onChange={(event) => setTurned(event.target.value === 'plus')}><option value="minus">with a minus</option><option value="plus">without a minus</option></select></label>
            )}
            <label className="field"><span className="field-label">Dates are written</span><select className="input" value={table.order} onChange={(event) => setTable({ ...table, order: event.target.value })}><option value="dmy">day, month, year</option><option value="mdy">month, day, year</option></select></label>
          </div>
          {lines.length > 0 && (
            <table className="sheet import-look">
              <thead><tr><th scope="col">Date</th><th scope="col">Text</th><th scope="col" className="num">Amount</th></tr></thead>
              <tbody>{lines.slice(0, 5).map((line, index) => <tr key={index}><td>{dayText(line.date)} {line.date.slice(0, 4)}</td><td>{line.text}</td><td className="num">{exact(line.amount, currency)}</td></tr>)}</tbody>
            </table>
          )}
          <p className="row-meta">{lines.length ? `${plural(lines.length, 'line')} in ${table.name}${unread ? `. ${plural(unread, 'row')} could not be read` : ''}` : `No line of ${table.name} could be read yet. Please check the columns.`}</p>
          {send.error && <Notice>{send.error}</Notice>}
          <div className="form-actions"><button className="btn btn-ink" type="button" disabled={!lines.length || send.busy} onClick={() => send.run()}>{send.busy ? 'Comparing with the books…' : `Import ${plural(lines.length, 'line')}`}</button><button className="btn btn-line" type="button" onClick={close}>Cancel</button></div>
        </>
      )}
      {problem && <Notice>{problem}</Notice>}
    </section>
  );
}
