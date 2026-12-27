import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { request as httpRequest, type IncomingHttpHeaders } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createStaticCompressionMiddleware,
  formatJsonLog,
  isCompressibleContentType,
  logJson,
  negotiateEncoding,
  observabilityMiddleware,
  resolveRequestId,
} from '../../server';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function rawRequest(
  baseUrl: string,
  reqPath: string,
  options: { method?: string; headers?: Record<string, string> } = {},
): Promise<{ status: number; headers: IncomingHttpHeaders; body: Buffer }> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(new URL(reqPath, baseUrl), { method: options.method ?? 'GET', headers: options.headers }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body: Buffer.concat(chunks) }));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.end();
  });
}

describe('server observability helpers', () => {
  it('formats structured JSON logs and strips sensitive fields and query strings', () => {
    const parsed = JSON.parse(formatJsonLog('error', 'request_error', {
      statusCode: 500,
      path: '/report?phone=9999999999#otp',
      ip: '1.2.3.4',
      cookie: 'sid=secret',
      authorization: 'Bearer abc',
      query: 'token=xyz',
      secret: 'nope',
      service: 'spoofed',
      level: 'info',
    })) as Record<string, unknown>;

    expect(parsed.service).toBe('sawariya-diagnostic-web');
    expect(parsed.level).toBe('error');
    expect(parsed.event).toBe('request_error');
    expect(typeof parsed.ts).toBe('string');
    expect(parsed.statusCode).toBe(500);
    expect(parsed.path).toBe('/report');
    expect(parsed).not.toHaveProperty('ip');
    expect(parsed).not.toHaveProperty('cookie');
    expect(parsed).not.toHaveProperty('authorization');
    expect(parsed).not.toHaveProperty('query');
    expect(parsed).not.toHaveProperty('secret');
  });

  it('routes logJson to the matching console level', () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      logJson('info', 'server_started', { port: 3000 });
      logJson('warn', 'slow_boot');
      logJson('error', 'server_startup_failed', { error: 'boom' });
      expect(JSON.parse(String(infoSpy.mock.calls[0][0]))).toMatchObject({ level: 'info', event: 'server_started', port: 3000 });
      expect(JSON.parse(String(warnSpy.mock.calls[0][0]))).toMatchObject({ level: 'warn', event: 'slow_boot' });
      expect(JSON.parse(String(errorSpy.mock.calls[0][0]))).toMatchObject({ level: 'error', event: 'server_startup_failed', error: 'boom' });
    } finally {
      infoSpy.mockRestore();
      warnSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it('reuses valid X-Request-ID values and replaces invalid or missing ones with a UUIDv4', () => {
    expect(resolveRequestId(' req-123_abc.456 ')).toBe('req-123_abc.456');
    expect(resolveRequestId(undefined)).toMatch(UUID_PATTERN);
    expect(resolveRequestId('')).toMatch(UUID_PATTERN);
    expect(resolveRequestId(['abc', 'def'])).toMatch(UUID_PATTERN);
    expect(resolveRequestId('bad\r\nX-Evil: 1')).toMatch(UUID_PATTERN);
    expect(resolveRequestId('bad id with spaces')).toMatch(UUID_PATTERN);
    expect(resolveRequestId('a'.repeat(65))).toMatch(UUID_PATTERN);
  });

  it('negotiates br, gzip, and identity according to Accept-Encoding quality values', () => {
    expect(negotiateEncoding('gzip, deflate, br')).toBe('br');
    expect(negotiateEncoding('gzip, deflate')).toBe('gzip');
    expect(negotiateEncoding('br;q=0, gzip;q=0.8')).toBe('gzip');
    expect(negotiateEncoding('br;q=0.5, gzip;q=0.9')).toBe('gzip');
    expect(negotiateEncoding('br;q=0, *')).toBe('gzip');
    expect(negotiateEncoding('*')).toBe('br');
    expect(negotiateEncoding('identity')).toBeNull();
    expect(negotiateEncoding('br;q=0, gzip;q=0')).toBeNull();
    expect(negotiateEncoding('br;q=1.5')).toBeNull();
    expect(negotiateEncoding(undefined)).toBeNull();
  });

  it('classifies compressible text/markup MIME types and skips binary formats', () => {
    expect(isCompressibleContentType('text/html; charset=utf-8')).toBe(true);
    expect(isCompressibleContentType('application/javascript')).toBe(true);
    expect(isCompressibleContentType('application/json; charset=utf-8')).toBe(true);
    expect(isCompressibleContentType('image/svg+xml')).toBe(true);
    expect(isCompressibleContentType('application/xml')).toBe(true);
    expect(isCompressibleContentType('image/png')).toBe(false);
    expect(isCompressibleContentType('font/woff2')).toBe(false);
    expect(isCompressibleContentType('application/pdf')).toBe(false);
  });
});

describe('server middleware integration', () => {
  let tmpDir: string;
  let baseUrl: string;
  let closeServer: () => Promise<void>;
  const largeHtml = `<!doctype html><html><body>${'sawariya '.repeat(250)}</body></html>`;

  beforeAll(async () => {
    tmpDir = mkdtempSync(path.join(tmpdir(), 'sawariya-srv-'));
    writeFileSync(path.join(tmpDir, 'index.html'), largeHtml);
    writeFileSync(path.join(tmpDir, 'tiny.json'), '{"ok":true}');
    writeFileSync(path.join(tmpDir, 'image.png'), Buffer.alloc(2048, 7));

    const app = express();
    app.use(observabilityMiddleware);
    app.get('/ok', (_req, res) => { res.json({ ok: true }); });
    app.get('/boom', (_req, res) => { res.status(500).json({ error: 'fail' }); });
    app.use(createStaticCompressionMiddleware(tmpDir));
    app.use(express.static(tmpDir));

    const server = app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    closeServer = () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  });

  afterAll(async () => {
    await closeServer();
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('compresses large static text assets with brotli or gzip and skips ineligible requests', async () => {
    const brRes = await rawRequest(baseUrl, '/index.html', { headers: { 'Accept-Encoding': 'gzip, br' } });
    expect(brRes.headers['content-encoding']).toBe('br');
    expect(brRes.headers.vary).toContain('Accept-Encoding');
    expect(brotliDecompressSync(brRes.body).toString('utf8')).toBe(largeHtml);

    const gzRes = await rawRequest(baseUrl, '/index.html', { headers: { 'Accept-Encoding': 'gzip' } });
    expect(gzRes.headers['content-encoding']).toBe('gzip');
    expect(gzRes.headers.vary).toContain('Accept-Encoding');
    expect(gunzipSync(gzRes.body).toString('utf8')).toBe(largeHtml);

    const idRes = await rawRequest(baseUrl, '/index.html', { headers: { 'Accept-Encoding': 'identity' } });
    expect(idRes.headers['content-encoding']).toBeUndefined();
    expect(idRes.headers.vary).toContain('Accept-Encoding');
    expect(idRes.body.toString('utf8')).toBe(largeHtml);

    const tinyRes = await rawRequest(baseUrl, '/tiny.json', { headers: { 'Accept-Encoding': 'br' } });
    expect(tinyRes.headers['content-encoding']).toBeUndefined();

    const pngRes = await rawRequest(baseUrl, '/image.png', { headers: { 'Accept-Encoding': 'br' } });
    expect(pngRes.headers['content-encoding']).toBeUndefined();

    const headRes = await rawRequest(baseUrl, '/index.html', { method: 'HEAD', headers: { 'Accept-Encoding': 'br' } });
    expect(headRes.headers['content-encoding']).toBeUndefined();

    const rangeRes = await rawRequest(baseUrl, '/index.html', { headers: { 'Accept-Encoding': 'br', Range: 'bytes=0-10' } });
    expect(rangeRes.headers['content-encoding']).toBeUndefined();
  });

  it('sets X-Request-ID and Server-Timing and logs sanitized JSON only on 5xx responses', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const okRes = await rawRequest(baseUrl, '/ok', { headers: { 'X-Request-ID': 'trace-ok-1' } });
      expect(okRes.headers['x-request-id']).toBe('trace-ok-1');
      expect(okRes.headers['server-timing']).toMatch(/^app;dur=\d+\.\d{2}$/);
      expect(errorSpy).not.toHaveBeenCalled();

      const errRes = await rawRequest(baseUrl, '/boom?secret=123', {
        headers: {
          'X-Request-ID': 'invalid id with spaces',
          Cookie: 'session=abc',
          Authorization: 'Bearer secret-token',
        },
      });
      expect(errRes.status).toBe(500);
      expect(errRes.headers['x-request-id']).toMatch(UUID_PATTERN);
      expect(errRes.headers['server-timing']).toMatch(/^app;dur=\d+\.\d{2}$/);
      expect(errorSpy).toHaveBeenCalledTimes(1);

      const logLine = String(errorSpy.mock.calls[0][0]);
      const parsed = JSON.parse(logLine) as Record<string, unknown>;
      expect(parsed).toMatchObject({
        level: 'error',
        service: 'sawariya-diagnostic-web',
        event: 'request_error',
        requestId: errRes.headers['x-request-id'],
        method: 'GET',
        path: '/boom',
        statusCode: 500,
      });
      expect(logLine).not.toContain('secret=123');
      expect(logLine).not.toContain('session=abc');
      expect(logLine).not.toContain('secret-token');
      expect(parsed).not.toHaveProperty('ip');
    } finally {
      errorSpy.mockRestore();
    }
  });
});
