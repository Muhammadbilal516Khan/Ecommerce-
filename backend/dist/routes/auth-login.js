"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function POST(req) {
    try {
        const body = await req.json();
        const identifier = String(body.identifier || body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const rememberMe = Boolean(body.rememberMe);
        const loginAs = body.loginAs ? String(body.loginAs).toUpperCase() : undefined;
        const guestCart = Array.isArray(body.guestCart) ? body.guestCart : [];
        if (!identifier || !password) {
            return http_1.NextResponse.json({ error: 'Please enter your email/username and password.' }, { status: 400 });
        }
        const db = (0, store_1.readDb)();
        // Check staffAccounts (ADMIN & WORKER)
        const staffMatch = db.staffAccounts.find((s) => s.email.toLowerCase() === identifier ||
            (s.username && s.username.toLowerCase() === identifier) ||
            (s.workerCode && s.workerCode.toLowerCase() === identifier));
        if (staffMatch) {
            const staffMainRole = staffMatch.role === 'admin' ? 'ADMIN' : 'WORKER';
            // If client selected a different role tab (e.g., Customer tab), reject cleanly
            if (loginAs && loginAs !== staffMainRole) {
                return http_1.NextResponse.json({ error: 'Invalid credentials for the selected account type.' }, { status: 401 });
            }
            if (!staffMatch.isActive) {
                return http_1.NextResponse.json({ error: 'This account has been deactivated. Contact an administrator.' }, { status: 403 });
            }
            if (!(0, auth_1.verifyPassword)(password, staffMatch.passwordHash)) {
                return http_1.NextResponse.json({ error: 'Invalid email/username or password.' }, { status: 401 });
            }
            const position = auth_1.WORKER_POSITIONS.includes(staffMatch.role)
                ? staffMatch.role
                : undefined;
            const user = {
                id: staffMatch.id,
                fullName: staffMatch.fullName,
                email: staffMatch.email,
                phone: staffMatch.phone,
                mainRole: staffMainRole,
                role: staffMatch.role,
                position,
                workerCode: staffMatch.workerCode,
                username: staffMatch.username,
                isActive: staffMatch.isActive,
            };
            const { token, expiresAt } = await (0, auth_1.createServerSession)(user, rememberMe);
            const latestDb = (0, store_1.readDb)();
            (0, store_1.appendAuditLog)(latestDb, user.fullName, user.role, 'USER_LOGIN', staffMainRole.toLowerCase(), user.id, `${user.fullName} signed in (${staffMainRole}${position ? `:${position}` : ''})`);
            (0, store_1.writeDb)(latestDb);
            const redirectTo = staffMainRole === 'ADMIN' ? '/admin' : '/worker';
            const hasActiveAdminSession = staffMainRole === 'ADMIN' ? true : (0, auth_1.getActiveAdminSessionCount)(latestDb);
            const res = http_1.NextResponse.json({
                user,
                redirectTo,
                hasActiveAdminSession,
            });
            (0, auth_1.attachSessionCookie)(res, token, expiresAt);
            return res;
        }
        // Check customer accounts
        const custMatch = db.customers.find((c) => c.email.toLowerCase() === identifier);
        if (custMatch) {
            if (loginAs && loginAs !== 'CUSTOMER') {
                return http_1.NextResponse.json({ error: 'Invalid credentials for the selected account type.' }, { status: 401 });
            }
            if (custMatch.isActive === false) {
                return http_1.NextResponse.json({ error: 'Your customer account has been deactivated. Contact support.' }, { status: 403 });
            }
            if (!(0, auth_1.verifyPassword)(password, custMatch.passwordHash)) {
                return http_1.NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
            }
            // Merge guest cart into customer account cart on login
            const merged = (0, auth_1.mergeAndValidateCart)(custMatch.cart || [], guestCart, db);
            custMatch.cart = merged.persistedCart;
            (0, store_1.writeDb)(db);
            const user = {
                id: custMatch.id,
                fullName: custMatch.fullName,
                email: custMatch.email,
                phone: custMatch.phone,
                mainRole: 'CUSTOMER',
                role: 'customer',
                isActive: true,
            };
            const { token, expiresAt } = await (0, auth_1.createServerSession)(user, rememberMe);
            const latestDb = (0, store_1.readDb)();
            const hasActiveAdminSession = (0, auth_1.getActiveAdminSessionCount)(latestDb);
            const res = http_1.NextResponse.json({
                user,
                redirectTo: '/',
                hasActiveAdminSession,
                cart: merged.items,
            });
            (0, auth_1.attachSessionCookie)(res, token, expiresAt);
            return res;
        }
        return http_1.NextResponse.json({ error: 'Invalid email/username or password.' }, { status: 401 });
    }
    catch {
        return http_1.NextResponse.json({ error: 'Invalid login request.' }, { status: 400 });
    }
}
