"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
exports.POST = POST;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function GET() {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const db = (0, store_1.readDb)();
    const myOrderIds = new Set(db.orders.filter((o) => o.customerId === auth.user.id).map((o) => o.id));
    const returns = db.returnRequests.filter((r) => r.customerId === auth.user.id || myOrderIds.has(r.orderId));
    return http_1.NextResponse.json({ returnRequests: returns });
}
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const orderNumber = String(body.orderNumber || '').trim();
    const reason = String(body.reason || '').trim();
    const requestType = body.requestType;
    if (!orderNumber || !reason) {
        return http_1.NextResponse.json({ error: 'Order number and reason are required.' }, { status: 400 });
    }
    const db = (0, store_1.readDb)();
    const order = db.orders.find((o) => o.orderNumber.toLowerCase() === orderNumber.toLowerCase() &&
        o.customerId === auth.user.id);
    if (!order) {
        return http_1.NextResponse.json({ error: 'Order not found for your account.' }, { status: 404 });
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
        decision: 'pending',
        returnToSellableInventory: false,
        refundAmount: 0,
        createdAt: new Date().toISOString(),
    };
    db.returnRequests.unshift(reqEntry);
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ returnRequest: reqEntry }, { status: 201 });
}
