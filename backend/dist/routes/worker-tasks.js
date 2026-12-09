"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function GET() {
    const auth = await (0, auth_1.requireRole)(['WORKER']);
    if (!auth.ok)
        return auth.response;
    const db = (0, store_1.readDb)();
    const staff = db.staffAccounts.find((s) => s.id === auth.user.id);
    if (!staff || !staff.isActive) {
        return http_1.NextResponse.json({ error: 'Worker account is inactive.' }, { status: 403 });
    }
    const position = staff.position || staff.role;
    if (position === 'order_worker') {
        const orders = db.orders.filter((o) => o.assignedOrderWorkerId === staff.id);
        const pendingCount = orders.filter((o) => ['new', 'confirmed'].includes(o.orderStatus)).length;
        const completedCount = orders.filter((o) => ['picking', 'packed', 'shipped', 'delivered'].includes(o.orderStatus)).length;
        return http_1.NextResponse.json({
            worker: (0, auth_1.sanitizeStaff)(staff),
            position,
            orders,
            tickets: [],
            stats: { pendingCount, completedCount, totalAssigned: orders.length },
        });
    }
    if (position === 'picker_packer') {
        const orders = db.orders.filter((o) => o.assignedPickerId === staff.id &&
            ['confirmed', 'picking', 'packed', 'shipped', 'delivered'].includes(o.orderStatus));
        const pendingCount = orders.filter((o) => ['confirmed', 'picking'].includes(o.orderStatus)).length;
        const completedCount = orders.filter((o) => ['packed', 'shipped', 'delivered'].includes(o.orderStatus)).length;
        return http_1.NextResponse.json({
            worker: (0, auth_1.sanitizeStaff)(staff),
            position,
            orders,
            tickets: [],
            stats: { pendingCount, completedCount, totalAssigned: orders.length },
        });
    }
    if (position === 'delivery_worker') {
        const orders = db.orders
            .filter((o) => o.assignedDeliveryWorkerId === staff.id &&
            ['packed', 'shipped', 'delivered', 'failed'].includes(o.orderStatus))
            .map((o) => ({
            ...o,
            customerEmail: undefined,
        }));
        const pendingCount = orders.filter((o) => ['packed', 'shipped'].includes(o.orderStatus)).length;
        const completedCount = orders.filter((o) => ['delivered', 'failed'].includes(o.orderStatus)).length;
        return http_1.NextResponse.json({
            worker: (0, auth_1.sanitizeStaff)(staff),
            position,
            orders,
            tickets: [],
            stats: { pendingCount, completedCount, totalAssigned: orders.length },
        });
    }
    if (position === 'support_worker') {
        const tickets = db.supportTickets.filter((t) => t.assignedSupportWorkerId === staff.id);
        const referencedOrderNumbers = new Set(tickets.map((t) => t.orderNumber?.toLowerCase()).filter(Boolean));
        const referencedOrders = db.orders
            .filter((o) => referencedOrderNumbers.has(o.orderNumber.toLowerCase()))
            .map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            orderStatus: o.orderStatus,
            paymentStatus: o.paymentStatus,
            customerName: o.customerName,
            customerPhone: o.customerPhone,
            city: o.city,
            area: o.area,
            totalAmount: o.totalAmount,
            createdAt: o.createdAt,
        }));
        const pendingCount = tickets.filter((t) => t.status !== 'resolved').length;
        const completedCount = tickets.filter((t) => t.status === 'resolved').length;
        return http_1.NextResponse.json({
            worker: (0, auth_1.sanitizeStaff)(staff),
            position,
            orders: [],
            referencedOrders,
            tickets,
            stats: { pendingCount, completedCount, totalAssigned: tickets.length },
        });
    }
    return http_1.NextResponse.json({ error: 'Unknown worker position.' }, { status: 403 });
}
