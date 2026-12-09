/**
 * Lightweight Express HTTP adapter used by OmniMart backend route handlers.
 * Provides per-request cookie access via AsyncLocalStorage and a uniform
 * ApiRequest / ApiResponse interface with zero Next.js dependency.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Request, Response, NextFunction, RequestHandler } from 'express';

export interface CookieSetOptions {
  httpOnly?: boolean;
  sameSite?: 'lax' | 'strict' | 'none';
  secure?: boolean;
  path?: string;
  expires?: Date;
  maxAge?: number;
}

interface PendingCookie {
  name: string;
  value: string;
  options: CookieSetOptions;
}

interface RequestStore {
  cookies: Record<string, string>;
}

const requestStorage = new AsyncLocalStorage<RequestStore>();

/** Express middleware that binds parsed cookies to AsyncLocalStorage. */
export function requestContextMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const cookies: Record<string, string> = {};
  if (req.cookies && typeof req.cookies === 'object') {
    for (const [k, v] of Object.entries(req.cookies)) {
      if (typeof v === 'string') cookies[k] = v;
    }
  }
  requestStorage.run({ cookies }, () => next());
}

/** Async cookie reader (mirrors cookies() from server handlers). */
export async function cookies(): Promise<{
  get: (name: string) => { name: string; value: string } | undefined;
}> {
  const store = requestStorage.getStore();
  const map = store?.cookies ?? {};
  return {
    get(name: string) {
      const val = map[name];
      return val !== undefined ? { name, value: val } : undefined;
    },
  };
}

export class ApiRequest {
  public readonly nextUrl: URL;
  public readonly url: string;
  public readonly headers: Headers;
  public readonly raw: Request;

  constructor(req: Request) {
    this.raw = req;
    const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
    const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:4000';
    this.nextUrl = new URL(req.originalUrl || req.url || '/', `${proto}://${host}`);
    this.url = this.nextUrl.toString();
    const h = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') h.set(k, v);
      else if (Array.isArray(v)) h.set(k, v.join(', '));
    }
    this.headers = h;
  }

  get cookies() {
    const rawCookies = (this.raw.cookies || {}) as Record<string, string>;
    return {
      get: (name: string) => {
        const val = rawCookies[name];
        return val !== undefined ? { name, value: val } : undefined;
      },
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async json<T = any>(): Promise<T> {
    if (this.raw.body !== undefined && this.raw.body !== null) {
      return this.raw.body as T;
    }
    return {} as T;
  }
}

export class ApiResponse {
  public readonly status: number;
  public readonly body: unknown;
  private readonly pendingCookies: PendingCookie[] = [];
  private readonly extraHeaders: Record<string, string> = {};

  constructor(body: unknown, status = 200, headers?: Record<string, string>) {
    this.body = body;
    this.status = status;
    if (headers) Object.assign(this.extraHeaders, headers);
  }

  static json(body: unknown, init?: { status?: number; headers?: Record<string, string> }): ApiResponse {
    return new ApiResponse(body, init?.status ?? 200, init?.headers);
  }

  get cookies() {
    return {
      set: (name: string, value: string, options: CookieSetOptions = {}) => {
        this.pendingCookies.push({ name, value, options });
      },
    };
  }

  sendTo(res: Response): void {
    for (const [k, v] of Object.entries(this.extraHeaders)) {
      res.setHeader(k, v);
    }
    for (const c of this.pendingCookies) {
      res.cookie(c.name, c.value, {
        httpOnly: c.options.httpOnly,
        sameSite: c.options.sameSite,
        secure: c.options.secure,
        path: c.options.path ?? '/',
        expires: c.options.expires,
        // Express maxAge is in milliseconds; cookie options maxAge in seconds
        maxAge: c.options.maxAge !== undefined ? c.options.maxAge * 1000 : undefined,
      });
    }
    res.status(this.status).json(this.body);
  }
}

// Aliases so ported route handlers remain clean and familiar
export type NextRequest = ApiRequest;
export const NextResponse = ApiResponse;
export type NextResponse = ApiResponse;

type RouteFn = (
  req: ApiRequest,
  context: { params: Promise<Record<string, string>> }
) => Promise<ApiResponse> | ApiResponse;

/** Wraps a route handler function as an Express RequestHandler. */
export function wrapRoute(handler: RouteFn): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const apiReq = new ApiRequest(req);
      const params = Promise.resolve({ ...(req.params || {}) } as Record<string, string>);
      const result = await handler(apiReq, { params });
      if (result instanceof ApiResponse) {
        result.sendTo(res);
      } else if (!res.headersSent) {
        res.status(200).json(result ?? {});
      }
    } catch (err) {
      next(err);
    }
  };
}
