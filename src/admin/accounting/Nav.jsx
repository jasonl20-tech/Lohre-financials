// The accounting in the sidebar: its pages for the client that is open, or was open last.
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { useApi } from '../../shared/api.js';
import { Icon } from '../../shared/ui.jsx';
import { accountingAt } from '../work.jsx';

const KEPT = 'lohre-client'; // where the browser keeps which client that was
const PAGES = [['', 'Transactions', 'unsorted', 'to post'], ['documents', 'Documents', 'documents', 'to assign']];

export default function AccountingNav() {
  const { pathname, search } = useLocation();
  const [, open, page] = pathname.match(/^\/clients\/([0-9a-f-]{36})(?:\/accounting(?:\/(\w*))?)?/) || [];
  const id = open || localStorage.getItem(KEPT);
  const isHere = pathname.startsWith(`/clients/${id}/accounting`);
  const { data, error } = useApi(`/clients/${id}/accounting`, { every: 60, enabled: Boolean(id) });
  useEffect(() => { if (error?.status === 404) localStorage.removeItem(KEPT); else if (open) localStorage.setItem(KEPT, open); }, [open, error]);
  const client = !error && data?.client;
  const month = isHere ? new URLSearchParams(search).get('month') || '' : '';
  return (
    <div className="side-group">
      <Link className="side-link" to={id ? accountingAt(id, '', month) : '/clients'}><Icon name="list" /><span>Accounting</span></Link>
      {client ? (
        <>
          <Link className="side-sub side-client" to={`/clients/${id}`} title={`${client.name}, client page`}>{client.name}</Link>
          {PAGES.map(([key, label, count, unit]) => (
            <Link key={key} className="side-sub" to={accountingAt(id, key, month)} aria-current={isHere && (page === 'documents') === (key === 'documents') ? 'page' : undefined}>
              {label}{client[count] > 0 && <span className="side-count">{client[count]}<span className="sr-only"> {unit}</span></span>}
            </Link>
          ))}
        </>
      ) : !id && <Link className="side-sub" to="/clients">Choose a client</Link>}
    </div>
  );
}
