// The client portal: portal.lohregroup.com
import Settings from '../shared/Settings.jsx';
import { start } from '../shared/start.jsx';
import Documents from './Documents.jsx';
import Messages from './Messages.jsx';
import Overview from './Overview.jsx';

start({
  area: 'portal',
  who: (user) => ({ name: user.name, detail: user.company.name }),
  nav: [
    { to: '/', label: 'Overview', icon: 'home' },
    { to: '/documents', label: 'Documents', icon: 'file' },
    { to: '/messages', label: 'Messages', icon: 'message', count: 'messages' },
    { to: '/account', label: 'Settings', icon: 'sliders' },
  ],
  pages: { '/': Overview, '/documents': Documents, '/messages': Messages, '/account': Settings },
});
