// Every page that is made of building blocks. The order here is the order in lists and in the footer.

import services from './services.mjs';
import industries from './industries.mjs';
import company from './company.mjs';
import guides from './guides.mjs';
import glossary from './glossary.mjs';

export default [...services, ...industries, ...company, ...guides, ...glossary];
