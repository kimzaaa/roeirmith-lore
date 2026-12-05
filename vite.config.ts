import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { loadLore } from './tools/lore.ts';

const LORE_DIR = path.resolve(import.meta.dirname, 'lore');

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
    },
  };
}

export default defineConfig({
  // Relative paths so the same build works locally and on GitHub Pages.
  base: './',
  plugins: [lorePlugin()],
  server: { port: 5173, strictPort: true },
});
