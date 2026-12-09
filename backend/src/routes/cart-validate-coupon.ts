import { NextRequest, NextResponse } from '@/http';
import { validateCouponForCart } from '@/lib/store';
import { requireRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;
  try {
    const body = await req.json();
    const code = String(body.code || '');
    const items = Array.isArray(body.items) ? body.items : [];
    const result = validateCouponForCart(code, items);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({
      valid: true,
      code: result.code,
      discountAmount: result.discountAmount,
      subtotal: result.subtotal,
      eligibleSubtotal: result.eligibleSubtotal,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid coupon request.' }, { status: 400 });
  }
}
