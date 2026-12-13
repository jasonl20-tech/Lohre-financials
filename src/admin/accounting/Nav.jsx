// The accounting in the sidebar: its two pages, for the client whose page is open. Outside a client there is none.
import { Link, useLocation } from 'react-router';
import { useApi } from '../../shared/api.js';
import { Icon } from '../../shared/ui.jsx';
import { accountingAt } from '../work.jsx';

const PAGES = [['', 'Transactions', 'list', 'unsorted', 'to post'], ['documents', 'Documents', 'clip', 'documents', 'to assign']];

export default function AccountingNav() {
  const { pathname, search } = useLocation();
  const [, id, books, page] = pathname.match(/^\/clients\/([0-9a-f-]{36})(\/accounting)?(?:\/(\w*))?/) || [];
  const { data, error } = useApi(`/clients/${id}/accounting`, { every: 60, enabled: Boolean(id) });
  const client = id && !error && data?.client;
  if (!client) return null;
  const month = books ? new URLSearchParams(search).get('month') || '' : '';
  return (
    <div className="side-group">
      <p className="side-group-head"><span>Accounting</span><strong title={client.name}>{client.name}</strong></p>
      {PAGES.map(([key, label, icon, count, unit]) => (
        <Link key={key} className="side-link" to={accountingAt(id, key, month)} title={`${label}, ${client.name}`} aria-current={books && (page === 'documents') === (key === 'documents') ? 'page' : undefined}>
          <Icon name={icon} /><span>{label}</span>{client[count] > 0 && <span className="side-count">{client[count]}<span className="sr-only"> {unit}</span></span>}
        </Link>
      ))}
    </div>
  );
}
