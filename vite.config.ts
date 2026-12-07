import { fileURLToPath } from 'node:url';
import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { converixDevApi } from './dev-api/server';

/**
 * Serves the Converix dev environment stand-in (dev-api/server.ts) next to the app,
 * so `npm run dev` starts the whole stack in one command, locally and in Builder.
 */
function devApi(): Plugin {
  const mount = (server: { middlewares: Connect.Server }) => {
    server.middlewares.use('/converix-dev-api/v1', (req, res) => {
      void converixDevApi(req, res);
    });
  };
  return { name: 'converix-dev-api', configureServer: mount, configurePreviewServer: mount };
}

export default defineConfig({
  plugins: [react(), devApi()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
});
