// Every page that is made of building blocks. The order here is the order in lists and in the footer.

import services from './services.js';
import industries from './industries.js';
import company from './company.js';
import guides from './guides.js';
import local from './local.js';
import glossary from './glossary.js';

export default [...services, ...industries, ...company, ...local, ...guides, ...glossary];
