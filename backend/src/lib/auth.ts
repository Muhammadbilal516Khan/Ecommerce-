import crypto from 'crypto';
import { cookies } from '@/http';
import { NextResponse } from '@/http';
import {
  AuthSession,
  CustomerAccount,
  DatabaseState,
  MainRole,
  PersistedCartItem,
  StaffAccount,
  UserRole,
  WorkerPosition,
} from './types';
import { readDb, writeDb } from './store';
import {
  hashSessionToken,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from './auth-token';
import { getProductCardImage } from './product-image-utils';

export const WORKER_POSITIONS: WorkerPosition[] = [
  'order_worker',
  'picker_packer',
  'delivery_worker',
  'support_worker',
];

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  mainRole: MainRole;
  role: UserRole;
  position?: WorkerPosition;
  workerCode?: string;
  username?: string;
  isActive: boolean;
}

export interface SessionContext {
  user: AuthenticatedUser | null;
  hasActiveAdminSession: boolean;
  sessionId: string | null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash?: string): boolean {
  if (!password || !storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hash] = parts;
  if (!salt || !hash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(hash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

export function sanitizeStaff(staff: StaffAccount): Omit<StaffAccount, 'passwordHash'> {
  const { passwordHash: _ignored, ...safe } = staff;
  void _ignored;
  return {
    ...safe,
    mainRole: safe.mainRole || (safe.role === 'admin' ? 'ADMIN' : 'WORKER'),
    position:
      safe.position ||
      (WORKER_POSITIONS.includes(safe.role as WorkerPosition)
        ? (safe.role as WorkerPosition)
        : undefined),
  };
}

export function sanitizeCustomer(customer: CustomerAccount): Omit<CustomerAccount, 'passwordHash'> {
  const { passwordHash: _ignored, ...safe } = customer;
  void _ignored;
  return {
    ...safe,
    mainRole: 'CUSTOMER',
    isActive: safe.isActive !== false,
  };
}

export function pruneExpiredSessions(db: DatabaseState): boolean {
  if (!Array.isArray(db.sessions)) {
    db.sessions = [];
    return true;
  }
  const now = Date.now();
  const valid = db.sessions.filter((s) => {
    if (new Date(s.expiresAt).getTime() <= now) return false;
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

export function getActiveAdminSessionCount(db: DatabaseState): boolean {
  pruneExpiredSessions(db);
  return (db.sessions || []).some((s) => s.mainRole === 'ADMIN');
}

export function resolveUserBySession(db: DatabaseState, session: AuthSession): AuthenticatedUser | null {
  if (session.mainRole === 'CUSTOMER') {
    const cust = db.customers.find((c) => c.id === session.userId);
    if (!cust || cust.isActive === false) return null;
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
  if (!staff || !staff.isActive) return null;
  const mainRole: MainRole = staff.role === 'admin' ? 'ADMIN' : 'WORKER';
  const position = WORKER_POSITIONS.includes(staff.role as WorkerPosition)
    ? (staff.role as WorkerPosition)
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

export async function getSessionContext(): Promise<SessionContext> {
  const db = readDb();
  const pruned = pruneExpiredSessions(db);
  if (pruned) {
    writeDb(db);
  }
  const hasActiveAdminSession = (db.sessions || []).some((s) => s.mainRole === 'ADMIN');

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(rawToken);
  if (!rawToken || !payload) {
    return { user: null, hasActiveAdminSession, sessionId: null };
  }

  const tokenHash = hashSessionToken(rawToken);
  const dbSession = (db.sessions || []).find(
    (s) => s.id === payload.sid && s.tokenHash === tokenHash && s.userId === payload.uid
  );
  if (!dbSession || new Date(dbSession.expiresAt).getTime() <= Date.now()) {
    return { user: null, hasActiveAdminSession, sessionId: null };
  }

  const user = resolveUserBySession(db, dbSession);
  if (!user) {
    return { user: null, hasActiveAdminSession, sessionId: null };
  }

  return { user, hasActiveAdminSession, sessionId: dbSession.id };
}

export async function createServerSession(
  user: AuthenticatedUser,
  rememberMe = false
): Promise<{ token: string; expiresAt: Date; session: AuthSession }> {
  const db = readDb();
  pruneExpiredSessions(db);

  const ttlMs = rememberMe ? 7 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);
  const sid = `sess-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;

  const token = signSessionToken({
    sid,
    uid: user.id,
    mr: user.mainRole,
    r: user.role,
    pos: user.position,
    exp: expiresAt.getTime(),
  });

  const session: AuthSession = {
    id: sid,
    tokenHash: hashSessionToken(token),
    userId: user.id,
    mainRole: user.mainRole,
    role: user.role,
    position: user.position,
    rememberMe,
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  };

  if (!Array.isArray(db.sessions)) db.sessions = [];
  db.sessions.push(session);
  writeDb(db);

  return { token, expiresAt, session };
}

function shouldUseSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  return Boolean(
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://')
  );
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(),
    path: '/',
    maxAge: 0,
  });
}

export async function destroySessionByToken(rawToken?: string | null): Promise<AuthenticatedUser | null> {
  if (!rawToken) return null;
  const db = readDb();
  const tokenHash = hashSessionToken(rawToken);
  const existing = (db.sessions || []).find((s) => s.tokenHash === tokenHash);
  let user: AuthenticatedUser | null = null;
  if (existing) {
    user = resolveUserBySession(db, existing);
  }
  db.sessions = (db.sessions || []).filter((s) => s.tokenHash !== tokenHash);
  writeDb(db);
  return user;
}

export function revokeUserSessions(db: DatabaseState, userId: string): void {
  db.sessions = (db.sessions || []).filter((s) => s.userId !== userId);
}

export async function requireRole(
  allowedMainRoles: MainRole[]
): Promise<{ ok: true; user: AuthenticatedUser } | { ok: false; response: NextResponse }> {
  const { user } = await getSessionContext();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }
  if (!allowedMainRoles.includes(user.mainRole)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden: insufficient permissions.' }, { status: 403 }),
    };
  }
  return { ok: true, user };
}

export interface HydratedCartItem {
  productId: string;
  variantId: string;
  departmentId: string;
  deliveryType: 'grocery' | 'standard' | 'special';
  name: string;
  variantTitle: string;
  price: number;
  unit: string;
  size?: string;
  color?: string;
  photo: string;
  quantity: number;
  availableStock: number;
}

export function mergeAndValidateCart(
  existingCart: PersistedCartItem[],
  incomingCart: PersistedCartItem[],
  db: DatabaseState
): { persistedCart: PersistedCartItem[]; items: HydratedCartItem[]; subtotal: number } {
  const mergedMap = new Map<string, PersistedCartItem>();

  const ingest = (list: PersistedCartItem[]) => {
    for (const raw of list) {
      if (!raw || !raw.variantId || !raw.productId) continue;
      const qty = Math.floor(Number(raw.quantity || 0));
      if (qty <= 0) continue;

      const product = db.products.find((p) => p.id === raw.productId && p.status === 'active');
      if (!product) continue;
      const variant = product.variants.find((v) => v.id === raw.variantId && v.status === 'active');
      if (!variant) continue;
      const avail = Math.max(0, variant.stockQty - variant.reservedQty);
      if (avail <= 0) continue;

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
  const items: HydratedCartItem[] = [];
  let subtotal = 0;

  for (const entry of persistedCart) {
    const product = db.products.find((p) => p.id === entry.productId)!;
    const variant = product.variants.find((v) => v.id === entry.variantId)!;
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
      photo: getProductCardImage(product, variant) || '',
      quantity: entry.quantity,
      availableStock,
    });
  }

  return { persistedCart, items, subtotal };
}
