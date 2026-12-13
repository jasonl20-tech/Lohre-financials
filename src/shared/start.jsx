// Starts the app of one area: who sees the sign-in, who sees the pages, and the frame around them.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, use, useEffect, useLayoutEffect, useState } from 'react';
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

const NARROW = 'lohre-side'; // where the browser keeps whether the sidebar is narrow

/** Whether the sidebar shows its icons only, and the switch for it. The width itself is in app.css. */
function useNarrow(foldable) {
  const [narrow, setNarrow] = useState(() => foldable && localStorage.getItem(NARROW) === 'narrow');
  useLayoutEffect(() => { document.documentElement.toggleAttribute('data-narrow', narrow); }, [narrow]);
  return [narrow, () => { localStorage.setItem(NARROW, narrow ? 'wide' : 'narrow'); setNarrow(!narrow); }];
}

/**
 * Sidebar and page. The count of an entry is a number, or the name of one that the server keeps. An entry can be a
 * component of its own (View), and leave addresses to another one (except). foldable: the sidebar can be made narrow.
 */
function Frame({ nav, foldable, children }) {
  const [narrow, fold] = useNarrow(Boolean(foldable));
  const { person } = useSession();
  const counts = useCounts();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const numberOf = ({ count }) => (typeof count === 'number' ? count : counts[count]);
  return (
    <div className="shell">
      <aside className="side">
        <Link className="side-logo" to="/">{narrow ? <img src="/favicon.svg" alt="Lohre & Co. Financial Group" width="40" height="40" /> : <img src="/assets/logo-white.svg" alt="Lohre & Co. Financial Group" width="170" height="40" />}</Link>
        <nav className="side-nav" aria-label="Main">
          {nav.map(({ View, ...item }) => (View ? <View key={item.label} /> : (
            <NavLink key={item.label} className="side-link" title={narrow ? item.label : undefined} to={item.to} end={item.to === '/' || item.end} aria-current={item.except?.test(pathname) ? 'false' : 'page'}>
              <Icon name={item.icon} /><span>{item.label}</span>
              {numberOf(item) > 0 && <span className="side-count">{numberOf(item)}<span className="sr-only"> {item.unit || 'new'}</span></span>}
            </NavLink>
          )))}
        </nav>
        <div className="side-foot">
          <div className="who" title={narrow ? person.name : undefined}>
            <span className="avatar avatar-rose" aria-hidden="true">{initials(person.name)}</span>
            <span className="who-text"><strong>{person.name}</strong><span>{person.detail}</span></span>
          </div>
          <div className="side-buttons">
            <button className="side-out" type="button" title={narrow ? 'Sign out' : undefined} onClick={signOut}><Icon name="logout" /><span>Sign out</span></button>
            {foldable && <button className="side-out side-fold" type="button" aria-expanded={!narrow} aria-label={narrow ? 'Show the full menu' : 'Make the menu narrow'} title={narrow ? 'Show the full menu' : 'Make the menu narrow'} onClick={fold}><Icon name={narrow ? 'unfold' : 'fold'} /></button>}
          </div>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

const NotFound = () => (
  <Page title="Page not found" sub="This address does not exist here, or it no longer does.">
    <p><Link className="btn btn-ink" to="/">Go to the overview</Link></p>
  </Page>
);

function App({ area, nav, pages, who, foldable }) {
  const { pathname } = useLocation();
  const [user, setUser] = useState(boot.user);
  if (!boot.available) return <Unavailable area={area} />;
  if (pathname.startsWith('/invite')) return <Invite area={area} />;
  if (!user) return <Login area={area} />;
  if (pathname.startsWith('/login')) return <Navigate to="/" replace />;
  return (
    <Session value={{ user, setUser, person: who(user) }}>
      <Routes>
        <Route element={<Frame nav={nav} foldable={foldable}><Outlet /></Frame>}>
          {Object.entries(pages).map(([path, Component]) => <Route key={path} path={path} element={<Component />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Session>
  );
}

/**
 * nav: entries of the sidebar; pages: { path: Component }; who(user): { name, detail } below the navigation; foldable:
 * whether the sidebar can be made narrow.
 */
export function start(options) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 5000, retry: (count, error) => count < 2 && !(error.status >= 400 && error.status < 500) } },
  });
  createRoot(document.getElementById('root')).render(
    <QueryClientProvider client={client}><BrowserRouter><App {...options} /></BrowserRouter></QueryClientProvider>,
  );
}
