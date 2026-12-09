import { NextRequest, NextResponse } from '@/http';
import { requireRole } from '@/lib/auth';
import { readDb, writeDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const db = readDb();
  const myOrderIds = new Set(
    db.orders.filter((o) => o.customerId === auth.user.id).map((o) => o.id)
  );
  const returns = db.returnRequests.filter(
    (r) => r.customerId === auth.user.id || myOrderIds.has(r.orderId)
  );

  return NextResponse.json({ returnRequests: returns });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const orderNumber = String(body.orderNumber || '').trim();
  const reason = String(body.reason || '').trim();
  const requestType = body.requestType;

  if (!orderNumber || !reason) {
    return NextResponse.json({ error: 'Order number and reason are required.' }, { status: 400 });
  }

  const db = readDb();
  const order = db.orders.find(
    (o) =>
      o.orderNumber.toLowerCase() === orderNumber.toLowerCase() &&
      o.customerId === auth.user.id
  );
  if (!order) {
    return NextResponse.json({ error: 'Order not found for your account.' }, { status: 404 });
  }

  const reqEntry = {
    id: `ret-${Date.now()}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    orderItemId: typeof body.orderItemId === 'string' ? body.orderItemId : undefined,
    customerId: auth.user.id,
    itemName: String(body.itemName || 'Full Order'),
    customerName: auth.user.fullName,
    requestType: ['return', 'exchange', 'refund'].includes(requestType) ? requestType : 'return',
    reason,
    decision: 'pending' as const,
    returnToSellableInventory: false,
    refundAmount: 0,
    createdAt: new Date().toISOString(),
  };

  db.returnRequests.unshift(reqEntry);
  writeDb(db);

  return NextResponse.json({ returnRequest: reqEntry }, { status: 201 });
}
