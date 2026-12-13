// Starts the app of one area: who sees the sign-in, who sees the pages, and the frame around them.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, use, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { Invite, Login, Unavailable } from './access.jsx';
import { boot, post, useApi } from './api.js';
import './app.css';
import { initials } from './format.js';
import { Icon, Page } from './ui.jsx';

const Session = createContext(null);
/** The signed-in person: { user, setUser, person }, person being the name and detail shown below the navigation. */
export const useSession = () => use(Session);
/** The numbers of the navigation, refreshed on their own. */
export const useCounts = () => useApi('/counts', { every: 30 }).data || {};

const signOut = () => post('/logout').finally(() => window.location.replace('/login/'));

/** Sidebar and page. head stands above the navigation. The count of an entry is a number, or the name of one that the server keeps. */
export function Frame({ nav, head, className = '', children }) {
  const { person } = useSession();
  const counts = useCounts();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const numberOf = ({ count }) => (typeof count === 'number' ? count : counts[count]);
  return (
    <div className="shell">
      <aside className="side">
        <Link className="side-logo" to="/"><img src="/assets/logo-white.svg" alt="Lohre & Co. Financial Group" width="170" height="40" /></Link>
        {head}
        <nav className="side-nav" aria-label="Main">
          {nav.map((item) => (
            <NavLink key={item.label} className="side-link" to={item.to} end={item.to === '/' || item.end}>
              <Icon name={item.icon} /><span>{item.label}</span>
              {numberOf(item) > 0 && <span className="side-count">{numberOf(item)}<span className="sr-only"> {item.unit || 'new'}</span></span>}
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who">
            <span className="avatar avatar-rose" aria-hidden="true">{initials(person.name)}</span>
            <span className="who-text"><strong>{person.name}</strong><span>{person.detail}</span></span>
          </div>
          <button className="side-out" type="button" onClick={signOut}><Icon name="logout" /><span>Sign out</span></button>
        </div>
      </aside>
      <main className={`main ${className}`}>{children}</main>
    </div>
  );
}

const NotFound = () => (
  <Page title="Page not found" sub="This address does not exist here, or it no longer does.">
    <p><Link className="btn btn-ink" to="/">Go to the overview</Link></p>
  </Page>
);

function App({ area, nav, pages, framed = {}, who }) {
  const { pathname } = useLocation();
  const [user, setUser] = useState(boot.user);
  if (!boot.available) return <Unavailable area={area} />;
  if (pathname.startsWith('/invite')) return <Invite area={area} />;
  if (!user) return <Login area={area} />;
  if (pathname.startsWith('/login')) return <Navigate to="/" replace />;
  return (
    <Session value={{ user, setUser, person: who(user) }}>
      <Routes>
        {Object.entries(framed).map(([path, Component]) => <Route key={path} path={path} element={<Component />} />)}
        <Route element={<Frame nav={nav}><Outlet /></Frame>}>
          {Object.entries(pages).map(([path, Component]) => <Route key={path} path={path} element={<Component />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Session>
  );
}

/**
 * nav: entries of the sidebar; pages: { path: Component }; framed: the same for pages that bring their own Frame;
 * who(user): { name, detail } below the navigation.
 */
export function start(options) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 5000, retry: (count, error) => count < 2 && !(error.status >= 400 && error.status < 500) } },
  });
  createRoot(document.getElementById('root')).render(
    <QueryClientProvider client={client}><BrowserRouter><App {...options} /></BrowserRouter></QueryClientProvider>,
  );
}
