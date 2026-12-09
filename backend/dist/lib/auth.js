"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WORKER_POSITIONS = void 0;
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.sanitizeStaff = sanitizeStaff;
exports.sanitizeCustomer = sanitizeCustomer;
exports.pruneExpiredSessions = pruneExpiredSessions;
exports.getActiveAdminSessionCount = getActiveAdminSessionCount;
exports.resolveUserBySession = resolveUserBySession;
exports.getSessionContext = getSessionContext;
exports.createServerSession = createServerSession;
exports.attachSessionCookie = attachSessionCookie;
exports.clearSessionCookie = clearSessionCookie;
exports.destroySessionByToken = destroySessionByToken;
exports.revokeUserSessions = revokeUserSessions;
exports.requireRole = requireRole;
exports.mergeAndValidateCart = mergeAndValidateCart;
const crypto_1 = __importDefault(require("crypto"));
const http_1 = require("../http.js");
const http_2 = require("../http.js");
const store_1 = require("./store");
const auth_token_1 = require("./auth-token");
const product_image_utils_1 = require("./product-image-utils");
exports.WORKER_POSITIONS = [
    'order_worker',
    'picker_packer',
    'delivery_worker',
    'support_worker',
];
function hashPassword(password) {
    const salt = crypto_1.default.randomBytes(16).toString('hex');
    const derived = crypto_1.default.scryptSync(password, salt, 64).toString('hex');
    return `scrypt:${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
    if (!password || !storedHash || !storedHash.startsWith('scrypt:'))
        return false;
    const parts = storedHash.split(':');
    if (parts.length !== 3)
        return false;
    const [, salt, hash] = parts;
    if (!salt || !hash)
        return false;
    try {
        const derived = crypto_1.default.scryptSync(password, salt, 64);
        const storedBuf = Buffer.from(hash, 'hex');
        if (derived.length !== storedBuf.length)
            return false;
        return crypto_1.default.timingSafeEqual(derived, storedBuf);
    }
    catch {
        return false;
    }
}
function sanitizeStaff(staff) {
    const { passwordHash: _ignored, ...safe } = staff;
    void _ignored;
    return {
        ...safe,
        mainRole: safe.mainRole || (safe.role === 'admin' ? 'ADMIN' : 'WORKER'),
        position: safe.position ||
            (exports.WORKER_POSITIONS.includes(safe.role)
                ? safe.role
                : undefined),
    };
}
function sanitizeCustomer(customer) {
    const { passwordHash: _ignored, ...safe } = customer;
    void _ignored;
    return {
        ...safe,
        mainRole: 'CUSTOMER',
        isActive: safe.isActive !== false,
    };
}
function pruneExpiredSessions(db) {
    if (!Array.isArray(db.sessions)) {
        db.sessions = [];
        return true;
    }
    const now = Date.now();
    const valid = db.sessions.filter((s) => {
        if (new Date(s.expiresAt).getTime() <= now)
            return false;
        if (s.mainRole === 'CUSTOMER') {
            const cust = db.customers.find((c) => c.id === s.userId);
            return Boolean(cust && cust.isActive !== false);
        }
        const staff = db.staffAccounts.find((st) => st.id === s.userId);
        return Boolean(staff && staff.isActive);
    });
    const changed = valid.length !== db.sessions.length;
    db.sessions = valid;
    return changed;
}
function getActiveAdminSessionCount(db) {
    pruneExpiredSessions(db);
    return (db.sessions || []).some((s) => s.mainRole === 'ADMIN');
}
function resolveUserBySession(db, session) {
    if (session.mainRole === 'CUSTOMER') {
        const cust = db.customers.find((c) => c.id === session.userId);
        if (!cust || cust.isActive === false)
            return null;
        return {
            id: cust.id,
            fullName: cust.fullName,
            email: cust.email,
            phone: cust.phone,
            mainRole: 'CUSTOMER',
            role: 'customer',
            isActive: true,
        };
    }
    const staff = db.staffAccounts.find((s) => s.id === session.userId);
    if (!staff || !staff.isActive)
        return null;
    const mainRole = staff.role === 'admin' ? 'ADMIN' : 'WORKER';
    const position = exports.WORKER_POSITIONS.includes(staff.role)
        ? staff.role
        : undefined;
    return {
        id: staff.id,
        fullName: staff.fullName,
        email: staff.email,
        phone: staff.phone,
        mainRole,
        role: staff.role,
        position,
        workerCode: staff.workerCode,
        username: staff.username,
        isActive: staff.isActive,
    };
}
async function getSessionContext() {
    const db = (0, store_1.readDb)();
    const pruned = pruneExpiredSessions(db);
    if (pruned) {
        (0, store_1.writeDb)(db);
    }
    const hasActiveAdminSession = (db.sessions || []).some((s) => s.mainRole === 'ADMIN');
    const cookieStore = await (0, http_1.cookies)();
    const rawToken = cookieStore.get(auth_token_1.SESSION_COOKIE_NAME)?.value;
    const payload = (0, auth_token_1.verifySessionToken)(rawToken);
    if (!rawToken || !payload) {
        return { user: null, hasActiveAdminSession, sessionId: null };
    }
    const tokenHash = (0, auth_token_1.hashSessionToken)(rawToken);
    const dbSession = (db.sessions || []).find((s) => s.id === payload.sid && s.tokenHash === tokenHash && s.userId === payload.uid);
    if (!dbSession || new Date(dbSession.expiresAt).getTime() <= Date.now()) {
        return { user: null, hasActiveAdminSession, sessionId: null };
    }
    const user = resolveUserBySession(db, dbSession);
    if (!user) {
        return { user: null, hasActiveAdminSession, sessionId: null };
    }
    return { user, hasActiveAdminSession, sessionId: dbSession.id };
}
async function createServerSession(user, rememberMe = false) {
    const db = (0, store_1.readDb)();
    pruneExpiredSessions(db);
    const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + ttlMs);
    const sid = `sess-${Date.now()}-${crypto_1.default.randomBytes(6).toString('hex')}`;
    const token = (0, auth_token_1.signSessionToken)({
        sid,
        uid: user.id,
        mr: user.mainRole,
        r: user.role,
        pos: user.position,
        exp: expiresAt.getTime(),
    });
    const session = {
        id: sid,
        tokenHash: (0, auth_token_1.hashSessionToken)(token),
        userId: user.id,
        mainRole: user.mainRole,
        role: user.role,
        position: user.position,
        rememberMe,
        expiresAt: expiresAt.toISOString(),
        createdAt: new Date().toISOString(),
    };
    if (!Array.isArray(db.sessions))
        db.sessions = [];
    db.sessions.push(session);
    (0, store_1.writeDb)(db);
    return { token, expiresAt, session };
}
function shouldUseSecureCookie() {
    if (process.env.COOKIE_SECURE === 'true')
        return true;
    if (process.env.COOKIE_SECURE === 'false')
        return false;
    return Boolean(process.env.NODE_ENV === 'production' &&
        process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://'));
}
function attachSessionCookie(res, token, expiresAt) {
    res.cookies.set(auth_token_1.SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: shouldUseSecureCookie(),
        path: '/',
        expires: expiresAt,
    });
}
function clearSessionCookie(res) {
    res.cookies.set(auth_token_1.SESSION_COOKIE_NAME, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: shouldUseSecureCookie(),
        path: '/',
        maxAge: 0,
    });
}
async function destroySessionByToken(rawToken) {
    if (!rawToken)
        return null;
    const db = (0, store_1.readDb)();
    const tokenHash = (0, auth_token_1.hashSessionToken)(rawToken);
    const existing = (db.sessions || []).find((s) => s.tokenHash === tokenHash);
    let user = null;
    if (existing) {
        user = resolveUserBySession(db, existing);
    }
    db.sessions = (db.sessions || []).filter((s) => s.tokenHash !== tokenHash);
    (0, store_1.writeDb)(db);
    return user;
}
function revokeUserSessions(db, userId) {
    db.sessions = (db.sessions || []).filter((s) => s.userId !== userId);
}
async function requireRole(allowedMainRoles) {
    const { user } = await getSessionContext();
    if (!user) {
        return {
            ok: false,
            response: http_2.NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
        };
    }
    if (!allowedMainRoles.includes(user.mainRole)) {
        return {
            ok: false,
            response: http_2.NextResponse.json({ error: 'Forbidden: insufficient permissions.' }, { status: 403 }),
        };
    }
    return { ok: true, user };
}
function mergeAndValidateCart(existingCart, incomingCart, db) {
    const mergedMap = new Map();
    const ingest = (list) => {
        for (const raw of list) {
            if (!raw || !raw.variantId || !raw.productId)
                continue;
            const qty = Math.floor(Number(raw.quantity || 0));
            if (qty <= 0)
                continue;
            const product = db.products.find((p) => p.id === raw.productId && p.status === 'active');
            if (!product)
                continue;
            const variant = product.variants.find((v) => v.id === raw.variantId && v.status === 'active');
            if (!variant)
                continue;
            const avail = Math.max(0, variant.stockQty - variant.reservedQty);
            if (avail <= 0)
                continue;
            const key = `${product.id}::${variant.id}`;
            const existing = mergedMap.get(key);
            const combinedQty = Math.min(avail, (existing?.quantity || 0) + qty);
            mergedMap.set(key, {
                productId: product.id,
                variantId: variant.id,
                quantity: combinedQty,
                size: variant.size || raw.size,
                color: variant.color || raw.color,
            });
        }
    };
    ingest(existingCart);
    ingest(incomingCart);
    const persistedCart = Array.from(mergedMap.values());
    const items = [];
    let subtotal = 0;
    for (const entry of persistedCart) {
        const product = db.products.find((p) => p.id === entry.productId);
        const variant = product.variants.find((v) => v.id === entry.variantId);
        const department = db.departments.find((d) => d.id === product.departmentId);
        const price = variant.salePrice ?? variant.price;
        const availableStock = Math.max(0, variant.stockQty - variant.reservedQty);
        subtotal += price * entry.quantity;
        items.push({
            productId: product.id,
            variantId: variant.id,
            departmentId: product.departmentId,
            deliveryType: department?.deliveryType || 'standard',
            name: product.name,
            variantTitle: variant.title,
            price,
            unit: variant.unit,
            size: variant.size,
            color: variant.color,
            photo: (0, product_image_utils_1.getProductCardImage)(product, variant) || '',
            quantity: entry.quantity,
            availableStock,
        });
    }
    return { persistedCart, items, subtotal };
}
