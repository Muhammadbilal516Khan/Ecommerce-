"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
exports.POST = POST;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function GET(req) {
    const auth = await (0, auth_1.requireRole)(['ADMIN', 'CUSTOMER', 'WORKER']);
    if (!auth.ok)
        return auth.response;
    const db = (0, store_1.readDb)();
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get('orderNumber');
    const user = auth.user;
    if (orderNumber) {
        const order = db.orders.find((o) => o.orderNumber.toLowerCase() === orderNumber.trim().toLowerCase());
        if (!order) {
            return http_1.NextResponse.json({ error: 'Order not found' }, { status: 404 });
        }
        if (user.mainRole === 'ADMIN') {
            return http_1.NextResponse.json({ order });
        }
        if (user.mainRole === 'CUSTOMER') {
            if (order.customerId !== user.id) {
                return http_1.NextResponse.json({ error: 'Forbidden: you can only view your own orders.' }, { status: 403 });
            }
            return http_1.NextResponse.json({ order });
        }
        // WORKER: verify assignment or support ticket link
        const allowed = (user.position === 'order_worker' && order.assignedOrderWorkerId === user.id) ||
            (user.position === 'picker_packer' && order.assignedPickerId === user.id) ||
            (user.position === 'delivery_worker' && order.assignedDeliveryWorkerId === user.id) ||
            (user.position === 'support_worker' &&
                db.supportTickets.some((t) => t.assignedSupportWorkerId === user.id &&
                    t.orderNumber?.toLowerCase() === order.orderNumber.toLowerCase()));
        if (!allowed) {
            return http_1.NextResponse.json({ error: 'Forbidden: order is not assigned to you.' }, { status: 403 });
        }
        return http_1.NextResponse.json({
            order: user.position === 'delivery_worker' ? { ...order, customerEmail: undefined } : order,
        });
    }
    if (user.mainRole === 'ADMIN') {
        return http_1.NextResponse.json({ orders: db.orders });
    }
    if (user.mainRole === 'CUSTOMER') {
        const ownOrders = db.orders.filter((o) => o.customerId === user.id);
        return http_1.NextResponse.json({ orders: ownOrders });
    }
    // WORKER scoped list
    if (user.position === 'order_worker') {
        const filtered = db.orders.filter((o) => o.assignedOrderWorkerId === user.id);
        return http_1.NextResponse.json({ orders: filtered });
    }
    if (user.position === 'picker_packer') {
        const filtered = db.orders.filter((o) => o.assignedPickerId === user.id &&
            ['confirmed', 'picking', 'packed'].includes(o.orderStatus));
        return http_1.NextResponse.json({ orders: filtered });
    }
    if (user.position === 'delivery_worker') {
        const filtered = db.orders.filter((o) => o.assignedDeliveryWorkerId === user.id &&
            ['packed', 'shipped', 'delivered', 'failed'].includes(o.orderStatus));
        return http_1.NextResponse.json({
            orders: filtered.map((o) => ({
                ...o,
                customerEmail: undefined,
            })),
        });
    }
    if (user.position === 'support_worker') {
        const ticketOrderNums = new Set(db.supportTickets
            .filter((t) => t.assignedSupportWorkerId === user.id && t.orderNumber)
            .map((t) => t.orderNumber.toLowerCase()));
        const filtered = db.orders.filter((o) => ticketOrderNums.has(o.orderNumber.toLowerCase()));
        return http_1.NextResponse.json({ orders: filtered });
    }
    return http_1.NextResponse.json({ orders: [] });
}
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    try {
        const body = await req.json();
        const result = (0, store_1.placeOrderAtomic)({
            ...body,
            customerId: auth.user.id,
            customerName: String(body.customerName || auth.user.fullName).trim(),
            customerEmail: String(body.customerEmail || auth.user.email).trim(),
        });
        if (!result.ok) {
            return http_1.NextResponse.json({ error: result.error }, { status: 400 });
        }
        return http_1.NextResponse.json({ order: result.order }, { status: 201 });
    }
    catch (err) {
        return http_1.NextResponse.json({ error: err instanceof Error ? err.message : 'Invalid checkout payload' }, { status: 400 });
    }
}
