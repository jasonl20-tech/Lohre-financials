// Builds everything into dist/, which Cloudflare Pages publishes. Run with: npm run build
//   1. Vite bundles the browser code: the admin area, the client portal and the small script of the website
//   2. Vite bundles the website's React pages for Node, and every page is written out as finished HTML,
//      so search engines and visitors get the full text at once
//   3. The names of the portal and admin files go into functions/_app/assets.gen.js for the server
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

await build({ root });

const manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8'));
rmSync(join(dist, '.vite'), { recursive: true });
/** The files one entry needs: its script, the scripts it imports, and all their styles. */
function filesOf(source) {
  const entry = manifest[source];
  const css = new Set();
  const preload = new Set();
  const visit = (chunk) => {
    for (const key of chunk.imports || []) {
      const file = `/${manifest[key].file}`;
      if (!preload.has(file)) { preload.add(file); visit(manifest[key]); }
    }
    for (const file of chunk.css || []) css.add(`/${file}`);
  };
  visit(entry);
  return { js: `/${entry.file}`, css: [...css], preload: [...preload] };
}
writeFileSync(join(root, 'functions/_app/assets.gen.js'),
  `// Written by scripts/build.mjs\nexport const ASSETS = ${JSON.stringify({ admin: filesOf('src/admin/main.jsx'), portal: filesOf('src/portal/main.jsx') }, null, 2)};\n`);

const temp = join(root, '.build');
await build({ root, logLevel: 'warn', build: { ssr: 'src/site/render.jsx', outDir: temp, emptyOutDir: true, copyPublicDir: false, manifest: false, rolldownOptions: { input: undefined } } });
const { renderSite } = await import(pathToFileURL(join(temp, 'render.js')).href);
await renderSite({ dist, files: filesOf('src/site/main.js') });
rmSync(temp, { recursive: true, force: true });
