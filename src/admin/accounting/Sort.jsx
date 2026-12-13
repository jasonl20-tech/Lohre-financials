// Transactions that have no category yet, each in a box of its own with a suggestion from similar ones.
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAction, useApi } from '../../shared/api.js';
import { brief, dateText, dayText, exact, joined, plural } from '../../shared/format.js';
import { ConfirmButton, Empty, Notice } from '../../shared/ui.jsx';
import { CategoryForm, Clips, KINDS, Reading, Screen, Txn, titleOf, txnOf, useClient, useMove } from './parts.jsx';

const PAGE = 30; // boxes shown at once

export default function Sort() {
  const { id, path, questions, currency } = useClient();
  const queries = useQueryClient();
  const move = useMove();
  const address = `${path}/unsorted`;
  const query = useApi(address);
  const [count, setCount] = useState(PAGE);
  // The box goes at once; the numbers around it follow
  async function assign(item, to) {
    await move(item, item.account_id, to);
    queries.setQueryData([address], (now) => now && { ...now, items: now.items.filter((entry) => txnOf(entry) !== txnOf(item) || entry.account_id !== item.account_id) });
    queries.invalidateQueries({ predicate: ({ queryKey: [key] }) => key !== address });
  }
  const all = useAction(async (items) => { for (const item of items) await assign(item, query.data.suggestions[item.id].account); }, { refresh: [] });
  if (!query.data) return <Screen title="To sort"><Reading query={query} /></Screen>;
  const { items, accounts, suggestions, from, files } = query.data;
  const suggested = items.filter((item) => item.changeable && suggestions[item.id]);
  return (
    <Screen title="To sort" sub={items.length ? `${plural(items.length, 'transaction')} without a category since ${dateText(from)}. What you save is changed in QuickBooks at once.` : undefined}
      actions={suggested.length > 1 && (
        <ConfirmButton className="btn btn-line" question={`Save the suggested category for ${suggested.length} transactions? They are changed in QuickBooks one after the other.`} confirm="Save all" onConfirm={() => all.run(suggested)}>
          {all.busy ? 'Saving…' : `Take all ${suggested.length} suggestions`}
        </ConfirmButton>
      )}>
      {all.error && <Notice>{all.error}</Notice>}
      {items.length ? (
        <ul className="todo">
          {items.slice(0, count).map((item) => {
            const question = questions.find((entry) => entry.txn === txnOf(item));
            return (
              <li className="tile" key={`${txnOf(item)}/${item.account_id}/${item.memo}/${item.amount}`}>
                <div className="todo-what">
                  <Txn item={item}><strong>{titleOf(item)}</strong><span>{joined(item.date && dayText(item.date), KINDS[item.entity] || item.type, item.name && item.memo)}</span></Txn>
                  {question && <span className={question.answered ? 'late' : 'row-meta'}>{question.answered ? <>The client has <Link to={`/clients/${id}/messages`}>answered</Link></> : `Client asked ${brief(question.asked_at)}`}</span>}
                </div>
                <Clips files={files[txnOf(item)]} />
                <strong className="amount">{exact(item.amount, currency)}</strong>
                {item.changeable ? <CategoryForm accounts={accounts} label={`Category of ${titleOf(item)}`} incoming={item.amount > 0} without={item.account_id} suggestion={suggestions[item.id]} save={(to) => assign(item, to)} />
                  : <span className="row-meta">This kind can only be changed in QuickBooks</span>}
              </li>
            );
          })}
        </ul>
      ) : <Empty>Everything has a category. New transactions appear here as soon as QuickBooks has them.</Empty>}
      {items.length > count && <p className="card-actions"><button className="btn btn-line" type="button" onClick={() => setCount(count + PAGE)}>Show more</button></p>}
    </Screen>
  );
}
