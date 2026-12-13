import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: 'assets/app',
    manifest: true,
    // No data: addresses for files; the pages only allow what comes from this site
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: { admin: 'src/admin/main.jsx', portal: 'src/portal/main.jsx', site: 'src/site/main.js' },
    },
  },
});
