// Bills, receipts, invoices and bank statements the client sends us. They are kept in its QuickBooks company.
import { useApi } from '../shared/api.js';
import { brief, joined } from '../shared/format.js';
import { Card, Empty, Loaded, Notice, Page, State } from '../shared/ui.jsx';
import Upload, { DOCUMENTS } from '../shared/Upload.jsx';

export default function Documents() {
  const query = useApi('/documents', { every: 60 });
  return (
    <Loaded query={query} title="Documents">
      {({ open, documents }) => (
        <Page title="Documents" sub="Send us your bills, receipts and bank statements. We record them in your books.">
          <div className="grid grid-documents">
            <Card title="Send documents">
              {open ? <Upload path="/documents" onSent={() => query.refetch()} /> : <Notice inline>You can send documents here as soon as your books are connected. Until then, please write to us under Messages.</Notice>}
            </Card>
            <Card title="Sent so far">
              {documents.length ? (
                <ul className="rows">
                  {documents.map((file) => (
                    <li className="row" key={file.id}>
                      <span className="row-main"><strong>{file.name}</strong><span className="row-meta">{joined(DOCUMENTS[file.kind], file.sent_by, brief(file.sent_at))}</span>{file.note && <span className="row-text">{file.note}</span>}</span>
                      <span className="row-side"><State of={file.done ? 'done' : 'open'} label={file.done ? 'Done' : 'Received'} /></span>
                    </li>
                  ))}
                </ul>
              ) : <Empty>What you send appears here, and whether we have recorded it.</Empty>}
            </Card>
          </div>
        </Page>
      )}
    </Loaded>
  );
}
