// The accounts of a client: bank, cards, customers and suppliers as tiles, the others in one box for each kind. Each
// account opens its sheet.
import { useState } from 'react';
import { Link } from 'react-router';
import { dateText, exact, figure, monthLabel, plural } from '../../shared/format.js';
import { Empty, Icon } from '../../shared/ui.jsx';
import { lastDay } from '../work.jsx';
import Sheet from './Sheet.jsx';
import { GROUPS, Reading, Screen, accountName, byNumber, isCategory, isMoney, useAccounts, useClient } from './parts.jsx';

export default function Accounts({ item }) {
  return item ? <Sheet key={item} accountId={item} /> : <All />;
}

function All() {
  const { month, today, connection, currency, at } = useClient();
  const query = useAccounts(month);
  const [text, setText] = useState('');
  const [all, setAll] = useState(false);
  const running = lastDay(month) >= today;
  const title = `Accounts, ${monthLabel(month)}`;
  if (!query.data) return <Screen title={title} picker><Reading query={query} /></Screen>;

  const { months, values, statements } = query.data;
  const place = months.indexOf(month);
  const valueOf = (account, back = 0) => (place - back < 0 ? null : values[account.id]?.[place - back] || 0);
  const isUsed = (account) => Boolean(valueOf(account) || valueOf(account, 1));
  const wanted = text.trim().toLowerCase();
  const fits = (account) => !wanted || `${account.number || ''} ${account.name}`.toLowerCase().includes(wanted);
  const inGroup = (name) => query.data.accounts.filter((account) => GROUPS[name].includes(account.type) && fits(account) && (isUsed(account) || (!account.inactive && (all || wanted || !isCategory(account))))).sort(byNumber);
  const hidden = query.data.accounts.filter((account) => !account.inactive && !isUsed(account) && isCategory(account)).length;
  const before = months[place - 1];

  /** What stands below the balance of an account: whether it agrees with the bank, or how much is late. */
  function noteOf(account) {
    if (!isMoney(account)) {
      const late = connection.work?.[account.type === 'Accounts Receivable' ? 'invoices' : 'bills']?.overdue;
      return late > 0 ? <span className="late">{late} past due today</span> : <span className="tile-note">{before && `${monthLabel(before, 'name')} ${exact(valueOf(account, 1), currency)}`}</span>;
    }
    const statement = statements.find((entry) => entry.account_id === account.id && entry.month === month);
    if (!statement) return <span className="tile-note">{running ? 'As of today' : 'No statement yet'}</span>;
    return Number(statement.balance) === valueOf(account) ? <span className="tile-note tile-done"><Icon name="check" />Agrees with the bank</span> : <span className="late">The bank says {exact(statement.balance, account.currency || currency)}</span>;
  }
  const tiles = [...inGroup('Bank and cards'), ...inGroup('Customers and suppliers')];
  const box = (name) => <Box key={name} name={name} accounts={inGroup(name)} valueOf={valueOf} months={[month, before]} />;
  return (
    <Screen title={title} picker sub={running ? 'As QuickBooks has them today.' : `As QuickBooks has them on ${dateText(lastDay(month))}.`}>
      <div className="find">
        <input className="input" type="search" placeholder="Find an account by name or number" aria-label="Find an account" value={text} onChange={(event) => setText(event.target.value)} />
        {hidden > 0 && !wanted && <button className="btn-text btn-text-quiet" type="button" onClick={() => setAll(!all)}>{all ? 'Hide accounts without figures' : `Show ${plural(hidden, 'account')} without figures`}</button>}
      </div>
      {tiles.length > 0 && (
        <div className="tiles tiles-money">
          {tiles.map((account) => (
            <Link className="tile" key={account.id} to={at(`accounts/${account.id}`)}>
              <span className="tile-name">{accountName(account)}</span><strong className="tile-number">{exact(valueOf(account), currency)}</strong>{noteOf(account)}
            </Link>
          ))}
        </div>
      )}
      <div className="grid grid-2">
        <div className="stack">{box('Costs')}</div>
        <div className="stack">{['Income', 'Assets', 'Debts and equity'].map(box)}</div>
      </div>
      {wanted && !Object.keys(GROUPS).some((name) => inGroup(name).length) && <Empty>No account is called that.</Empty>}
    </Screen>
  );
}

/** All accounts of one kind with the month and the one before it. */
function Box({ name, accounts, valueOf, months: [month, before] }) {
  const { at } = useClient();
  if (!accounts.length) return null;
  const sum = (back) => accounts.reduce((total, account) => total + (valueOf(account, back) || 0), 0);
  return (
    <section className="card box">
      <table className="lines">
        <thead><tr><th scope="col"><h2>{name}</h2></th><th scope="col">{monthLabel(month, 'short')}</th><th scope="col">{before && monthLabel(before, 'short')}</th></tr></thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.id}>
              <th scope="row"><Link to={at(`accounts/${account.id}`)}>{account.number && <span className="line-number">{account.number}</span>}{accountName(account)}</Link></th>
              <td>{figure(valueOf(account))}</td><td className="line-before">{before && figure(valueOf(account, 1))}</td>
            </tr>
          ))}
        </tbody>
        {['Income', 'Costs'].includes(name) && accounts.length > 1 && <tfoot><tr><th scope="row">Total</th><td>{figure(sum(0))}</td><td className="line-before">{before && figure(sum(1))}</td></tr></tfoot>}
      </table>
    </section>
  );
}
