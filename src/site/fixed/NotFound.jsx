export const meta = { path: '404.html', title: 'Page not found — Lohre & Co. Financial Group', className: 'not-found', noindex: true };

export default function NotFound() {
  return (
    <>
      <p className="code">404</p>
      <h1>This page isn't in our books.</h1>
      <p className="muted">The page you are looking for doesn't exist or has moved.</p>
      <a className="btn btn-primary" href="/">Back to the homepage</a>
    </>
  );
}
