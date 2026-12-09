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
        const fullName = String(body.fullName || body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const phone = String(body.phone || '').trim();
        const password = String(body.password || '');
        const guestCart = Array.isArray(body.guestCart) ? body.guestCart : [];
        if (!fullName || fullName.length < 2) {
            return http_1.NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return http_1.NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
        }
        if (!password || password.length < 8) {
            return http_1.NextResponse.json({ error: 'Password must be at least 8 characters long.' }, { status: 400 });
        }
        const db = (0, store_1.readDb)();
        // Prevent collisions across both customers and staff emails
        const existsInCustomers = db.customers.some((c) => c.email.toLowerCase() === email);
        const existsInStaff = db.staffAccounts.some((s) => s.email.toLowerCase() === email);
        if (existsInCustomers || existsInStaff) {
            return http_1.NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
        }
        // Security: public registration ALWAYS creates CUSTOMER role only.
        const merged = (0, auth_1.mergeAndValidateCart)([], guestCart, db);
        const now = new Date().toISOString();
        const customerId = `cust-${Date.now()}`;
        const newCustomer = {
            id: customerId,
            fullName,
            email,
            phone: phone || '',
            mainRole: 'CUSTOMER',
            isActive: true,
            passwordHash: (0, auth_1.hashPassword)(password),
            cart: merged.persistedCart,
            communicationPrefs: { sms: true, email: true, whatsapp: true },
            addresses: [],
            wishlistProductIds: [],
            createdAt: now,
        };
        db.customers.push(newCustomer);
        (0, store_1.appendAuditLog)(db, fullName, 'customer', 'CUSTOMER_REGISTER', 'customer', customerId, `Customer registered: ${email}`);
        (0, store_1.writeDb)(db);
        const user = {
            id: customerId,
            fullName,
            email,
            phone: phone || '',
            mainRole: 'CUSTOMER',
            role: 'customer',
            isActive: true,
        };
        const { token, expiresAt } = await (0, auth_1.createServerSession)(user, true);
        const latestDb = (0, store_1.readDb)();
        const hasActiveAdminSession = (0, auth_1.getActiveAdminSessionCount)(latestDb);
        const res = http_1.NextResponse.json({
            user,
            redirectTo: '/',
            hasActiveAdminSession,
            cart: merged.items,
        }, { status: 201 });
        (0, auth_1.attachSessionCookie)(res, token, expiresAt);
        return res;
    }
    catch {
        return http_1.NextResponse.json({ error: 'Could not create account.' }, { status: 400 });
    }
}
