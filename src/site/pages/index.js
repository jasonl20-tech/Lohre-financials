// Pages with their own layout. Every file exports its title, description and place in the website
// (meta) and the page itself. The order here is the order in lists and in the footer.
import * as About from './About.jsx';
import * as AnnualEvaluations from './AnnualEvaluations.jsx';
import * as Bookkeeping from './Bookkeeping.jsx';
import * as ClientPortal from './ClientPortal.jsx';
import * as Contact from './Contact.jsx';
import * as Home from './Home.jsx';
import * as Industries from './Industries.jsx';
import * as Pricing from './Pricing.jsx';
import * as Services from './Services.jsx';
import * as SetupAndCleanup from './SetupAndCleanup.jsx';

export default [About, ClientPortal, Contact, Home, Industries, Pricing, AnnualEvaluations, Bookkeeping, SetupAndCleanup, Services]
  .map(({ meta, default: Component }) => ({ ...meta, Component }));
