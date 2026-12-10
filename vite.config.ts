import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { loadLore, MAP_IMAGE } from './tools/lore.ts';

const LORE_DIR = path.resolve(import.meta.dirname, 'lore');
const MAPS_DIR = path.join(LORE_DIR, 'maps');
const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

/**
 * Serves the lore as /lore.json.
 * - Dev: built fresh on every request; when a file in lore/ changes,
 *   the page gets a "lore-update" message and reloads the data by itself.
 * - Build: writes lore.json next to index.html.
 */
function lorePlugin(): Plugin {
  return {
    name: 'lore',
    configureServer(server) {
      server.middlewares.use('/lore.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(loadLore(LORE_DIR)));
      });
      // Map images from lore/maps, at /maps/<file>.
      server.middlewares.use('/maps/', (req, res, next) => {
        const name = decodeURIComponent((req.url ?? '').split('?')[0].replace(/^\//, ''));
        const file = path.join(MAPS_DIR, name);
        if (!MAP_IMAGE.test(name) || name.includes('/') || name.includes('\\') || !fs.existsSync(file)) return next();
        res.setHeader('Content-Type', MIME[path.extname(name).toLowerCase()] ?? 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(file).pipe(res);
      });
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onChange = (file: string) => {
        const rel = path.relative(LORE_DIR, path.resolve(file));
        if (rel.startsWith('..') || path.isAbsolute(rel)) return;
        clearTimeout(timer);
        timer = setTimeout(() => server.ws.send({ type: 'custom', event: 'lore-update' }), 150);
      };
      server.watcher.add(LORE_DIR);
      server.watcher.on('add', onChange);
      server.watcher.on('change', onChange);
      server.watcher.on('unlink', onChange);
    },
    generateBundle() {
      const data = loadLore(LORE_DIR);
      for (const w of data.warnings) this.warn(`lore: ${w}`);
      this.emitFile({ type: 'asset', fileName: 'lore.json', source: JSON.stringify(data) });
      if (fs.existsSync(MAPS_DIR)) {
        for (const name of fs.readdirSync(MAPS_DIR).filter((f) => MAP_IMAGE.test(f))) {
          this.emitFile({ type: 'asset', fileName: `maps/${name}`, source: fs.readFileSync(path.join(MAPS_DIR, name)) });
        }
      }
    },
  };
}

export default defineConfig({
  // Relative paths so the same build works locally and on GitHub Pages.
  base: './',
  plugins: [lorePlugin()],
  server: { port: 5173, strictPort: true },
});
