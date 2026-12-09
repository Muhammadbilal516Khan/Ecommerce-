import { NextRequest, NextResponse } from '@/http';
import { mergeAndValidateCart, requireRole } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/store';
import { PersistedCartItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const guestItems: PersistedCartItem[] = Array.isArray(body.items) ? body.items : [];

  const db = readDb();
  const customer = db.customers.find((c) => c.id === auth.user.id);
  if (!customer) {
    return NextResponse.json({ error: 'Customer account not found.' }, { status: 404 });
  }

  const merged = mergeAndValidateCart(customer.cart || [], guestItems, db);
  customer.cart = merged.persistedCart;
  writeDb(db);

  return NextResponse.json({
    items: merged.items,
    subtotal: merged.subtotal,
  });
}
