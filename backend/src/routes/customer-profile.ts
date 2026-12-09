import { NextRequest, NextResponse } from '@/http';
import { requireRole, sanitizeCustomer } from '@/lib/auth';
import { appendAuditLog, readDb, writeDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const db = readDb();
  const customer = db.customers.find((c) => c.id === auth.user.id);
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  return NextResponse.json({ profile: sanitizeCustomer(customer) });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const db = readDb();
  const customer = db.customers.find((c) => c.id === auth.user.id);
  if (!customer) {
    return NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
  }

  if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
    customer.fullName = body.fullName.trim();
  }
  if (typeof body.phone === 'string') {
    customer.phone = body.phone.trim();
  }
  if (body.communicationPrefs && typeof body.communicationPrefs === 'object') {
    customer.communicationPrefs = {
      sms: Boolean(body.communicationPrefs.sms),
      email: Boolean(body.communicationPrefs.email),
      whatsapp: Boolean(body.communicationPrefs.whatsapp),
    };
  }
  if (Array.isArray(body.wishlistProductIds)) {
    customer.wishlistProductIds = body.wishlistProductIds.filter((id: unknown) => typeof id === 'string');
  }

  appendAuditLog(db, customer.fullName, 'customer', 'UPDATE_PROFILE', 'customer', customer.id, 'Customer updated profile');
  writeDb(db);

  return NextResponse.json({ profile: sanitizeCustomer(customer) });
}
