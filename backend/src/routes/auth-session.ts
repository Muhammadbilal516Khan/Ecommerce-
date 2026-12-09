import { NextResponse } from '@/http';
import { getSessionContext, mergeAndValidateCart } from '@/lib/auth';
import { readDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getSessionContext();
  let cart = undefined;

  if (ctx.user?.mainRole === 'CUSTOMER') {
    const db = readDb();
    const customer = db.customers.find((c) => c.id === ctx.user!.id);
    if (customer) {
      const merged = mergeAndValidateCart(customer.cart || [], [], db);
      cart = merged.items;
    }
  }

  return NextResponse.json({
    user: ctx.user,
    hasActiveAdminSession: ctx.hasActiveAdminSession,
    cart,
  });
}
