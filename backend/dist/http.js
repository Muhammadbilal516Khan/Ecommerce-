"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NextResponse = exports.ApiResponse = exports.ApiRequest = void 0;
exports.requestContextMiddleware = requestContextMiddleware;
exports.cookies = cookies;
exports.wrapRoute = wrapRoute;
/**
 * Lightweight Express HTTP adapter used by OmniMart backend route handlers.
 * Provides per-request cookie access via AsyncLocalStorage and a uniform
 * ApiRequest / ApiResponse interface with zero Next.js dependency.
 */
const node_async_hooks_1 = require("node:async_hooks");
const requestStorage = new node_async_hooks_1.AsyncLocalStorage();
/** Express middleware that binds parsed cookies to AsyncLocalStorage. */
function requestContextMiddleware(req, _res, next) {
    const cookies = {};
    if (req.cookies && typeof req.cookies === 'object') {
        for (const [k, v] of Object.entries(req.cookies)) {
            if (typeof v === 'string')
                cookies[k] = v;
        }
    }
    requestStorage.run({ cookies }, () => next());
}
/** Async cookie reader (mirrors cookies() from server handlers). */
async function cookies() {
    const store = requestStorage.getStore();
    const map = store?.cookies ?? {};
    return {
        get(name) {
            const val = map[name];
            return val !== undefined ? { name, value: val } : undefined;
        },
    };
}
class ApiRequest {
    nextUrl;
    url;
    headers;
    raw;
    constructor(req) {
        this.raw = req;
        const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
        const host = req.headers['x-forwarded-host'] || req.get('host') || 'localhost:4000';
        this.nextUrl = new URL(req.originalUrl || req.url || '/', `${proto}://${host}`);
        this.url = this.nextUrl.toString();
        const h = new Headers();
        for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string')
                h.set(k, v);
            else if (Array.isArray(v))
                h.set(k, v.join(', '));
        }
        this.headers = h;
    }
    get cookies() {
        const rawCookies = (this.raw.cookies || {});
        return {
            get: (name) => {
                const val = rawCookies[name];
                return val !== undefined ? { name, value: val } : undefined;
            },
        };
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async json() {
        if (this.raw.body !== undefined && this.raw.body !== null) {
            return this.raw.body;
        }
        return {};
    }
}
exports.ApiRequest = ApiRequest;
class ApiResponse {
    status;
    body;
    pendingCookies = [];
    extraHeaders = {};
    constructor(body, status = 200, headers) {
        this.body = body;
        this.status = status;
        if (headers)
            Object.assign(this.extraHeaders, headers);
    }
    static json(body, init) {
        return new ApiResponse(body, init?.status ?? 200, init?.headers);
    }
    get cookies() {
        return {
            set: (name, value, options = {}) => {
                this.pendingCookies.push({ name, value, options });
            },
        };
    }
    sendTo(res) {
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
exports.ApiResponse = ApiResponse;
exports.NextResponse = ApiResponse;
/** Wraps a route handler function as an Express RequestHandler. */
function wrapRoute(handler) {
    return async (req, res, next) => {
        try {
            const apiReq = new ApiRequest(req);
            const params = Promise.resolve({ ...(req.params || {}) });
            const result = await handler(apiReq, { params });
            if (result instanceof ApiResponse) {
                result.sendTo(res);
            }
            else if (!res.headersSent) {
                res.status(200).json(result ?? {});
            }
        }
        catch (err) {
            next(err);
        }
    };
}
