import { cpSync, createReadStream, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('./travelsplit/dist/', import.meta.url));
const contentTypes = {
  css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8',
  geojson: 'application/geo+json', webmanifest: 'application/manifest+json',
  jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', ttf: 'font/ttf',
};

export function margoInterface() {
  const files = new Map();
  function collect(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const filename = join(directory, entry.name);
      if (entry.isDirectory()) collect(filename);
      if (!entry.isFile() || entry.name === 'index.html') continue;
      files.set('/' + relative(source, filename).split(sep).join('/'), filename);
    }
  }
  collect(source);

  return {
    name: 'travelsplit-margo-interface',
    configureServer(server) {
      server.watcher.add(source);
      server.watcher.on('change', filename => {
        if (relative(source, filename).startsWith('..' + sep)) return;
        server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use((request, response, next) => {
        const url = request.url?.split('?')[0];
        const filename = files.get(url);
        if (!filename || !['GET', 'HEAD'].includes(request.method)) return next();
        response.setHeader('Content-Type', contentTypes[filename.split('.').pop()] || 'application/octet-stream');
        response.setHeader('Cache-Control', 'no-cache');
        if (request.method === 'HEAD') return response.end();
        createReadStream(filename).on('error', next).pipe(response);
      });
    },
    writeBundle(options, bundle) {
      const output = resolve(options.dir);
      cpSync(source, output, { recursive: true, filter: item => item !== join(source, 'index.html') });
      const builtFiles = Object.keys(bundle).filter(name => name.endsWith('.js') || name.endsWith('.css'));
      const version = createHash('sha256');
      for (const filename of files.values()) version.update(readFileSync(filename));
      for (const name of builtFiles) version.update(name);
      const worker = join(output, 'sw.js');
      const contents = readFileSync(worker, 'utf8')
        .replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify(builtFiles)};`)
        .replace('margo-local', 'margo-' + version.digest('hex').slice(0, 12));
      writeFileSync(worker, contents);
    },
  };
}
