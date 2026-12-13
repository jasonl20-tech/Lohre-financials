// The admin area: admin.lohregroup.com
import Settings from '../shared/Settings.jsx';
import { start } from '../shared/start.jsx';
import Client from './Client.jsx';
import ClientNew from './ClientNew.jsx';
import { Clients } from './Clients.jsx';
import { Inquiries, Inquiry } from './Inquiries.jsx';
import Messages from './Messages.jsx';
import Overview from './Overview.jsx';
import { QuickBooks } from './QuickBooks.jsx';
import Team from './Team.jsx';
import './admin.css';
import Accounting from './accounting/Accounting.jsx';
import AccountingNav from './accounting/Nav.jsx';

start({
  area: 'admin',
  who: (user) => ({ name: user.name, detail: user.isOwner ? 'Owner' : 'Lohre & Co. team' }),
  nav: [
    { to: '/', label: 'Overview', icon: 'home' },
    { to: '/clients', label: 'Clients', icon: 'building', except: /\/accounting/ },
    { label: 'Accounting', View: AccountingNav },
    { to: '/inquiries', label: 'Inquiries', icon: 'inbox', count: 'inquiries' },
    { to: '/quickbooks', label: 'QuickBooks', icon: 'book' },
    { to: '/messages', label: 'Messages', icon: 'message', count: 'messages' },
    { to: '/team', label: 'Team', icon: 'users' },
    { to: '/account', label: 'Settings', icon: 'sliders' },
  ],
  pages: {
    '/': Overview,
    '/inquiries': Inquiries,
    '/inquiries/:id': Inquiry,
    '/clients': Clients,
    '/clients/new': ClientNew,
    '/clients/:id': Client,
    '/clients/:id/:section': Client,
    '/clients/:id/accounting/:page?/:item?': Accounting,
    '/quickbooks': QuickBooks,
    '/messages': Messages,
    '/team': Team,
    '/account': Settings,
  },
});
