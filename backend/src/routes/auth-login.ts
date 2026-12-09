import { NextRequest, NextResponse } from '@/http';
import {
  attachSessionCookie,
  AuthenticatedUser,
  createServerSession,
  getActiveAdminSessionCount,
  mergeAndValidateCart,
  verifyPassword,
  WORKER_POSITIONS,
} from '@/lib/auth';
import { appendAuditLog, readDb, writeDb } from '@/lib/store';
import { MainRole, PersistedCartItem, WorkerPosition } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const rememberMe = Boolean(body.rememberMe);
    const loginAs = body.loginAs ? String(body.loginAs).toUpperCase() : undefined;
    const guestCart: PersistedCartItem[] = Array.isArray(body.guestCart) ? body.guestCart : [];

    if (!identifier || !password) {
      return NextResponse.json(
        { error: 'Please enter your email/username and password.' },
        { status: 400 }
      );
    }

    const db = readDb();

    // Check staffAccounts (ADMIN & WORKER)
    const staffMatch = db.staffAccounts.find(
      (s) =>
        s.email.toLowerCase() === identifier ||
        (s.username && s.username.toLowerCase() === identifier) ||
        (s.workerCode && s.workerCode.toLowerCase() === identifier)
    );

    if (staffMatch) {
      const staffMainRole: MainRole = staffMatch.role === 'admin' ? 'ADMIN' : 'WORKER';

      // If client selected a different role tab (e.g., Customer tab), reject cleanly
      if (loginAs && loginAs !== staffMainRole) {
        return NextResponse.json(
          { error: 'Invalid credentials for the selected account type.' },
          { status: 401 }
        );
      }

      if (!staffMatch.isActive) {
        return NextResponse.json(
          { error: 'This account has been deactivated. Contact an administrator.' },
          { status: 403 }
        );
      }

      if (!verifyPassword(password, staffMatch.passwordHash)) {
        return NextResponse.json({ error: 'Invalid email/username or password.' }, { status: 401 });
      }

      const position: WorkerPosition | undefined = WORKER_POSITIONS.includes(
        staffMatch.role as WorkerPosition
      )
        ? (staffMatch.role as WorkerPosition)
        : undefined;

      const user: AuthenticatedUser = {
        id: staffMatch.id,
        fullName: staffMatch.fullName,
        email: staffMatch.email,
        phone: staffMatch.phone,
        mainRole: staffMainRole,
        role: staffMatch.role,
        position,
        workerCode: staffMatch.workerCode,
        username: staffMatch.username,
        isActive: staffMatch.isActive,
      };

      const { token, expiresAt } = await createServerSession(user, rememberMe);

      const latestDb = readDb();
      appendAuditLog(
        latestDb,
        user.fullName,
        user.role,
        'USER_LOGIN',
        staffMainRole.toLowerCase(),
        user.id,
        `${user.fullName} signed in (${staffMainRole}${position ? `:${position}` : ''})`
      );
      writeDb(latestDb);

      const redirectTo = staffMainRole === 'ADMIN' ? '/admin' : '/worker';
      const hasActiveAdminSession =
        staffMainRole === 'ADMIN' ? true : getActiveAdminSessionCount(latestDb);

      const res = NextResponse.json({
        user,
        redirectTo,
        hasActiveAdminSession,
      });
      attachSessionCookie(res, token, expiresAt);
      return res;
    }

    // Check customer accounts
    const custMatch = db.customers.find(
      (c) => c.email.toLowerCase() === identifier
    );

    if (custMatch) {
      if (loginAs && loginAs !== 'CUSTOMER') {
        return NextResponse.json(
          { error: 'Invalid credentials for the selected account type.' },
          { status: 401 }
        );
      }

      if (custMatch.isActive === false) {
        return NextResponse.json(
          { error: 'Your customer account has been deactivated. Contact support.' },
          { status: 403 }
        );
      }

      if (!verifyPassword(password, custMatch.passwordHash)) {
        return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
      }

      // Merge guest cart into customer account cart on login
      const merged = mergeAndValidateCart(custMatch.cart || [], guestCart, db);
      custMatch.cart = merged.persistedCart;
      writeDb(db);

      const user: AuthenticatedUser = {
        id: custMatch.id,
        fullName: custMatch.fullName,
        email: custMatch.email,
        phone: custMatch.phone,
        mainRole: 'CUSTOMER',
        role: 'customer',
        isActive: true,
      };

      const { token, expiresAt } = await createServerSession(user, rememberMe);
      const latestDb = readDb();
      const hasActiveAdminSession = getActiveAdminSessionCount(latestDb);

      const res = NextResponse.json({
        user,
        redirectTo: '/',
        hasActiveAdminSession,
        cart: merged.items,
      });
      attachSessionCookie(res, token, expiresAt);
      return res;
    }

    return NextResponse.json({ error: 'Invalid email/username or password.' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Invalid login request.' }, { status: 400 });
  }
}
