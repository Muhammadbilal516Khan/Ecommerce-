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
    const tickets = db.supportTickets.filter((t) => t.customerId === auth.user.id);
    return http_1.NextResponse.json({ tickets });
}
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    const orderNumber = typeof body.orderNumber === 'string' ? body.orderNumber.trim() : '';
    if (!subject || !message) {
        return http_1.NextResponse.json({ error: 'Subject and message are required.' }, { status: 400 });
    }
    const db = (0, store_1.readDb)();
    if (orderNumber) {
        const ownsOrder = db.orders.some((o) => o.orderNumber.toLowerCase() === orderNumber.toLowerCase() &&
            o.customerId === auth.user.id);
        if (!ownsOrder) {
            return http_1.NextResponse.json({ error: 'Referenced order does not belong to your account.' }, { status: 403 });
        }
    }
    const supportWorker = db.staffAccounts.find((s) => s.isActive && s.role === 'support_worker');
    const ticket = {
        id: `tkt-${Date.now()}`,
        ticketNumber: `TKT-${501 + db.supportTickets.length}`,
        orderNumber: orderNumber || undefined,
        customerId: auth.user.id,
        customerName: auth.user.fullName,
        customerContact: auth.user.phone || auth.user.email,
        subject,
        message,
        status: 'open',
        assignedSupportWorkerId: supportWorker?.id,
        escalatedToAdmin: false,
        replies: [],
        createdAt: new Date().toISOString(),
    };
    db.supportTickets.unshift(ticket);
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ ticket }, { status: 201 });
}
