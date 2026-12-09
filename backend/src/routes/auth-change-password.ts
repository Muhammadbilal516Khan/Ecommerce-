import { NextRequest, NextResponse } from '@/http';
import { hashPassword, requireRole, verifyPassword } from '@/lib/auth';
import { appendAuditLog, readDb, writeDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireRole(['ADMIN', 'CUSTOMER', 'WORKER']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const currentPassword = String(body.currentPassword || '');
  const newPassword = String(body.newPassword || '');

  if (!currentPassword || newPassword.length < 8) {
    return NextResponse.json(
      { error: 'Enter your current password and a new password of at least 8 characters.' },
      { status: 400 }
    );
  }

  const db = readDb();
  if (auth.user.mainRole === 'CUSTOMER') {
    const cust = db.customers.find((c) => c.id === auth.user.id);
    if (!cust || !verifyPassword(currentPassword, cust.passwordHash)) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }
    cust.passwordHash = hashPassword(newPassword);
    appendAuditLog(db, cust.fullName, 'customer', 'CHANGE_PASSWORD', 'customer', cust.id, 'Customer updated password');
    writeDb(db);
    return NextResponse.json({ ok: true });
  }

  const staff = db.staffAccounts.find((s) => s.id === auth.user.id);
  if (!staff || !verifyPassword(currentPassword, staff.passwordHash)) {
    return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
  }
  staff.passwordHash = hashPassword(newPassword);
  appendAuditLog(db, staff.fullName, staff.role, 'CHANGE_PASSWORD', 'staff', staff.id, 'Staff updated password');
  writeDb(db);
  return NextResponse.json({ ok: true });
}
