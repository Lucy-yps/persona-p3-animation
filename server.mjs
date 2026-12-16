import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream/promises';

const root = fileURLToPath(new URL('./site/', import.meta.url));
const portArgument = process.argv.indexOf('--port');
const port = Number(portArgument === -1 ? process.env.PORT || 4175 : process.argv[portArgument + 1]);
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webp': 'image/webp', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.avif': 'image/avif', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.txt': 'text/plain; charset=utf-8'
};

function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(size - Number(match[2]), 0);
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}

const server = http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/') {
      res.writeHead(302, { Location: '/p3' + url.search }).end();
      return;
    }
    const pathname = decodeURIComponent(url.pathname);
    if (/^\/p[345]\/$/.test(pathname)) {
      res.writeHead(308, { Location: pathname.slice(0, -1) + url.search }).end();
      return;
    }
    const route = /^\/p[345]$/.test(pathname);
    if (!route && !/^\/(assets\/|app\.js$|poster\.js$|scenes\.js$|style\.css$)/.test(pathname)) {
      res.writeHead(404).end();
      return;
    }
    let file = path.resolve(root, route ? 'index.html' : '.' + pathname);
    const relative = path.relative(root, file);
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      res.writeHead(403).end();
      return;
    }
    let info = await stat(file);
    if (info.isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    if (!info.isFile()) {
      res.writeHead(404).end();
      return;
    }
    const headers = {
      'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Accept-Ranges': 'bytes',
      'Last-Modified': info.mtime.toUTCString()
    };
    if (/\.(html|js|css)$/.test(file)) headers['Cache-Control'] = 'no-cache';
    let range;
    if (req.headers.range) {
      range = byteRange(req.headers.range, info.size);
      if (!range) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + info.size }).end();
        return;
      }
      headers['Content-Range'] = 'bytes ' + range.start + '-' + range.end + '/' + info.size;
    }
    headers['Content-Length'] = range ? range.end - range.start + 1 : info.size;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') res.end();
    else await pipeline(createReadStream(file, range), res);
  } catch (error) {
    if (res.destroyed || res.headersSent) return;
    const status = error instanceof URIError ? 400 : error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500;
    res.writeHead(status).end(http.STATUS_CODES[status]);
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE'
    ? 'Port ' + port + ' is in use. Choose a free port with npm run dev -- --port 4174.'
    : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('Persona  http://127.0.0.1:' + server.address().port + '/p3');
});
