import type { IncomingMessage, ServerResponse } from 'http';
import type { Request, Response } from 'express';
import { createApiApp } from './apiApp.ts';

const app = createApiApp();

function restoreApiUrl(req: IncomingMessage): void {
  const rawUrl = req.url || '/';
  const [pathname, search = ''] = rawUrl.split('?');

  if (!pathname.startsWith('/api/index')) {
    return;
  }

  const params = new URLSearchParams(search);
  const rewrittenPath = params.get('__path');

  if (rewrittenPath) {
    params.delete('__path');
    const cleanSubPath = rewrittenPath.replace(/^\/+/, '');
    const remainingQuery = params.toString();
    req.url = `/api/${cleanSubPath}${remainingQuery ? `?${remainingQuery}` : ''}`;
    return;
  }

  // Fallback header check if rewritten without __path query parameter
  const originalHeader =
    (req.headers['x-vercel-original-url'] as string | undefined) ||
    (req.headers['x-forwarded-uri'] as string | undefined);
  if (originalHeader && originalHeader.startsWith('/api/')) {
    req.url = originalHeader;
  }
}

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  try {
    restoreApiUrl(req);
    app(req as Request, res as Response);
  } catch (err) {
    console.error('Vercel API invocation error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ error: 'Internal server error.' }));
    }
  }
}
