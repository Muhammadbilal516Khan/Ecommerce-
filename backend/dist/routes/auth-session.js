"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function GET() {
    const ctx = await (0, auth_1.getSessionContext)();
    let cart = undefined;
    if (ctx.user?.mainRole === 'CUSTOMER') {
        const db = (0, store_1.readDb)();
        const customer = db.customers.find((c) => c.id === ctx.user.id);
        if (customer) {
            const merged = (0, auth_1.mergeAndValidateCart)(customer.cart || [], [], db);
            cart = merged.items;
        }
    }
    return http_1.NextResponse.json({
        user: ctx.user,
        hasActiveAdminSession: ctx.hasActiveAdminSession,
        cart,
    });
}
