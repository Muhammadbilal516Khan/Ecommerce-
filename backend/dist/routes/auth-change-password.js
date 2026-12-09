"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['ADMIN', 'CUSTOMER', 'WORKER']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json().catch(() => ({}));
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (!currentPassword || newPassword.length < 8) {
        return http_1.NextResponse.json({ error: 'Enter your current password and a new password of at least 8 characters.' }, { status: 400 });
    }
    const db = (0, store_1.readDb)();
    if (auth.user.mainRole === 'CUSTOMER') {
        const cust = db.customers.find((c) => c.id === auth.user.id);
        if (!cust || !(0, auth_1.verifyPassword)(currentPassword, cust.passwordHash)) {
            return http_1.NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
        }
        cust.passwordHash = (0, auth_1.hashPassword)(newPassword);
        (0, store_1.appendAuditLog)(db, cust.fullName, 'customer', 'CHANGE_PASSWORD', 'customer', cust.id, 'Customer updated password');
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ ok: true });
    }
    const staff = db.staffAccounts.find((s) => s.id === auth.user.id);
    if (!staff || !(0, auth_1.verifyPassword)(currentPassword, staff.passwordHash)) {
        return http_1.NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 });
    }
    staff.passwordHash = (0, auth_1.hashPassword)(newPassword);
    (0, store_1.appendAuditLog)(db, staff.fullName, staff.role, 'CHANGE_PASSWORD', 'staff', staff.id, 'Staff updated password');
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ ok: true });
}
