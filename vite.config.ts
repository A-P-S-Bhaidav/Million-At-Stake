import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { checkLinkAccess } from './api/check-link-access.ts';
import { buildRobotsTxt, resolveSiteOrigin } from './api/robots.ts';
import { buildSitemapXml } from './api/sitemap.ts';

/**
 * Serves the same /api/check-link-access, /robots.txt, and /sitemap.xml
 * endpoints during `npm run dev` that Vercel serves in production.
 */
function masDevEndpointsPlugin(): Plugin {
  return {
    name: 'mas-dev-endpoints',
    configureServer(server) {
      server.middlewares.use('/api/check-link-access', async (req, res) => {
        const requestUrl = new URL(req.url ?? '', 'http://localhost');
        const result = await checkLinkAccess(requestUrl.searchParams.get('url') ?? '');
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(result));
      });

      server.middlewares.use('/robots.txt', (req, res) => {
        const origin = resolveSiteOrigin(req.headers);
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(buildRobotsTxt(origin));
      });

      server.middlewares.use('/sitemap.xml', (req, res) => {
        const origin = resolveSiteOrigin(req.headers);
        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.end(buildSitemapXml(origin));
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), masDevEndpointsPlugin()],
  server: {
    host: true,
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          motion: ['framer-motion', 'gsap'],
          vendor: ['react', 'react-dom', 'lucide-react'],
        },
      },
    },
  },
});
