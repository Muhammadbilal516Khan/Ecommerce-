"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
const http_1 = require("../http.js");
const http_2 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const auth_token_1 = require("../lib/auth-token.js");
const store_1 = require("../lib/store.js");
exports.dynamic = 'force-dynamic';
async function POST() {
    const cookieStore = await (0, http_1.cookies)();
    const rawToken = cookieStore.get(auth_token_1.SESSION_COOKIE_NAME)?.value;
    const user = await (0, auth_1.destroySessionByToken)(rawToken);
    const db = (0, store_1.readDb)();
    if (user && (user.mainRole === 'ADMIN' || user.mainRole === 'WORKER')) {
        (0, store_1.appendAuditLog)(db, user.fullName, user.role, 'USER_LOGOUT', user.mainRole.toLowerCase(), user.id, `${user.fullName} signed out`);
        (0, store_1.writeDb)(db);
    }
    const hasActiveAdminSession = (0, auth_1.getActiveAdminSessionCount)(db);
    const res = http_2.NextResponse.json({
        ok: true,
        hasActiveAdminSession,
    });
    (0, auth_1.clearSessionCookie)(res);
    return res;
}
