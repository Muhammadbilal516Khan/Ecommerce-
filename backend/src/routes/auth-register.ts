import { NextRequest, NextResponse } from '@/http';
import {
  attachSessionCookie,
  AuthenticatedUser,
  createServerSession,
  getActiveAdminSessionCount,
  hashPassword,
  mergeAndValidateCart,
} from '@/lib/auth';
import { appendAuditLog, readDb, writeDb } from '@/lib/store';
import { CustomerAccount, PersistedCartItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const guestCart: PersistedCartItem[] = Array.isArray(body.guestCart) ? body.guestCart : [];

    if (!fullName || fullName.length < 2) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long.' },
        { status: 400 }
      );
    }

    const db = readDb();

    // Prevent collisions across both customers and staff emails
    const existsInCustomers = db.customers.some((c) => c.email.toLowerCase() === email);
    const existsInStaff = db.staffAccounts.some((s) => s.email.toLowerCase() === email);
    if (existsInCustomers || existsInStaff) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    // Security: public registration ALWAYS creates CUSTOMER role only.
    const merged = mergeAndValidateCart([], guestCart, db);
    const now = new Date().toISOString();
    const customerId = `cust-${Date.now()}`;

    const newCustomer: CustomerAccount = {
      id: customerId,
      fullName,
      email,
      phone: phone || '',
      mainRole: 'CUSTOMER',
      isActive: true,
      passwordHash: hashPassword(password),
      cart: merged.persistedCart,
      communicationPrefs: { sms: true, email: true, whatsapp: true },
      addresses: [],
      wishlistProductIds: [],
      createdAt: now,
    };

    db.customers.push(newCustomer);
    appendAuditLog(
      db,
      fullName,
      'customer',
      'CUSTOMER_REGISTER',
      'customer',
      customerId,
      `Customer registered: ${email}`
    );
    writeDb(db);

    const user: AuthenticatedUser = {
      id: customerId,
      fullName,
      email,
      phone: phone || '',
      mainRole: 'CUSTOMER',
      role: 'customer',
      isActive: true,
    };

    const { token, expiresAt } = await createServerSession(user, true);
    const latestDb = readDb();
    const hasActiveAdminSession = getActiveAdminSessionCount(latestDb);

    const res = NextResponse.json(
      {
        user,
        redirectTo: '/',
        hasActiveAdminSession,
        cart: merged.items,
      },
      { status: 201 }
    );
    attachSessionCookie(res, token, expiresAt);
    return res;
  } catch {
    return NextResponse.json({ error: 'Could not create account.' }, { status: 400 });
  }
}
