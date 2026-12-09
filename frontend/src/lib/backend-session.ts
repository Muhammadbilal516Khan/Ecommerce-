/**
 * Server-side session lookup against the standalone OmniMart Express backend.
 * Keeps the frontend completely decoupled from the backend database & filesystem.
 */
import type { MainRole, UserRole, WorkerPosition } from '@/lib/types';

export const SESSION_COOKIE_NAME = 'omnimart_session';

export interface BackendAuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  mainRole: MainRole;
  role: UserRole;
  position?: WorkerPosition;
  workerCode?: string;
  username?: string;
  isActive: boolean;
}

export interface BackendSessionResult {
  user: BackendAuthUser | null;
  hasActiveAdminSession: boolean;
}

export function getBackendBaseUrl(): string {
  return (process.env.BACKEND_URL || 'http://localhost:4000').replace(/\/+$/, '');
}

export async function fetchBackendSession(cookieHeader?: string | null): Promise<BackendSessionResult> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/auth/session`, {
      method: 'GET',
      headers: cookieHeader ? { cookie: cookieHeader } : {},
      cache: 'no-store',
    });
    if (!res.ok) {
      return { user: null, hasActiveAdminSession: false };
    }
    const json = (await res.json()) as {
      user?: BackendAuthUser | null;
      hasActiveAdminSession?: boolean;
    };
    return {
      user: json.user ?? null,
      hasActiveAdminSession: Boolean(json.hasActiveAdminSession),
    };
  } catch {
    return { user: null, hasActiveAdminSession: false };
  }
}
