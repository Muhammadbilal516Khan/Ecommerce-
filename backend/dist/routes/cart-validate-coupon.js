"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
const http_1 = require("../http.js");
const store_1 = require("../lib/store.js");
const auth_1 = require("../lib/auth.js");
exports.dynamic = 'force-dynamic';
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['CUSTOMER']);
    if (!auth.ok)
        return auth.response;
    try {
        const body = await req.json();
        const code = String(body.code || '');
        const items = Array.isArray(body.items) ? body.items : [];
        const result = (0, store_1.validateCouponForCart)(code, items);
        if (!result.ok) {
            return http_1.NextResponse.json({ error: result.error }, { status: 400 });
        }
        return http_1.NextResponse.json({
            valid: true,
            code: result.code,
            discountAmount: result.discountAmount,
            subtotal: result.subtotal,
            eligibleSubtotal: result.eligibleSubtotal,
        });
    }
    catch {
        return http_1.NextResponse.json({ error: 'Invalid coupon request.' }, { status: 400 });
    }
}
