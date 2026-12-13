// The page that starts the React app. The app itself is built by Vite from src/admin and src/portal; the names of its
// files come from assets.gen.js, which every build writes anew.
import { ASSETS } from './assets.gen.js';
import { page } from './http.js';

const TITLES = { admin: 'Lohre & Co. Admin', portal: 'Lohre & Co. client portal' };
const esc = (value) => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** boot: what the app needs to know at once (who is signed in), so it starts without another request. */
export function shellPage(url, area, boot) {
  const files = ASSETS[area];
  // As data, not as a script. "<" is escaped, so no value can close the element.
  const data = JSON.stringify(boot).replace(/</g, '\\u003c');
  return page(url, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(TITLES[area])}</title>
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/${area === 'admin' ? 'Geist' : 'Inter'}Variable.woff2" as="font" type="font/woff2" crossorigin>
${files.css.map((file) => `<link rel="stylesheet" href="${file}">`).join('\n')}
${files.preload.map((file) => `<link rel="modulepreload" href="${file}">`).join('\n')}
<script type="module" src="${files.js}"></script>
</head>
<body>
<div id="root"></div>
<noscript>This page needs JavaScript. Please switch it on in your browser.</noscript>
<script type="application/json" id="boot">${data}</script>
</body>
</html>
`);
}
