import http from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, extname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_FILES } from './public-files.mjs';
import { cacheControlFor } from './cache-policy.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const realRoot = await realpath(root);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.pdf':'application/pdf','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const disableCache = process.env.PROTO_NO_STORE === '1';
// Inline scripts/styles and embedded media are required by the approved standalone lessons.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; font-src 'self' data:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
};
const port = Number(process.env.PORT || 8000);
const host = process.env.HOST || '127.0.0.1';
http.createServer(async (req,res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    const pathname = decodeURIComponent(req.url.split(/[?#]/, 1)[0]);
    if (!pathname.startsWith('/') || pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(part => part === '.' || part === '..')) {
      res.writeHead(404).end('Not found'); return;
    }
    const publicPath = pathname === '/' ? 'index.html' : pathname === '/learning/' ? 'learning/index.html' : pathname.slice(1);
    if (!PUBLIC_FILES.has(publicPath)) { res.writeHead(404).end('Not found'); return; }
    const file = await realpath(resolve(root, publicPath));
    const realPath = relative(realRoot, file).split(sep).join('/');
    if (!PUBLIC_FILES.has(realPath)) { res.writeHead(404).end('Not found'); return; }
    const content = await readFile(file);
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':cacheControlFor(realPath, { local: true, disableCache }),...securityHeaders});
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port,host,()=>console.log(`Proto: http://${host}:${port}`));
