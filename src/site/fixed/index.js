// Pages that exist once for all countries.
import * as LegalNotice from './LegalNotice.jsx';
import * as MessageSent from './MessageSent.jsx';
import * as NotFound from './NotFound.jsx';
import * as Privacy from './Privacy.jsx';

export default [LegalNotice, Privacy, MessageSent, NotFound].map(({ meta, default: Component }) => ({ ...meta, Component }));
