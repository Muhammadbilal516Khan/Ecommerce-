"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const node_path_1 = __importDefault(require("node:path"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const http_1 = require("./http.js");
// Auth routes
const authLogin = __importStar(require("./routes/auth-login.js"));
const authRegister = __importStar(require("./routes/auth-register.js"));
const authLogout = __importStar(require("./routes/auth-logout.js"));
const authSession = __importStar(require("./routes/auth-session.js"));
const authForgotPassword = __importStar(require("./routes/auth-forgot-password.js"));
const authChangePassword = __importStar(require("./routes/auth-change-password.js"));
// Storefront & Cart routes
const storefront = __importStar(require("./routes/storefront.js"));
const cart = __importStar(require("./routes/cart.js"));
const cartMerge = __importStar(require("./routes/cart-merge.js"));
const cartValidateCoupon = __importStar(require("./routes/cart-validate-coupon.js"));
// Orders routes
const orders = __importStar(require("./routes/orders.js"));
const ordersById = __importStar(require("./routes/orders-id.js"));
// Customer routes
const customerProfile = __importStar(require("./routes/customer-profile.js"));
const customerAddresses = __importStar(require("./routes/customer-addresses.js"));
const customerReturns = __importStar(require("./routes/customer-returns.js"));
const customerSupport = __importStar(require("./routes/customer-support.js"));
// Support & Worker routes
const support = __importStar(require("./routes/support.js"));
const workerTasks = __importStar(require("./routes/worker-tasks.js"));
// Admin routes
const adminCatalog = __importStar(require("./routes/admin-catalog.js"));
const adminOperations = __importStar(require("./routes/admin-operations.js"));
const adminImagesAudit = __importStar(require("./routes/admin-images-audit.js"));
const admin_upload_1 = require("./routes/admin-upload.js");
const app = (0, express_1.default)();
const PORT = Number(process.env.PORT || 4000);
const FRONTEND_ORIGINS = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
app.set('trust proxy', 1);
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        // Allow server-to-server calls (no Origin header) and configured frontend origins
        if (!origin || FRONTEND_ORIGINS.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(null, false);
        }
    },
    credentials: true,
}));
app.use((0, cookie_parser_1.default)());
app.use(express_1.default.json({ limit: '10mb' }));
app.use(http_1.requestContextMiddleware);
// Serve admin-uploaded images directly from backend/uploads
app.use('/images/uploads', express_1.default.static(node_path_1.default.join(process.cwd(), 'uploads')));
// Health check for Docker & monitoring
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'omnimart-backend', timestamp: new Date().toISOString() });
});
// ── Auth ──────────────────────────────────────────────────────────────────────
app.post('/api/auth/login', (0, http_1.wrapRoute)(authLogin.POST));
app.post('/api/auth/register', (0, http_1.wrapRoute)(authRegister.POST));
app.post('/api/auth/logout', (0, http_1.wrapRoute)(authLogout.POST));
app.get('/api/auth/session', (0, http_1.wrapRoute)(authSession.GET));
app.post('/api/auth/forgot-password', (0, http_1.wrapRoute)(authForgotPassword.POST));
app.post('/api/auth/change-password', (0, http_1.wrapRoute)(authChangePassword.POST));
// ── Storefront ────────────────────────────────────────────────────────────────
app.get('/api/storefront', (0, http_1.wrapRoute)(storefront.GET));
// ── Cart ──────────────────────────────────────────────────────────────────────
app.get('/api/cart', (0, http_1.wrapRoute)(cart.GET));
app.put('/api/cart', (0, http_1.wrapRoute)(cart.PUT));
app.post('/api/cart/merge', (0, http_1.wrapRoute)(cartMerge.POST));
app.post('/api/cart/validate-coupon', (0, http_1.wrapRoute)(cartValidateCoupon.POST));
// ── Orders ────────────────────────────────────────────────────────────────────
app.get('/api/orders', (0, http_1.wrapRoute)(orders.GET));
app.post('/api/orders', (0, http_1.wrapRoute)(orders.POST));
app.get('/api/orders/:id', (0, http_1.wrapRoute)(ordersById.GET));
app.patch('/api/orders/:id', (0, http_1.wrapRoute)(ordersById.PATCH));
// ── Customer ──────────────────────────────────────────────────────────────────
app.get('/api/customer/profile', (0, http_1.wrapRoute)(customerProfile.GET));
app.patch('/api/customer/profile', (0, http_1.wrapRoute)(customerProfile.PATCH));
app.get('/api/customer/addresses', (0, http_1.wrapRoute)(customerAddresses.GET));
app.post('/api/customer/addresses', (0, http_1.wrapRoute)(customerAddresses.POST));
app.patch('/api/customer/addresses', (0, http_1.wrapRoute)(customerAddresses.PATCH));
app.delete('/api/customer/addresses', (0, http_1.wrapRoute)(customerAddresses.DELETE));
app.get('/api/customer/returns', (0, http_1.wrapRoute)(customerReturns.GET));
app.post('/api/customer/returns', (0, http_1.wrapRoute)(customerReturns.POST));
app.get('/api/customer/support', (0, http_1.wrapRoute)(customerSupport.GET));
app.post('/api/customer/support', (0, http_1.wrapRoute)(customerSupport.POST));
// ── Support & Worker ──────────────────────────────────────────────────────────
app.post('/api/support', (0, http_1.wrapRoute)(support.POST));
app.patch('/api/support', (0, http_1.wrapRoute)(support.PATCH));
app.get('/api/worker/tasks', (0, http_1.wrapRoute)(workerTasks.GET));
// ── Admin ─────────────────────────────────────────────────────────────────────
app.get('/api/admin/catalog', (0, http_1.wrapRoute)(adminCatalog.GET));
app.post('/api/admin/catalog', (0, http_1.wrapRoute)(adminCatalog.POST));
app.patch('/api/admin/catalog', (0, http_1.wrapRoute)(adminCatalog.PATCH));
app.delete('/api/admin/catalog', (0, http_1.wrapRoute)(adminCatalog.DELETE));
app.get('/api/admin/operations', (0, http_1.wrapRoute)(adminOperations.GET));
app.patch('/api/admin/operations', (0, http_1.wrapRoute)(adminOperations.PATCH));
app.post('/api/admin/images/audit', (0, http_1.wrapRoute)(adminImagesAudit.POST));
app.post('/api/admin/upload', admin_upload_1.uploadMiddleware, admin_upload_1.handleAdminUpload);
// Global error handler
app.use((err, _req, res, _next) => {
    console.error('[omnimart-backend]', err);
    if (!res.headersSent) {
        res.status(500).json({
            error: err instanceof Error ? err.message : 'Internal server error.',
        });
    }
});
app.listen(PORT, '0.0.0.0', () => {
    console.log(`[omnimart-backend] Listening on http://0.0.0.0:${PORT}`);
});
