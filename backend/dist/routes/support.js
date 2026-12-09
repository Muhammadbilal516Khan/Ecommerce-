"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
exports.PATCH = PATCH;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function POST(req) {
    const body = await req.json().catch(() => ({}));
    const db = (0, store_1.readDb)();
    const ctx = await (0, auth_1.getSessionContext)();
    // Authentication-first: support requests require a signed-in account.
    if (!ctx.user) {
        return http_1.NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    if (body.kind === 'return_request') {
        if (!ctx.user || ctx.user.mainRole !== 'CUSTOMER') {
            return http_1.NextResponse.json({ error: 'Please sign in as a customer to submit a return or refund request.' }, { status: 401 });
        }
        const order = db.orders.find((o) => o.orderNumber.toLowerCase() === String(body.orderNumber || '').toLowerCase() &&
            o.customerId === ctx.user.id);
        if (!order) {
            return http_1.NextResponse.json({ error: 'Order number not found for your account.' }, { status: 404 });
        }
        const reqEntry = {
            id: `ret-${Date.now()}`,
            orderId: order.id,
            orderNumber: order.orderNumber,
            orderItemId: typeof body.orderItemId === 'string' ? body.orderItemId : undefined,
            customerId: ctx.user.id,
            itemName: String(body.itemName || 'Full Order'),
            customerName: ctx.user.fullName,
            requestType: (['return', 'exchange', 'refund'].includes(body.requestType)
                ? body.requestType
                : 'return'),
            reason: String(body.reason || ''),
            decision: 'pending',
            returnToSellableInventory: false,
            refundAmount: 0,
            createdAt: new Date().toISOString(),
        };
        db.returnRequests.unshift(reqEntry);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ returnRequest: reqEntry }, { status: 201 });
    }
    const customerName = ctx.user?.mainRole === 'CUSTOMER'
        ? ctx.user.fullName
        : String(body.customerName || '').trim();
    const customerContact = ctx.user?.mainRole === 'CUSTOMER'
        ? String(body.customerContact || ctx.user.phone || ctx.user.email).trim()
        : String(body.customerContact || '').trim();
    const subject = String(body.subject || '').trim();
    const message = String(body.message || '').trim();
    if (!customerName || !customerContact || !subject || !message) {
        return http_1.NextResponse.json({ error: 'Name, contact, subject, and message are required.' }, { status: 400 });
    }
    const supportWorker = db.staffAccounts.find((s) => s.isActive && s.role === 'support_worker');
    const ticket = {
        id: `tkt-${Date.now()}`,
        ticketNumber: `TKT-${501 + db.supportTickets.length}`,
        orderNumber: typeof body.orderNumber === 'string' && body.orderNumber.trim()
            ? body.orderNumber.trim()
            : undefined,
        customerId: ctx.user?.mainRole === 'CUSTOMER' ? ctx.user.id : null,
        customerName,
        customerContact,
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
async function PATCH(req) {
    const auth = await (0, auth_1.requireRole)(['ADMIN', 'WORKER']);
    if (!auth.ok)
        return auth.response;
    const user = auth.user;
    if (user.mainRole === 'WORKER' && user.position !== 'support_worker') {
        return http_1.NextResponse.json({ error: 'Forbidden: only Support Workers or Admin can update support tickets.' }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const db = (0, store_1.readDb)();
    const ticket = db.supportTickets.find((t) => t.id === body.ticketId);
    if (!ticket)
        return http_1.NextResponse.json({ error: 'Ticket not found' }, { status: 404 });
    if (user.mainRole === 'WORKER' && ticket.assignedSupportWorkerId !== user.id) {
        return http_1.NextResponse.json({ error: 'Forbidden: this ticket is not assigned to you.' }, { status: 403 });
    }
    if (body.escalateToAdmin) {
        ticket.status = 'routed';
        ticket.routedTo = 'Admin';
        ticket.escalatedToAdmin = true;
    }
    else {
        if (body.status && ['open', 'in_progress', 'routed', 'resolved'].includes(body.status)) {
            ticket.status = body.status;
        }
        if (typeof body.routedTo === 'string') {
            ticket.routedTo = body.routedTo;
        }
    }
    if (typeof body.internalNotes === 'string') {
        ticket.internalNotes = body.internalNotes;
    }
    if (typeof body.replyMessage === 'string' && body.replyMessage.trim()) {
        if (!Array.isArray(ticket.replies))
            ticket.replies = [];
        ticket.replies.push({
            id: `rep-${Date.now()}`,
            senderName: user.fullName,
            senderRole: user.role,
            message: body.replyMessage.trim(),
            createdAt: new Date().toISOString(),
        });
        if (ticket.status === 'open') {
            ticket.status = 'in_progress';
        }
    }
    if (body.sendCustomerUpdate && ticket.customerContact) {
        db.notifications.unshift({
            id: `notif-${Date.now()}`,
            orderNumber: ticket.orderNumber,
            channel: 'whatsapp',
            eventType: 'support_update',
            recipient: ticket.customerContact,
            messageBody: body.customerUpdateText ||
                body.replyMessage ||
                `Update on ${ticket.ticketNumber}: ${ticket.status}`,
            status: 'sent',
            createdAt: new Date().toISOString(),
        });
    }
    (0, store_1.appendAuditLog)(db, user.fullName, user.role, 'SUPPORT_TICKET_UPDATE', 'support_ticket', ticket.ticketNumber, `Status -> ${ticket.status}${ticket.escalatedToAdmin ? ' (Escalated to Admin)' : ticket.routedTo ? ` (Routed to ${ticket.routedTo})` : ''}`);
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ ticket });
}
