import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1';
const port = Number(process.env.SEMINAR_PORT || 48765);
const origin = `http://${host}:${port}`;
if (process.argv.includes('--url')) {
  console.log(origin);
  process.exit(0);
}

const webDir = dirname(fileURLToPath(import.meta.url));
const root = resolve(webDir, '..');
const webFiles = new Set(['present.html', 'player.css', 'player.js', 'slides.js', 'slide-data.js']);
const rootFiles = new Set(['seminar_deck.pdf']);
const assetFile = /^assets\/(?:posters|videos|charts|reading|brands|sources)\/[a-zA-Z0-9_.-]+$/;
const analysisFigure = /^r_analysis\/(?:outputs\/fig0[1-7]_[a-zA-Z0-9_]+\.png|tikz\/tikz_02_dag_halo\.(?:png|pdf))$/;
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
};

function byteRange(header, size) {
  if (header === undefined) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return false;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  return start <= end && start < size ? { start, end } : false;
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    // Host validation keeps the local service local when a browser follows a URL.
    if (req.headers.host !== `${host}:${port}`) {
      res.writeHead(403).end();
      return;
    }
    const path = new URL(req.url, origin).pathname;
    if (path === '/health') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('hcmus-seminar-web\n');
      return;
    }
    const rel = path === '/' ? 'present.html' : decodeURIComponent(path.slice(1));
    const type = mime[extname(rel)];
    let file;
    const webFile = rel.startsWith('web/') ? rel.slice('web/'.length) : rel;
    if (webFiles.has(webFile)) {
      file = resolve(webDir, webFile);
    } else if (rootFiles.has(rel) || assetFile.test(rel)) {
      file = resolve(root, rel);
    } else if (analysisFigure.test(rel)) {
      file = resolve(root, '..', rel);
    }
    if (!file || !type) {
      res.writeHead(404).end('Not found');
      return;
    }
    const { size } = await stat(file);
    const range = byteRange(req.headers.range, size);
    if (range === false) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
      return;
    }
    const headers = { 'Content-Type': type, 'Content-Length': range ? range.end - range.start + 1 : size, 'Accept-Ranges': 'bytes' };
    if (range) headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    await pipeline(createReadStream(file, range ?? undefined), res);
  } catch (error) {
    if (!res.headersSent && !res.destroyed) {
      res.writeHead(error.code === 'ENOENT' ? 404 : 500).end('Could not open this asset');
    }
  }
});
server.on('error', error => {
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => console.log(`Seminar running at ${origin}/present.html`));
