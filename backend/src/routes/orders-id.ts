import { NextRequest, NextResponse } from '@/http';
import { requireRole } from '@/lib/auth';
import {
  appendAuditLog,
  readDb,
  transitionOrderStatus,
  updatePickingItem,
  writeDb,
} from '@/lib/store';
import { OrderStatus, PickingItemStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(['ADMIN', 'CUSTOMER', 'WORKER']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const db = readDb();
  const order = db.orders.find(
    (o) => o.id === id || o.orderNumber.toLowerCase() === id.toLowerCase()
  );
  if (!order) {
    return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  }

  const user = auth.user;
  if (user.mainRole === 'CUSTOMER' && order.customerId !== user.id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (user.mainRole === 'WORKER') {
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
      return NextResponse.json({ error: 'Forbidden: order not assigned to you.' }, { status: 403 });
    }
  }

  return NextResponse.json({
    order: user.position === 'delivery_worker' ? { ...order, customerEmail: undefined } : order,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(['ADMIN', 'CUSTOMER', 'WORKER']);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const user = auth.user;
  const actorName = user.fullName;
  const actorRole = user.role;

  const db = readDb();
  const order = db.orders.find((o) => o.id === id || o.orderNumber === id);
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });

  if (action === 'transition_status') {
    const nextStatus = body.status as OrderStatus;
    const note = (body.note as string) || `Updated status to ${nextStatus}`;
    const internalNote = body.internalNote as string | undefined;

    if (user.mainRole === 'CUSTOMER') {
      if (order.customerId !== user.id) {
        return NextResponse.json({ error: 'Forbidden: cannot modify another customer order.' }, { status: 403 });
      }
      if (nextStatus !== 'cancelled') {
        return NextResponse.json({ error: 'Customers can only cancel orders.' }, { status: 403 });
      }
      const allowedStages: OrderStatus[] =
        db.settings.cancellationAllowedUntilStage === 'confirmed'
          ? ['new', 'confirmed']
          : ['new'];
      if (!allowedStages.includes(order.orderStatus)) {
        return NextResponse.json(
          { error: `Cancellation is only allowed while order is in ${allowedStages.join(' or ')} stage.` },
          { status: 400 }
        );
      }
    } else if (user.mainRole === 'WORKER') {
      if (user.position !== 'order_worker' || order.assignedOrderWorkerId !== user.id) {
        return NextResponse.json(
          { error: 'Forbidden: only the assigned Order Worker can update order processing status.' },
          { status: 403 }
        );
      }
      if (!['confirmed', 'picking'].includes(nextStatus)) {
        return NextResponse.json(
          { error: 'Order Workers can only transition orders to confirmed or picking.' },
          { status: 403 }
        );
      }
    }

    const res = transitionOrderStatus(order.id, nextStatus, actorName, actorRole, note, internalNote);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({ order: res.order });
  }

  if (action === 'update_picking_item') {
    if (
      user.mainRole !== 'ADMIN' &&
      !(user.mainRole === 'WORKER' && user.position === 'picker_packer' && order.assignedPickerId === user.id)
    ) {
      return NextResponse.json(
        { error: 'Forbidden: only the assigned Picker/Packer or Admin can update picking items.' },
        { status: 403 }
      );
    }
    const res = updatePickingItem(
      order.id,
      body.itemId as string,
      body.pickingStatus as PickingItemStatus,
      body.pickingNote as string | undefined,
      actorName
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({ order: res.order });
  }

  if (action === 'pack_order') {
    if (
      user.mainRole !== 'ADMIN' &&
      !(user.mainRole === 'WORKER' && user.position === 'picker_packer' && order.assignedPickerId === user.id)
    ) {
      return NextResponse.json(
        { error: 'Forbidden: only the assigned Picker/Packer or Admin can pack this order.' },
        { status: 403 }
      );
    }
    const parcelCount = Number(body.parcelCount || 1);
    const specialHandlingNotes = body.specialHandlingNotes as string | undefined;
    order.shipments.forEach((s) => {
      s.parcelCount = parcelCount;
      if (specialHandlingNotes) s.specialHandlingNotes = specialHandlingNotes;
    });
    writeDb(db);
    const res = transitionOrderStatus(
      order.id,
      'packed',
      actorName,
      user.mainRole === 'ADMIN' ? 'admin' : 'picker_packer',
      `Parcel packed (${parcelCount} parcel${parcelCount > 1 ? 's' : ''}).`,
      specialHandlingNotes
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({ order: res.order });
  }

  if (action === 'delivery_update') {
    if (
      user.mainRole !== 'ADMIN' &&
      !(user.mainRole === 'WORKER' && user.position === 'delivery_worker' && order.assignedDeliveryWorkerId === user.id)
    ) {
      return NextResponse.json(
        { error: 'Forbidden: only the assigned Delivery Worker or Admin can update delivery status.' },
        { status: 403 }
      );
    }
    const status = body.status as OrderStatus;
    if (!['shipped', 'delivered', 'failed'].includes(status)) {
      return NextResponse.json(
        { error: 'Delivery status must be shipped, delivered, or failed.' },
        { status: 400 }
      );
    }

    const failedReason = body.failedReason as string | undefined;
    const followUpNote = body.followUpNote as string | undefined;
    const trackingRef = body.trackingRef as string | undefined;
    const collectedCod = body.collectedCod !== undefined ? Number(body.collectedCod) : undefined;
    const handedOverCod = body.handedOverCod !== undefined ? Number(body.handedOverCod) : undefined;

    order.shipments.forEach((s) => {
      if (trackingRef) s.trackingRef = trackingRef;
      if (failedReason) s.failedReason = failedReason;
      if (followUpNote) s.followUpNote = followUpNote;
    });

    if (order.codCollection) {
      if (collectedCod !== undefined) order.codCollection.collectedAmount = collectedCod;
      if (handedOverCod !== undefined) {
        order.codCollection.handedOverAmount = handedOverCod;
        order.codCollection.handedOverAt = new Date().toISOString();
      }
      if (status === 'delivered' && collectedCod && collectedCod >= order.codCollection.expectedAmount) {
        order.paymentStatus = 'paid';
      }
    }

    writeDb(db);
    const res = transitionOrderStatus(
      order.id,
      status,
      actorName,
      actorRole,
      failedReason ? `Delivery failed: ${failedReason}` : `Delivery updated to ${status}`,
      followUpNote
    );
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
    return NextResponse.json({ order: res.order });
  }

  if (action === 'assign_workers') {
    if (user.mainRole !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Admin only.' }, { status: 403 });
    }
    if ('assignedOrderWorkerId' in body) {
      order.assignedOrderWorkerId = body.assignedOrderWorkerId || undefined;
    }
    if ('assignedPickerId' in body) {
      order.assignedPickerId = body.assignedPickerId || undefined;
    }
    if ('assignedDeliveryWorkerId' in body) {
      order.assignedDeliveryWorkerId = body.assignedDeliveryWorkerId || undefined;
    }
    order.updatedAt = new Date().toISOString();
    appendAuditLog(
      db,
      actorName,
      actorRole,
      'ASSIGN_WORKERS',
      'order',
      order.orderNumber,
      `Order worker=${order.assignedOrderWorkerId || 'none'}, Picker=${order.assignedPickerId || 'none'}, Delivery=${order.assignedDeliveryWorkerId || 'none'}`
    );
    writeDb(db);
    return NextResponse.json({ order });
  }

  if (action === 'reconcile_cod') {
    if (user.mainRole !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden: Admin only.' }, { status: 403 });
    }
    if (!order.codCollection) {
      return NextResponse.json({ error: 'Order has no COD collection record.' }, { status: 400 });
    }
    order.codCollection.handedOverAmount = Number(body.handedOverAmount ?? order.codCollection.collectedAmount);
    order.codCollection.handedOverAt = new Date().toISOString();
    order.codCollection.reconciledBy = actorName;
    order.codCollection.notes = body.notes || 'COD reconciled by Admin';
    if (order.codCollection.handedOverAmount >= order.codCollection.expectedAmount) {
      order.paymentStatus = 'paid';
    }
    appendAuditLog(
      db,
      actorName,
      actorRole,
      'COD_RECONCILED',
      'order',
      order.orderNumber,
      `Handed over ${order.codCollection.handedOverAmount}`
    );
    writeDb(db);
    return NextResponse.json({ order });
  }

  return NextResponse.json({ error: 'Unknown order action' }, { status: 400 });
}
