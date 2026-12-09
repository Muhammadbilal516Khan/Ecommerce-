import { NextRequest, NextResponse } from '@/http';
import { readDb, writeDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const db = readDb();
    const isStaff = db.staffAccounts.some((s) => s.email.toLowerCase() === email);
    const isCustomer = db.customers.some((c) => c.email.toLowerCase() === email);

    if (isStaff || isCustomer) {
      if (!Array.isArray(db.passwordResetRequests)) {
        db.passwordResetRequests = [];
      }
      db.passwordResetRequests.unshift({
        id: `rst-${Date.now()}`,
        email,
        accountType: isStaff ? 'staff' : 'customer',
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      writeDb(db);
    }

    // Always return generic confirmation to avoid account enumeration
    return NextResponse.json({
      ok: true,
      message:
        'If an account exists for that email, a password reset request has been logged for administrator verification.',
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}
