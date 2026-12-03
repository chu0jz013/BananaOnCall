import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const docsRoot = fileURLToPath(new URL('../../docs/', import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'watch-markdown',
      configureServer(server) {
        // The glob also needs add/remove events outside the app root.
        server.watcher.add(docsRoot);
      },
    },
  ],
  // The Pages custom domain serves the site at its root.
  base: '/',
  server: {
    fs: { allow: ['.', docsRoot] },
  },
});
