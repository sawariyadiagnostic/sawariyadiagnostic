import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { constants, createBrotliCompress, createGzip } from 'node:zlib';
import express, { type RequestHandler } from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const SERVICE_NAME = 'sawariya-diagnostic-web';
const MIN_COMPRESS_BYTES = 1024;
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;
const REDACTED_KEYS = /^(ip|clientip|remoteaddress|cookie|cookies|authorization|auth|query|querystring|token|secret|password|set-cookie)$/i;
const COMPRESSIBLE_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8',
};

type LogLevel = 'info' | 'warn' | 'error';

export function formatJsonLog(level: LogLevel, event: string, meta: Record<string, unknown> = {}): string {
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (REDACTED_KEYS.test(k)) continue;
    safe[k] = k === 'path' && typeof v === 'string' ? v.split(/[?#]/, 1)[0] : v;
  }
  return JSON.stringify({ ...safe, ts: new Date().toISOString(), level, service: SERVICE_NAME, event });
}

export function logJson(level: LogLevel, event: string, meta: Record<string, unknown> = {}): void {
  const line = formatJsonLog(level, event, meta);
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.info(line);
}

export function resolveRequestId(header: string | string[] | undefined): string {
  const value = typeof header === 'string' ? header.trim() : '';
  return REQUEST_ID_PATTERN.test(value) ? value : randomUUID();
}

export function isCompressibleContentType(contentType: string): boolean {
  const media = contentType.split(';', 1)[0]?.trim().toLowerCase() ?? '';
  return media.startsWith('text/') || ['application/javascript', 'application/json', 'image/svg+xml', 'application/xml'].includes(media);
}

export function negotiateEncoding(header: string | string[] | undefined): 'br' | 'gzip' | null {
  if (typeof header !== 'string' || !header.trim()) return null;
  const weights = new Map<string, number>();
  for (const part of header.toLowerCase().split(',')) {
    const [rawName, ...params] = part.trim().split(';');
    const name = rawName?.trim();
    if (!name) continue;
    let q = 1;
    for (const p of params) {
      const [k, v] = p.trim().split('=');
      if (k?.trim() === 'q' && v !== undefined) {
        const n = Number(v.trim());
        q = Number.isFinite(n) && n >= 0 && n <= 1 ? n : 0;
      }
    }
    if ((weights.get(name) ?? -1) < q) weights.set(name, q);
  }
  const wildcard = weights.get('*') ?? 0;
  const brQ = weights.get('br') ?? wildcard;
  const gzipQ = weights.get('gzip') ?? wildcard;
  if (brQ <= 0 && gzipQ <= 0) return null;
  return brQ >= gzipQ ? 'br' : 'gzip';
}

async function resolveStaticFile(distPath: string, reqPath: string): Promise<{ filePath: string; contentType: string; size: number } | null> {
  let decoded: string;
  try { decoded = decodeURIComponent(reqPath); } catch { return null; }
  const root = path.resolve(distPath);
  let target = path.resolve(root, decoded.replace(/^[/\\]+/, ''));
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) return null;
  let info = await stat(target).catch(() => null);
  if (info?.isDirectory()) { target = path.join(target, 'index.html'); info = await stat(target).catch(() => null); }
  else if (!info && !path.extname(decoded)) { target = path.join(root, 'index.html'); info = await stat(target).catch(() => null); }
  const contentType = info?.isFile() ? COMPRESSIBLE_TYPES[path.extname(target).toLowerCase()] : undefined;
  return info?.isFile() && contentType && isCompressibleContentType(contentType) ? { filePath: target, contentType, size: info.size } : null;
}

export function createStaticCompressionMiddleware(distPath: string): RequestHandler {
  return (req, res, next) => {
    if (req.method !== 'GET' || req.headers.range || res.statusCode >= 300 || res.getHeader('Content-Encoding')) return next();
    resolveStaticFile(distPath, req.path).then((file) => {
      if (!file || file.size < MIN_COMPRESS_BYTES || res.headersSent || res.statusCode >= 300) return next();
      res.append('Vary', 'Accept-Encoding');
      const encoding = negotiateEncoding(req.headers['accept-encoding']);
      if (!encoding) return next();
      res.setHeader('Content-Type', file.contentType);
      res.setHeader('Content-Encoding', encoding);
      res.removeHeader('Content-Length');
      const source = createReadStream(file.filePath);
      const stream = encoding === 'br'
        ? createBrotliCompress({ params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
        : createGzip({ level: 6 });
      const cleanup = () => { source.destroy(); stream.destroy(); };
      source.on('error', cleanup); stream.on('error', cleanup); res.on('close', cleanup);
      source.pipe(stream).pipe(res);
    }).catch(() => next());
  };
}

export const observabilityMiddleware: RequestHandler = (req, res, next) => {
  const start = performance.now();
  const requestId = resolveRequestId(req.headers['x-request-id']);
  res.setHeader('X-Request-ID', requestId);
  const originalWriteHead = res.writeHead.bind(res);
  res.writeHead = ((...args: Parameters<typeof res.writeHead>) => {
    if (!res.headersSent) {
      const dur = Math.max(0, performance.now() - start).toFixed(2);
      const prev = res.getHeader('Server-Timing');
      res.setHeader('Server-Timing', prev ? `${String(prev)}, app;dur=${dur}` : `app;dur=${dur}`);
    }
    return originalWriteHead(...args);
  }) as typeof res.writeHead;
  res.on('finish', () => {
    if (res.statusCode < 500) return;
    logJson('error', 'request_error', {
      requestId, method: req.method, path: req.path, statusCode: res.statusCode,
      durationMs: Number(Math.max(0, performance.now() - start).toFixed(2)),
    });
  });
  next();
};

export async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(observabilityMiddleware);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });
  app.get('/health', (_req, res) => { res.json({ status: 'ok', service: SERVICE_NAME }); });
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(createStaticCompressionMiddleware(distPath));
    app.use(express.static(distPath));
    app.get('/{*splat}', (req, res, next) => {
      if (path.extname(req.path)) return next();
      return res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  app.use((_req, res) => { if (!res.headersSent) res.status(404).json({ error: 'Not found' }); });
  const server = app.listen(PORT, '0.0.0.0', () => logJson('info', 'server_started', { port: PORT, env: process.env.NODE_ENV || 'development' }));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => { logJson('info', 'server_shutdown', { signal }); server.close(() => process.exit(0)); });
  }
  return server;
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry.endsWith(`${path.sep}server.ts`) || entry.endsWith(`${path.sep}server.cjs`) || entry.endsWith(`${path.sep}server.js`)) {
  startServer().catch((error) => {
    logJson('error', 'server_startup_failed', { error: error instanceof Error ? error.message : 'unknown error' });
    process.exitCode = 1;
  });
}
