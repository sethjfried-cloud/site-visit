// Local server: the static files plus the one API route, the way Vercel serves them.
import http from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import handler from './api/scope.js';

const files = { '/': ['index.html', 'text/html'], '/style.css': ['style.css', 'text/css'], '/content.js': ['content.js', 'text/javascript'], '/game.js': ['game.js', 'text/javascript'] };
export const server = http.createServer(async (req, res) => {
  if (req.url === '/api/scope') {
    let raw = '';
    for await (const part of req) raw += part;
    try { req.body = raw ? JSON.parse(raw) : undefined; } catch { req.body = undefined; }
    return handler(req, res);
  }
  const path = req.url.replace(/\/$/, '/index.html'), type = { html: 'text/html', css: 'text/css', js: 'text/javascript', sql: 'text/plain', wasm: 'application/wasm' }[path.split('.').pop()];
  const f = files[req.url] || (type && /^\/eligibility\/(vendor\/)?[\w-]+\.\w+$/.test(path) && existsSync(new URL('.' + path, import.meta.url)) && [path.slice(1), type]);
  if (!f) { res.statusCode = 404; return res.end('Not found'); }
  res.setHeader('content-type', f[1] + (f[1].startsWith('text/') ? '; charset=utf-8' : ''));
  res.end(await readFile(new URL(f[0], import.meta.url)));
});
if (process.argv[1] === import.meta.filename) server.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + server.address().port));
