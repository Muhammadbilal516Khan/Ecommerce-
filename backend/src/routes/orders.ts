import { NextRequest, NextResponse } from '@/http';
import { requireRole } from '@/lib/auth';
import { placeOrderAtomic, readDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireRole(['ADMIN', 'CUSTOMER', 'WORKER']);
  if (!auth.ok) return auth.response;

  const db = readDb();
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get('orderNumber');
  const user = auth.user;

  if (orderNumber) {
    const order = db.orders.find(
      (o) => o.orderNumber.toLowerCase() === orderNumber.trim().toLowerCase()
    );
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (user.mainRole === 'ADMIN') {
      return NextResponse.json({ order });
    }
    if (user.mainRole === 'CUSTOMER') {
      if (order.customerId !== user.id) {
        return NextResponse.json({ error: 'Forbidden: you can only view your own orders.' }, { status: 403 });
      }
      return NextResponse.json({ order });
    }
    // WORKER: verify assignment or support ticket link
    const allowed =
      (user.position === 'order_worker' && order.assignedOrderWorkerId === user.id) ||
      (user.position === 'picker_packer' && order.assignedPickerId === user.id) ||
      (user.position === 'delivery_worker' && order.assignedDeliveryWorkerId === user.id) ||
      (user.position === 'support_worker' &&
        db.supportTickets.some(
          (t) =>
            t.assignedSupportWorkerId === user.id &&
            t.orderNumber?.toLowerCase() === order.orderNumber.toLowerCase()
        ));
    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden: order is not assigned to you.' }, { status: 403 });
    }
    return NextResponse.json({
      order: user.position === 'delivery_worker' ? { ...order, customerEmail: undefined } : order,
    });
  }

  if (user.mainRole === 'ADMIN') {
    return NextResponse.json({ orders: db.orders });
  }

  if (user.mainRole === 'CUSTOMER') {
    const ownOrders = db.orders.filter((o) => o.customerId === user.id);
    return NextResponse.json({ orders: ownOrders });
  }

  // WORKER scoped list
  if (user.position === 'order_worker') {
    const filtered = db.orders.filter((o) => o.assignedOrderWorkerId === user.id);
    return NextResponse.json({ orders: filtered });
  }

  if (user.position === 'picker_packer') {
    const filtered = db.orders.filter(
      (o) =>
        o.assignedPickerId === user.id &&
        ['confirmed', 'picking', 'packed'].includes(o.orderStatus)
    );
    return NextResponse.json({ orders: filtered });
  }

  if (user.position === 'delivery_worker') {
    const filtered = db.orders.filter(
      (o) =>
        o.assignedDeliveryWorkerId === user.id &&
        ['packed', 'shipped', 'delivered', 'failed'].includes(o.orderStatus)
    );
    return NextResponse.json({
      orders: filtered.map((o) => ({
        ...o,
        customerEmail: undefined,
      })),
    });
  }

  if (user.position === 'support_worker') {
    const ticketOrderNums = new Set(
      db.supportTickets
        .filter((t) => t.assignedSupportWorkerId === user.id && t.orderNumber)
        .map((t) => t.orderNumber!.toLowerCase())
    );
    const filtered = db.orders.filter((o) => ticketOrderNums.has(o.orderNumber.toLowerCase()));
    return NextResponse.json({ orders: filtered });
  }

  return NextResponse.json({ orders: [] });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(['CUSTOMER']);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const result = placeOrderAtomic({
      ...body,
      customerId: auth.user.id,
      customerName: String(body.customerName || auth.user.fullName).trim(),
      customerEmail: String(body.customerEmail || auth.user.email).trim(),
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ order: result.order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid checkout payload' },
      { status: 400 }
    );
  }
}
