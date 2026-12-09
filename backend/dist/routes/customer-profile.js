"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
exports.PATCH = PATCH;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function GET() {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
    }
    return http_1.NextResponse.json({ profile: (0, auth_1.sanitizeCustomer)(customer) });
}
async function PATCH(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer not found.' }, { status: 404 });
    }
    if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
        customer.fullName = body.fullName.trim();
    }
    if (typeof body.phone === 'string') {
        customer.phone = body.phone.trim();
    }
    if (body.communicationPrefs && typeof body.communicationPrefs === 'object') {
        customer.communicationPrefs = {
            sms: Boolean(body.communicationPrefs.sms),
            email: Boolean(body.communicationPrefs.email),
            whatsapp: Boolean(body.communicationPrefs.whatsapp),
        };
    }
    if (Array.isArray(body.wishlistProductIds)) {
        customer.wishlistProductIds = body.wishlistProductIds.filter((id) => typeof id === 'string');
    }
    (0, store_1.appendAuditLog)(db, customer.fullName, 'customer', 'UPDATE_PROFILE', 'customer', customer.id, 'Customer updated profile');
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ profile: (0, auth_1.sanitizeCustomer)(customer) });
}
