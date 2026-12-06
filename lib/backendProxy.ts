import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || 'http://127.0.0.1:8000';

/**
 * Forward API requests to FastAPI with cookies/auth headers so FastAPI acts as
 * the single source of truth when running. Returns null if FastAPI is offline.
 */
export async function proxyToBackend(
  req: NextRequest,
  rawBody?: string,
): Promise<NextResponse | null> {
  try {
    const pathAndQuery = `${req.nextUrl.pathname}${req.nextUrl.search}`;
    const headers: Record<string, string> = {};
    const forwardHeaders = ['content-type', 'cookie', 'x-user-id', 'x-user-role', 'authorization'];
    for (const h of forwardHeaders) {
      const val = req.headers.get(h);
      if (val) headers[h] = val;
    }

    const method = req.method.toUpperCase();
    const res = await fetch(`${BACKEND_URL}${pathAndQuery}`, {
      method,
      headers,
      body: method === 'GET' || method === 'HEAD' ? undefined : rawBody,
      cache: 'no-store',
    });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: {
        'content-type': res.headers.get('content-type') || 'application/json',
      },
    });
  } catch {
    return null;
  }
}
