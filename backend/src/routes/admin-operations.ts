import { NextRequest, NextResponse } from '@/http';
import {
  hashPassword,
  requireRole,
  revokeUserSessions,
  sanitizeCustomer,
  sanitizeStaff,
  WORKER_POSITIONS,
} from '@/lib/auth';
import { appendAuditLog, readDb, transitionOrderStatus, writeDb } from '@/lib/store';
import { getProductImageMapping, productWithMappedImages, readProductImageMap } from '@/lib/product-image-map';
import { StaffAccount, UserRole, WorkerPosition } from '@/lib/types';

export const dynamic = 'force-dynamic';

function computeWorkerMetrics(staff: StaffAccount, db: ReturnType<typeof readDb>) {
  const pos = staff.position || staff.role;
  if (pos === 'order_worker') {
    const mine = db.orders.filter((o) => o.assignedOrderWorkerId === staff.id);
    const pendingTasks = mine.filter((o) => ['new', 'confirmed'].includes(o.orderStatus)).length;
    const completedTasks = mine.filter((o) =>
      ['picking', 'packed', 'shipped', 'delivered'].includes(o.orderStatus)
    ).length;
    return { pendingTasks, completedTasks, totalAssigned: mine.length };
  }
  if (pos === 'picker_packer') {
    const mine = db.orders.filter((o) => o.assignedPickerId === staff.id);
    const pendingTasks = mine.filter((o) => ['confirmed', 'picking'].includes(o.orderStatus)).length;
    const completedTasks = mine.filter((o) =>
      ['packed', 'shipped', 'delivered'].includes(o.orderStatus)
    ).length;
    return { pendingTasks, completedTasks, totalAssigned: mine.length };
  }
  if (pos === 'delivery_worker') {
    const mine = db.orders.filter((o) => o.assignedDeliveryWorkerId === staff.id);
    const pendingTasks = mine.filter((o) => ['packed', 'shipped'].includes(o.orderStatus)).length;
    const completedTasks = mine.filter((o) => o.orderStatus === 'delivered').length;
    return { pendingTasks, completedTasks, totalAssigned: mine.length };
  }
  if (pos === 'support_worker') {
    const mine = db.supportTickets.filter((t) => t.assignedSupportWorkerId === staff.id);
    const pendingTasks = mine.filter((t) => t.status !== 'resolved').length;
    const completedTasks = mine.filter((t) => t.status === 'resolved').length;
    return { pendingTasks, completedTasks, totalAssigned: mine.length };
  }
  return { pendingTasks: 0, completedTasks: 0, totalAssigned: 0 };
}

export async function GET() {
  const auth = await requireRole(['ADMIN']);
  if (!auth.ok) return auth.response;

  const db = readDb();

  const staffWithMetrics = db.staffAccounts.map((st) => ({
    ...sanitizeStaff(st),
    metrics: computeWorkerMetrics(st, db),
  }));

  const customersWithStats = db.customers.map((cust) => {
    const custOrders = db.orders.filter((o) => o.customerId === cust.id);
    const totalSpent = custOrders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return {
      ...sanitizeCustomer(cust),
      orderCount: custOrders.length,
      totalSpent,
    };
  });

  const imageMap = readProductImageMap();
  const mappedProducts = db.products.map((p) =>
    productWithMappedImages(p, getProductImageMapping(imageMap, p))
  );

  return NextResponse.json({
    orders: db.orders,
    products: mappedProducts,
    departments: db.departments,
    categories: db.categories,
    deliveryZones: db.deliveryZones,
    deliverySlots: db.deliverySlots,
    coupons: db.coupons,
    staffAccounts: staffWithMetrics,
    customers: customersWithStats,
    returnRequests: db.returnRequests,
    supportTickets: db.supportTickets,
    notifications: db.notifications,
    auditLogs: db.auditLogs,
    inventoryAdjustments: db.inventoryAdjustments,
    passwordResetRequests: db.passwordResetRequests || [],
    settings: db.settings,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(['ADMIN']);
  if (!auth.ok) return auth.response;

  const body = await req.json().catch(() => ({}));
  const db = readDb();
  const actorName = auth.user.fullName;
  const actorRole: UserRole = 'admin';

  if (body.action === 'review_return') {
    const reqItem = db.returnRequests.find((r) => r.id === body.returnId);
    if (!reqItem) return NextResponse.json({ error: 'Return request not found' }, { status: 404 });

    reqItem.decision = body.decision;
    reqItem.decisionReason = body.decisionReason;
    reqItem.returnToSellableInventory = Boolean(body.returnToSellableInventory);
    reqItem.refundAmount = Number(body.refundAmount || 0);
    reqItem.refundMethod = body.refundMethod || 'Original Payment Method';
    reqItem.refundDate = body.decision === 'approved' ? new Date().toISOString() : undefined;
    reqItem.handledBy = actorName;

    const order = db.orders.find((o) => o.id === reqItem.orderId);
    if (order && body.decision === 'approved') {
      if (reqItem.returnToSellableInventory && reqItem.orderItemId) {
        const orderItem = order.items.find((i) => i.id === reqItem.orderItemId);
        if (orderItem) {
          const prod = db.products.find((p) => p.id === orderItem.productId);
          const variant = prod?.variants.find((v) => v.id === orderItem.variantId);
          if (variant) {
            variant.stockQty += orderItem.quantity;
            variant.status = 'active';
          }
        }
      }
      if (reqItem.refundAmount > 0) {
        order.paymentStatus =
          reqItem.refundAmount >= order.totalAmount ? 'refunded' : 'partially_refunded';
      }
      writeDb(db);
      if (reqItem.requestType === 'return' || reqItem.requestType === 'cancellation') {
        transitionOrderStatus(
          order.id,
          reqItem.requestType === 'cancellation' ? 'cancelled' : 'returned',
          actorName,
          actorRole,
          `Approved ${reqItem.requestType}: ${body.decisionReason || reqItem.reason}`
        );
      }
    }

    const latestDb = readDb();
    appendAuditLog(
      latestDb,
      actorName,
      actorRole,
      'RETURN_DECISION',
      'return_request',
      reqItem.id,
      `${reqItem.orderNumber} ${reqItem.requestType} -> ${reqItem.decision} (Refund: ${reqItem.refundAmount})`
    );
    writeDb(latestDb);
    return NextResponse.json({ returnRequest: reqItem });
  }

  if (body.action === 'create_staff') {
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const role = String(body.role || 'picker_packer') as UserRole;
    const password = String(body.password || '');
    const username = String(body.username || email.split('@')[0] || '').trim().toLowerCase();

    if (!fullName || !email || !phone) {
      return NextResponse.json({ error: 'Name, email, and phone are required.' }, { status: 400 });
    }
    if (!password || password.length < 8) {
      return NextResponse.json(
        { error: 'Initial password must be at least 8 characters.' },
        { status: 400 }
      );
    }
    if (!['admin', ...WORKER_POSITIONS].includes(role)) {
      return NextResponse.json({ error: 'Invalid staff role/position.' }, { status: 400 });
    }
    if (
      db.staffAccounts.some(
        (s) => s.email.toLowerCase() === email || (s.username && s.username.toLowerCase() === username)
      ) ||
      db.customers.some((c) => c.email.toLowerCase() === email)
    ) {
      return NextResponse.json({ error: 'Email or username already exists.' }, { status: 409 });
    }

    const workerCount = db.staffAccounts.filter((s) => s.role !== 'admin').length;
    const workerCode =
      role === 'admin'
        ? `ADM-${1001 + db.staffAccounts.filter((s) => s.role === 'admin').length}`
        : `WRK-${1001 + workerCount}`;

    const staff: StaffAccount = {
      id: `staff-${Date.now()}`,
      fullName,
      email,
      phone,
      role,
      mainRole: role === 'admin' ? 'ADMIN' : 'WORKER',
      position: role === 'admin' ? undefined : (role as WorkerPosition),
      workerCode,
      username,
      passwordHash: hashPassword(password),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.staffAccounts.push(staff);
    appendAuditLog(
      db,
      actorName,
      actorRole,
      'CREATE_STAFF',
      'staff',
      staff.id,
      `Created ${staff.fullName} (${staff.workerCode}, ${staff.role})`
    );
    writeDb(db);
    return NextResponse.json({ staff: sanitizeStaff(staff) }, { status: 201 });
  }

  if (body.action === 'update_staff') {
    const staff = db.staffAccounts.find((s) => s.id === body.staffId);
    if (!staff) return NextResponse.json({ error: 'Staff not found' }, { status: 404 });

    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      staff.fullName = body.fullName.trim();
    }
    if (typeof body.email === 'string' && body.email.trim()) {
      const nextEmail = body.email.trim().toLowerCase();
      if (
        db.staffAccounts.some((s) => s.id !== staff.id && s.email.toLowerCase() === nextEmail) ||
        db.customers.some((c) => c.email.toLowerCase() === nextEmail)
      ) {
        return NextResponse.json({ error: 'Email already in use.' }, { status: 409 });
      }
      staff.email = nextEmail;
    }
    if (typeof body.phone === 'string' && body.phone.trim()) {
      staff.phone = body.phone.trim();
    }
    if (typeof body.username === 'string' && body.username.trim()) {
      staff.username = body.username.trim().toLowerCase();
    }
    if (body.role && ['admin', ...WORKER_POSITIONS].includes(body.role)) {
      staff.role = body.role as UserRole;
      staff.mainRole = staff.role === 'admin' ? 'ADMIN' : 'WORKER';
      staff.position = staff.role === 'admin' ? undefined : (staff.role as WorkerPosition);
    }
    if (body.isActive !== undefined) {
      if (staff.id === auth.user.id && !body.isActive) {
        return NextResponse.json({ error: 'You cannot deactivate your own active Admin account.' }, { status: 400 });
      }
      staff.isActive = Boolean(body.isActive);
      if (!staff.isActive) {
        revokeUserSessions(db, staff.id);
      }
    }

    appendAuditLog(
      db,
      actorName,
      actorRole,
      'UPDATE_STAFF',
      'staff',
      staff.id,
      `Updated ${staff.fullName}: role=${staff.role}, active=${staff.isActive}`
    );
    writeDb(db);
    return NextResponse.json({ staff: sanitizeStaff(staff) });
  }

  if (body.action === 'update_customer') {
    const cust = db.customers.find((c) => c.id === body.customerId);
    if (!cust) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });

    if (body.isActive !== undefined) {
      cust.isActive = Boolean(body.isActive);
      if (!cust.isActive) {
        revokeUserSessions(db, cust.id);
      }
    }
    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      cust.fullName = body.fullName.trim();
    }
    if (typeof body.phone === 'string') {
      cust.phone = body.phone.trim();
    }

    appendAuditLog(
      db,
      actorName,
      actorRole,
      'UPDATE_CUSTOMER',
      'customer',
      cust.id,
      `Updated customer ${cust.fullName} (active=${cust.isActive !== false})`
    );
    writeDb(db);
    return NextResponse.json({ customer: sanitizeCustomer(cust) });
  }

  if (body.action === 'reset_user_password') {
    const targetType = body.targetType as 'staff' | 'customer';
    const userId = String(body.userId || '');
    const newPassword = String(body.newPassword || '');

    if (!userId || newPassword.length < 8) {
      return NextResponse.json(
        { error: 'New password must be at least 8 characters.' },
        { status: 400 }
      );
    }

    if (targetType === 'customer') {
      const cust = db.customers.find((c) => c.id === userId);
      if (!cust) return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
      cust.passwordHash = hashPassword(newPassword);
      revokeUserSessions(db, cust.id);
      if (Array.isArray(db.passwordResetRequests)) {
        db.passwordResetRequests.forEach((r) => {
          if (r.email.toLowerCase() === cust.email.toLowerCase()) r.status = 'completed';
        });
      }
      appendAuditLog(
        db,
        actorName,
        actorRole,
        'ADMIN_RESET_PASSWORD',
        'customer',
        cust.id,
        `Password securely reset for customer ${cust.email}`
      );
      writeDb(db);
      return NextResponse.json({ ok: true });
    }

    const staff = db.staffAccounts.find((s) => s.id === userId);
    if (!staff) return NextResponse.json({ error: 'Staff member not found' }, { status: 404 });
    staff.passwordHash = hashPassword(newPassword);
    if (staff.id !== auth.user.id) {
      revokeUserSessions(db, staff.id);
    }
    if (Array.isArray(db.passwordResetRequests)) {
      db.passwordResetRequests.forEach((r) => {
        if (r.email.toLowerCase() === staff.email.toLowerCase()) r.status = 'completed';
      });
    }
    appendAuditLog(
      db,
      actorName,
      actorRole,
      'ADMIN_RESET_PASSWORD',
      'staff',
      staff.id,
      `Password securely reset for staff ${staff.email}`
    );
    writeDb(db);
    return NextResponse.json({ ok: true });
  }

  if (body.action === 'assign_ticket') {
    const ticket = db.supportTickets.find((t) => t.id === body.ticketId);
    if (!ticket) return NextResponse.json({ error: 'Support ticket not found' }, { status: 404 });

    if ('assignedSupportWorkerId' in body) {
      ticket.assignedSupportWorkerId = body.assignedSupportWorkerId || undefined;
    }
    if (body.status && ['open', 'in_progress', 'routed', 'resolved'].includes(body.status)) {
      ticket.status = body.status;
    }
    if (body.escalatedToAdmin !== undefined) {
      ticket.escalatedToAdmin = Boolean(body.escalatedToAdmin);
    }

    appendAuditLog(
      db,
      actorName,
      actorRole,
      'ASSIGN_SUPPORT_TICKET',
      'support_ticket',
      ticket.ticketNumber,
      `Assigned to ${ticket.assignedSupportWorkerId || 'unassigned'}, status=${ticket.status}`
    );
    writeDb(db);
    return NextResponse.json({ ticket });
  }

  if (body.action === 'manage_coupon') {
    if (body.couponId) {
      const coupon = db.coupons.find((c) => c.id === body.couponId);
      if (!coupon) return NextResponse.json({ error: 'Coupon not found' }, { status: 404 });
      if (body.isActive !== undefined) coupon.isActive = Boolean(body.isActive);
      if (body.discountValue !== undefined) coupon.discountValue = Number(body.discountValue);
      if (body.minOrderAmount !== undefined) coupon.minOrderAmount = Number(body.minOrderAmount);
      if (body.maxDiscount !== undefined) coupon.maxDiscount = body.maxDiscount ? Number(body.maxDiscount) : undefined;
      appendAuditLog(db, actorName, actorRole, 'UPDATE_COUPON', 'coupon', coupon.code, `Updated coupon ${coupon.code} (active=${coupon.isActive})`);
      writeDb(db);
      return NextResponse.json({ coupons: db.coupons });
    }

    const code = String(body.code || '').trim().toUpperCase();
    const discountType = body.discountType === 'fixed' ? 'fixed' : 'percent';
    const discountValue = Number(body.discountValue || 0);
    const minOrderAmount = Number(body.minOrderAmount || 0);
    const maxDiscount = body.maxDiscount ? Number(body.maxDiscount) : undefined;

    if (!code || discountValue <= 0) {
      return NextResponse.json({ error: 'Coupon code and positive discount value are required.' }, { status: 400 });
    }
    if (db.coupons.some((c) => c.code.toUpperCase() === code)) {
      return NextResponse.json({ error: 'Coupon code already exists.' }, { status: 409 });
    }

    db.coupons.push({
      id: `cpn-${Date.now()}`,
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      isActive: true,
    });
    appendAuditLog(db, actorName, actorRole, 'CREATE_COUPON', 'coupon', code, `Created coupon ${code}`);
    writeDb(db);
    return NextResponse.json({ coupons: db.coupons }, { status: 201 });
  }

  if (body.action === 'update_zone') {
    const zone = db.deliveryZones.find((z) => z.id === body.zoneId);
    if (zone) {
      zone.deliveryCharge = Number(body.deliveryCharge ?? zone.deliveryCharge);
      zone.freeDeliveryThreshold = Number(body.freeDeliveryThreshold ?? zone.freeDeliveryThreshold);
      zone.isActive = body.isActive !== undefined ? Boolean(body.isActive) : zone.isActive;
    } else if (body.city && body.area) {
      db.deliveryZones.push({
        id: `zone-${Date.now()}`,
        city: body.city,
        area: body.area,
        deliveryCharge: Number(body.deliveryCharge || 150),
        freeDeliveryThreshold: Number(body.freeDeliveryThreshold || 2500),
        estimatedMinutesMin: 45,
        estimatedMinutesMax: 90,
        supportsGrocerySameDay: true,
        isActive: true,
      });
    }
    appendAuditLog(db, actorName, actorRole, 'UPDATE_DELIVERY_ZONE', 'delivery_zone', body.zoneId || 'new', 'Updated delivery zone configuration');
    writeDb(db);
    return NextResponse.json({ deliveryZones: db.deliveryZones });
  }

  if (body.action === 'update_settings') {
    db.settings = { ...db.settings, ...body.settings };
    appendAuditLog(db, actorName, actorRole, 'UPDATE_SETTINGS', 'store_settings', '1', 'Updated store configuration');
    writeDb(db);
    return NextResponse.json({ settings: db.settings });
  }

  return NextResponse.json({ error: 'Invalid admin operation' }, { status: 400 });
}
