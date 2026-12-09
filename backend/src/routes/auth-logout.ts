import { cookies } from '@/http';
import { NextResponse } from '@/http';
import {
  clearSessionCookie,
  destroySessionByToken,
  getActiveAdminSessionCount,
} from '@/lib/auth';
import { SESSION_COOKIE_NAME } from '@/lib/auth-token';
import { appendAuditLog, readDb, writeDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await destroySessionByToken(rawToken);

  const db = readDb();
  if (user && (user.mainRole === 'ADMIN' || user.mainRole === 'WORKER')) {
    appendAuditLog(
      db,
      user.fullName,
      user.role,
      'USER_LOGOUT',
      user.mainRole.toLowerCase(),
      user.id,
      `${user.fullName} signed out`
    );
    writeDb(db);
  }

  const hasActiveAdminSession = getActiveAdminSessionCount(db);
  const res = NextResponse.json({
    ok: true,
    hasActiveAdminSession,
  });
  clearSessionCookie(res);
  return res;
}
