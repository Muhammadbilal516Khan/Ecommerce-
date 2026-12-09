"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
const http_1 = require("../http.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function POST(req) {
    try {
        const body = await req.json();
        const email = String(body.email || '').trim().toLowerCase();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return http_1.NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
        }
        const db = (0, store_1.readDb)();
        const isStaff = db.staffAccounts.some((s) => s.email.toLowerCase() === email);
        const isCustomer = db.customers.some((c) => c.email.toLowerCase() === email);
        if (isStaff || isCustomer) {
            if (!Array.isArray(db.passwordResetRequests)) {
                db.passwordResetRequests = [];
            }
            db.passwordResetRequests.unshift({
                id: `rst-${Date.now()}`,
                email,
                accountType: isStaff ? 'staff' : 'customer',
                status: 'pending',
                createdAt: new Date().toISOString(),
            });
            (0, store_1.writeDb)(db);
        }
        // Always return generic confirmation to avoid account enumeration
        return http_1.NextResponse.json({
            ok: true,
            message: 'If an account exists for that email, a password reset request has been logged for administrator verification.',
        });
    }
    catch {
        return http_1.NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }
}
