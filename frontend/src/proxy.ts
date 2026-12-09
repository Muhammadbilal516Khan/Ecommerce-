/**
 * OmniMart frontend request proxy — authentication & role routing.
 *
 * - /api/* requests are passed through to Next.js rewrites -> standalone Express backend.
 * - Page requests validate the session cookie against the backend (/api/auth/session).
 * - Public pages: Home Page (/) and auth pages (/login, /register, /forgot-password).
 * - Every other page redirects unauthenticated visitors to /login.
 */
import { NextRequest, NextResponse } from 'next/server';
import { fetchBackendSession, SESSION_COOKIE_NAME } from '@/lib/backend-session';
import type { MainRole } from '@/lib/types';

const PUBLIC_PAGES = ['/login', '/register', '/forgot-password'];

function matchesPath(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

function isSafeRedirect(target: string | null): target is string {
  return Boolean(target && target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\'));
}

function homeFor(role: MainRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'WORKER') return '/worker';
  return '/';
}

function roleRedirect(role: MainRole, pathname: string): string | null {
  const isAdminArea = matchesPath(pathname, '/admin');
  const isWorkerArea = matchesPath(pathname, '/worker');

  if (role === 'WORKER') {
    return isWorkerArea ? null : '/worker';
  }
  if (role === 'ADMIN') {
    if (pathname === '/') return '/admin';
    if (isWorkerArea || matchesPath(pathname, '/account') || matchesPath(pathname, '/checkout')) {
      return '/admin';
    }
    return null;
  }
  if (isAdminArea || isWorkerArea) return '/';
  return null;
}

function postLoginDestination(role: MainRole, redirectParam: string | null): string {
  if (isSafeRedirect(redirectParam)) {
    const target = new URL(redirectParam, 'http://local');
    if (!roleRedirect(role, target.pathname) && !PUBLIC_PAGES.some((p) => matchesPath(target.pathname, p))) {
      return redirectParam;
    }
  }
  return homeFor(role);
}

function noStore(res: NextResponse): NextResponse {
  res.headers.set('Cache-Control', 'private, no-cache, no-store, must-revalidate');
  return res;
}

export async function proxy(req: NextRequest) {
  const { pathname, search, searchParams } = req.nextUrl;

  // Let Next.js rewrites forward /api/* straight to the standalone Express backend
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  const rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = rawToken
    ? (await fetchBackendSession(req.headers.get('cookie'))).user
    : null;

  // ── Public auth pages ───────────────────────────────────────────────────────
  if (PUBLIC_PAGES.some((p) => matchesPath(pathname, p))) {
    if (session) {
      const dest = postLoginDestination(session.mainRole, searchParams.get('redirect'));
      return NextResponse.redirect(new URL(dest, req.url));
    }
    const res = noStore(NextResponse.next());
    if (rawToken) res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  // ── Public Home Page (/) ────────────────────────────────────────────────────
  if (pathname === '/' && !session) {
    const res = noStore(NextResponse.next());
    if (rawToken) res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  // ── Everything else requires a live session ────────────────────────────────
  if (!session) {
    const loginUrl = new URL('/login', req.url);
    if (matchesPath(pathname, '/admin')) loginUrl.searchParams.set('role', 'admin');
    else if (matchesPath(pathname, '/worker')) loginUrl.searchParams.set('role', 'worker');
    if (pathname !== '/' || search) {
      loginUrl.searchParams.set('redirect', `${pathname}${search}`);
    }
    const res = NextResponse.redirect(loginUrl);
    if (rawToken) res.cookies.delete(SESSION_COOKIE_NAME);
    return noStore(res);
  }

  const dest = roleRedirect(session.mainRole, pathname);
  if (dest) {
    return NextResponse.redirect(new URL(dest, req.url));
  }

  return noStore(NextResponse.next());
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|images/|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml|woff2?)$).*)',
  ],
};
