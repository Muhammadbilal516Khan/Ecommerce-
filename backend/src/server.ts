import 'dotenv/config';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { requestContextMiddleware, wrapRoute } from '@/http';

// Auth routes
import * as authLogin from '@/routes/auth-login';
import * as authRegister from '@/routes/auth-register';
import * as authLogout from '@/routes/auth-logout';
import * as authSession from '@/routes/auth-session';
import * as authForgotPassword from '@/routes/auth-forgot-password';
import * as authChangePassword from '@/routes/auth-change-password';

// Storefront & Cart routes
import * as storefront from '@/routes/storefront';
import * as cart from '@/routes/cart';
import * as cartMerge from '@/routes/cart-merge';
import * as cartValidateCoupon from '@/routes/cart-validate-coupon';

// Orders routes
import * as orders from '@/routes/orders';
import * as ordersById from '@/routes/orders-id';

// Customer routes
import * as customerProfile from '@/routes/customer-profile';
import * as customerAddresses from '@/routes/customer-addresses';
import * as customerReturns from '@/routes/customer-returns';
import * as customerSupport from '@/routes/customer-support';

// Support & Worker routes
import * as support from '@/routes/support';
import * as workerTasks from '@/routes/worker-tasks';

// Admin routes
import * as adminCatalog from '@/routes/admin-catalog';
import * as adminOperations from '@/routes/admin-operations';
import * as adminImagesAudit from '@/routes/admin-images-audit';
import { handleAdminUpload, uploadMiddleware } from '@/routes/admin-upload';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const FRONTEND_ORIGINS = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.set('trust proxy', 1);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server calls (no Origin header) and configured frontend origins
      if (!origin || FRONTEND_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(requestContextMiddleware);

// Serve admin-uploaded images directly from backend/uploads
app.use('/images/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Health check for Docker & monitoring
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'omnimart-backend', timestamp: new Date().toISOString() });
});

// ── Auth ──────────────────────────────────────────────────────────────────────
app.post('/api/auth/login', wrapRoute(authLogin.POST));
app.post('/api/auth/register', wrapRoute(authRegister.POST));
app.post('/api/auth/logout', wrapRoute(authLogout.POST));
app.get('/api/auth/session', wrapRoute(authSession.GET));
app.post('/api/auth/forgot-password', wrapRoute(authForgotPassword.POST));
app.post('/api/auth/change-password', wrapRoute(authChangePassword.POST));

// ── Storefront ────────────────────────────────────────────────────────────────
app.get('/api/storefront', wrapRoute(storefront.GET));

// ── Cart ──────────────────────────────────────────────────────────────────────
app.get('/api/cart', wrapRoute(cart.GET));
app.put('/api/cart', wrapRoute(cart.PUT));
app.post('/api/cart/merge', wrapRoute(cartMerge.POST));
app.post('/api/cart/validate-coupon', wrapRoute(cartValidateCoupon.POST));

// ── Orders ────────────────────────────────────────────────────────────────────
app.get('/api/orders', wrapRoute(orders.GET));
app.post('/api/orders', wrapRoute(orders.POST));
app.get('/api/orders/:id', wrapRoute(ordersById.GET as Parameters<typeof wrapRoute>[0]));
app.patch('/api/orders/:id', wrapRoute(ordersById.PATCH as Parameters<typeof wrapRoute>[0]));

// ── Customer ──────────────────────────────────────────────────────────────────
app.get('/api/customer/profile', wrapRoute(customerProfile.GET));
app.patch('/api/customer/profile', wrapRoute(customerProfile.PATCH));
app.get('/api/customer/addresses', wrapRoute(customerAddresses.GET));
app.post('/api/customer/addresses', wrapRoute(customerAddresses.POST));
app.patch('/api/customer/addresses', wrapRoute(customerAddresses.PATCH));
app.delete('/api/customer/addresses', wrapRoute(customerAddresses.DELETE));
app.get('/api/customer/returns', wrapRoute(customerReturns.GET));
app.post('/api/customer/returns', wrapRoute(customerReturns.POST));
app.get('/api/customer/support', wrapRoute(customerSupport.GET));
app.post('/api/customer/support', wrapRoute(customerSupport.POST));

// ── Support & Worker ──────────────────────────────────────────────────────────
app.post('/api/support', wrapRoute(support.POST));
app.patch('/api/support', wrapRoute(support.PATCH));
app.get('/api/worker/tasks', wrapRoute(workerTasks.GET));

// ── Admin ─────────────────────────────────────────────────────────────────────
app.get('/api/admin/catalog', wrapRoute(adminCatalog.GET));
app.post('/api/admin/catalog', wrapRoute(adminCatalog.POST));
app.patch('/api/admin/catalog', wrapRoute(adminCatalog.PATCH));
app.delete('/api/admin/catalog', wrapRoute(adminCatalog.DELETE));
app.get('/api/admin/operations', wrapRoute(adminOperations.GET));
app.patch('/api/admin/operations', wrapRoute(adminOperations.PATCH));
app.post('/api/admin/images/audit', wrapRoute(adminImagesAudit.POST));
app.post('/api/admin/upload', uploadMiddleware, handleAdminUpload);

// Global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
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
