"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const guestItems = Array.isArray(body.items) ? body.items : [];
    const db = (0, store_1.readDb)();
    const customer = db.customers.find((c) => c.id === auth.user.id);
    if (!customer) {
        return http_1.NextResponse.json({ error: 'Customer account not found.' }, { status: 404 });
    }
    const merged = (0, auth_1.mergeAndValidateCart)(customer.cart || [], guestItems, db);
    customer.cart = merged.persistedCart;
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({
        items: merged.items,
        subtotal: merged.subtotal,
    });
}
