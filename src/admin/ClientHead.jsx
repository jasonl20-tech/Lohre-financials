// The bar at the top of a client's pages and of its accounting: who it is, the ways into its books, and the sections.
import { Link } from 'react-router';
import { brief } from '../shared/format.js';
import { Avatar, Icon, Tabs } from '../shared/ui.jsx';
import { inQuickBooks } from './work.jsx';

/** A square button with an icon; what it does shows below it on pointing at it. */
export function IconButton({ icon, label, to, href, ...button }) {
  const inner = <>{typeof icon === 'string' ? <Icon name={icon} /> : icon}<span className="tip">{label}</span></>;
  if (to) return <Link className="icon-btn" to={to}>{inner}</Link>;
  if (href) return <a className="icon-btn" href={href} target="_blank" rel="noreferrer">{inner}</a>;
  return <button className="icon-btn" type="button" {...button}>{inner}</button>;
}

/** area: what the pages below are about, beside the name. books: from useBooks. before: what stands left of the icons; children: more icons. */
export default function ClientHead({ client, area, back, books, before, tabs, children }) {
  const connection = books.data?.connection;
  const company = inQuickBooks(connection, 'homepage');
  return (
    <header className="client-head">
      <div className="client-top">
        <Link className="client-back" to={back.to} aria-label={back.label} title={back.label}><Icon name="back" /></Link>
        {client.picture ? <img className="avatar avatar-picture" src={`/api/clients/${client.id}/picture?v=${client.picture}`} alt="" /> : <Avatar name={client.name} />}
        <h1>{client.name}{area && <span>{area}</span>}</h1>
        {before}
        <div className="client-actions">
          {connection && <IconButton icon="sync" disabled={books.reading || connection.status !== 'connected'} onClick={books.readAll}
            label={books.reading || !connection.synced_at ? 'Reading from QuickBooks…' : `Sync now, last ${brief(connection.synced_at)}`} />}
          {company && <IconButton icon={<span className="qb" aria-hidden="true">qb</span>} href={company} label="Open in QuickBooks" />}
          {children}
        </div>
      </div>
      <Tabs items={tabs} />
    </header>
  );
}
