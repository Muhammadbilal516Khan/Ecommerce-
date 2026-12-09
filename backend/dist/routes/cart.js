"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
exports.PUT = PUT;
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
        return http_1.NextResponse.json({ error: 'Customer account not found.' }, { status: 404 });
    }
    const merged = (0, auth_1.mergeAndValidateCart)(customer.cart || [], [], db);
    return http_1.NextResponse.json({ items: merged.items, subtotal: merged.subtotal });
}
async function PUT(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const incoming = Array.isArray(body.items) ? body.items : [];
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer account not found.' }, { status: 404 });
    }
    // Replace customer cart with validated items (combining duplicates safely)
    const merged = (0, auth_1.mergeAndValidateCart)([], incoming, db);
    customer.cart = merged.persistedCart;
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ items: merged.items, subtotal: merged.subtotal });
}
