'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Category,
  DeliverySlot,
  DeliveryZone,
  Department,
  DepartmentDeliveryType,
  MainRole,
  Product,
  StoreSettings,
  UserRole,
  WorkerPosition,
} from '@/lib/types';

// ─── Public types ─────────────────────────────────────────────────────────────

export interface CartItem {
  productId: string;
  variantId: string;
  departmentId: string;
  deliveryType: DepartmentDeliveryType;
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

export interface AuthUserState {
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

export interface StorefrontData {
  departments: Department[];
  categories: Category[];
  products: Product[];
  deliveryZones: DeliveryZone[];
  deliverySlots: DeliverySlot[];
  coupons: {
    code: string;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    minOrderAmount: number;
  }[];
  settings: StoreSettings;
}

// ─── Context shape ────────────────────────────────────────────────────────────

interface StoreContextValue {
  // Storefront
  data: StorefrontData | null;
  loading: boolean;
  error: string | null;
  refreshStorefront: () => Promise<void>;

  // Auth
  authUser: AuthUserState | null;
  authLoading: boolean;
  hasActiveAdminSession: boolean;
  refreshAuth: () => Promise<void>;
  applyAuthLogin: (user: AuthUserState, hasAdminSession: boolean, mergedCart?: CartItem[]) => void;
  logout: () => Promise<void>;

  /**
   * Call this before any protected action (add-to-cart, buy-now, checkout).
   * Returns true when the user is an authenticated CUSTOMER — the action may proceed.
   * Returns false and redirects to login when the user is a guest.
   * returnTo defaults to the current pathname if not provided.
   */
  requireCustomerAuth: (returnTo?: string) => boolean;

  // Cart
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  updateCartQty: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;

  // Coupon
  appliedCoupon: { code: string; discountAmount: number } | null;
  couponError: string;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;

  // Cart drawer
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;

  // Delivery zone
  selectedZone: DeliveryZone | null;
  setSelectedZone: (zone: DeliveryZone) => void;

  // Wishlist
  wishlist: string[];
  toggleWishlist: (productId: string) => void;

  // Customer profile shortcut
  customerProfile: { id: string; name: string; phone: string; email: string } | null;
  setCustomerProfile: (
    profile: { id: string; name: string; phone: string; email: string } | null
  ) => void;
}

// ─── Context + storage keys ───────────────────────────────────────────────────

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const PUBLIC_AUTH_PATHS = ['/login', '/register', '/forgot-password'];
function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

const CLICKABLE_SELECTOR =
  'a[href], button, input, select, textarea, summary, label, [role="button"], [role="link"], [role="menuitem"], [role="tab"], [role="option"], [onclick], [tabindex]:not([tabindex="-1"])';

function findClickableElement(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const matched = target.closest(CLICKABLE_SELECTOR);
  if (matched instanceof HTMLElement) return matched;

  // Also catch custom interactive elements styled with cursor: pointer
  let el: Element | null = target;
  for (let depth = 0; depth < 4 && el && el !== document.body && el !== document.documentElement; depth++) {
    if (el instanceof HTMLElement) {
      try {
        if (window.getComputedStyle(el).cursor === 'pointer') {
          return el;
        }
      } catch {}
    }
    el = el.parentElement;
  }
  return null;
}

/**
 * Computes the login URL for an intercepted guest interaction, or returns null
 * when the click targets a public auth route (/login, /register, /forgot-password)
 * so the visitor navigates directly to the appropriate Login / Registration page.
 */
function resolveGuestLoginUrl(clickable: HTMLElement): string | null {
  const anchor = clickable.closest('a[href]');
  if (anchor instanceof HTMLAnchorElement) {
    const rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || rawHref === '#') return '/login';
    try {
      const url = new URL(anchor.href, window.location.origin);
      if (url.origin === window.location.origin) {
        if (isPublicAuthPath(url.pathname)) {
          return null; // Allow direct navigation to /login, /login?role=admin, /register, etc.
        }
        const dest = `${url.pathname}${url.search}${url.hash}`;
        if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
          return `/login?role=admin&redirect=${encodeURIComponent(dest)}`;
        }
        if (url.pathname === '/worker' || url.pathname.startsWith('/worker/')) {
          return `/login?role=worker&redirect=${encodeURIComponent(dest)}`;
        }
        if (url.pathname === '/' && !url.search) {
          return '/login';
        }
        return `/login?redirect=${encodeURIComponent(dest)}`;
      }
    } catch {
      return '/login';
    }
  }
  return '/login';
}

const CART_KEY = 'omnimart_cart_v1';
const COUPON_KEY = 'omnimart_coupon_v1';

// ─── Provider ─────────────────────────────────────────────────────────────────

export function StoreProvider({
  children,
  initialAuthUser = null,
  initialHasActiveAdminSession = false,
}: {
  children: React.ReactNode;
  initialAuthUser?: AuthUserState | null;
  initialHasActiveAdminSession?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();

  // Storefront
  const [data, setData] = useState<StorefrontData | null>(null);
  const [loading, setLoading] = useState(true); // matches server render → no hydration mismatch
  const [error, setError] = useState<string | null>(null);

  // Auth (seeded from server session so guest lock is active immediately with zero flash)
  const [authUser, setAuthUser] = useState<AuthUserState | null>(initialAuthUser);
  const [authLoading, setAuthLoading] = useState(false);
  const [hasActiveAdminSession, setHasActiveAdminSession] = useState(initialHasActiveAdminSession);

  // Cart
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);

  // Coupon
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState('');

  // UI
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [selectedZone, setSelectedZoneState] = useState<DeliveryZone | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Keep a ref to authUser so callbacks and capture listeners never read stale state
  const authUserRef = useRef<AuthUserState | null>(initialAuthUser);
  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  // ── Server cart sync ────────────────────────────────────────────────────────

  const syncServerCart = useCallback(async (nextCart: CartItem[]) => {
    if (authUserRef.current?.mainRole !== 'CUSTOMER') return;
    try {
      await fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: nextCart.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
            size: i.size,
            color: i.color,
          })),
        }),
      });
    } catch {
      // Ignore transient network failures
    }
  }, []);

  // ── Storefront fetch ────────────────────────────────────────────────────────

  const refreshStorefront = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/storefront', { cache: 'no-store' });
      if (res.status === 401) {
        // Not signed in: the catalog is locked. This is not an error state.
        setData(null);
        return;
      }
      if (!res.ok) {
        const p = await res.json().catch(() => null);
        const detail =
          p && typeof p === 'object' && 'error' in p && typeof p.error === 'string'
            ? p.error
            : res.statusText || 'Storefront request failed.';
        throw new Error(`Storefront (${res.status}): ${detail}`);
      }
      const payload: Partial<StorefrontData> = await res.json();
      if (!Array.isArray(payload.products)) {
        throw new Error('/api/storefront response is missing the products array.');
      }
      const json: StorefrontData = {
        departments: Array.isArray(payload.departments) ? payload.departments : [],
        categories: Array.isArray(payload.categories) ? payload.categories : [],
        products: payload.products
          .filter((p) => p && typeof p === 'object')
          .map((p) => ({
            ...p,
            photos: Array.isArray(p.photos) ? p.photos : [],
            variants: Array.isArray(p.variants) ? p.variants.filter(Boolean) : [],
          })),
        deliveryZones: Array.isArray(payload.deliveryZones) ? payload.deliveryZones : [],
        deliverySlots: Array.isArray(payload.deliverySlots) ? payload.deliverySlots : [],
        coupons: Array.isArray(payload.coupons) ? payload.coupons : [],
        settings: payload.settings as StoreSettings,
      };
      if (!json.settings || typeof json.settings !== 'object') {
        throw new Error('/api/storefront response is missing store settings.');
      }
      setData(json);
      setSelectedZoneState((prev) => {
        if (prev) {
          return json.deliveryZones.find((z) => z.id === prev.id) ?? json.deliveryZones[0] ?? null;
        }
        const saved =
          typeof window !== 'undefined' ? localStorage.getItem('omnimart_zone_id') : null;
        return (
          json.deliveryZones.find((z) => z.id === saved) ?? json.deliveryZones[0] ?? null
        );
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Auth refresh ────────────────────────────────────────────────────────────

  const refreshAuth = useCallback(async () => {
    // Only show loading state if we don't already have an SSR-hydrated user.
    if (!authUserRef.current) {
      setAuthLoading(true);
    }
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        authUserRef.current = json.user || null;
        setAuthUser(json.user || null);
        setHasActiveAdminSession(Boolean(json.hasActiveAdminSession));
        if (json.user?.mainRole === 'CUSTOMER' && Array.isArray(json.cart)) {
          setCart(json.cart);
          try {
            localStorage.setItem(CART_KEY, JSON.stringify(json.cart));
          } catch {}
        }
      }
    } catch {
      // Network error — preserve current SSR/client session to prevent spurious logouts.
    } finally {
      setAuthLoading(false);
    }
  }, []);

  // ── Mount effect: hydrate storage + kick off initial fetches ────────────────

  useEffect(() => {
    // Hydrate local storage (runs only on client, never during SSR)
    try {
      const savedCart = localStorage.getItem(CART_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedWish = localStorage.getItem('omnimart_wishlist_v1');
      if (savedWish) setWishlist(JSON.parse(savedWish));
      const savedCoupon = localStorage.getItem(COUPON_KEY);
      if (savedCoupon) setAppliedCoupon(JSON.parse(savedCoupon));
    } catch {}
    finally {
      setCartHydrated(true);
    }

    // Load storefront catalog on all non-auth pages (including public Home Page /).
    if (isPublicAuthPath(window.location.pathname)) {
      setLoading(false);
    } else {
      void refreshStorefront();
    }
    void refreshAuth();
  }, [refreshStorefront, refreshAuth]);

  // ── Ensure catalog is loaded when navigating from an auth page to the store ─

  const dataRef = useRef<StorefrontData | null>(null);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    if (!pathname || isPublicAuthPath(pathname)) return;
    if (loading || dataRef.current) return;
    void refreshStorefront();
  }, [pathname, authUser, loading, refreshStorefront]);

  // ── Centralized guest interaction lock ─────────────────────────────────────
  // Only the Home Page (/) and auth pages (/login, /register, /forgot-password)
  // are visible to unauthenticated visitors. On any non-auth page (including /),
  // clicking ANY clickable/interactive element (links, categories, More menu,
  // product cards, search bar, Add to Cart, Buy Now, Cart, buttons, etc.)
  // immediately redirects guests to the appropriate Login Page.
  // Authenticated users are never intercepted here.

  useEffect(() => {
    const goToLogin = (url?: string) => {
      if (url) {
        window.location.assign(url);
        return;
      }
      const here = `${window.location.pathname}${window.location.search}`;
      const qs = here && here !== '/' ? `?redirect=${encodeURIComponent(here)}` : '';
      window.location.replace(`/login${qs}`);
    };

    const onClickCapture = (event: MouseEvent) => {
      if (isPublicAuthPath(window.location.pathname)) return;
      if (authUserRef.current) return;
      const clickable = findClickableElement(event.target);
      if (!clickable) return;
      if (clickable.closest('[data-public-control="true"]')) return;
      const loginUrl = resolveGuestLoginUrl(clickable);
      if (!loginUrl) return; // Target is already /login, /register, or /forgot-password
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      goToLogin(loginUrl);
    };

    const onSubmitCapture = (event: SubmitEvent) => {
      if (isPublicAuthPath(window.location.pathname)) return;
      if (authUserRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      goToLogin('/login');
    };

    const onKeyDownCapture = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (isPublicAuthPath(window.location.pathname)) return;
      if (authUserRef.current) return;
      const clickable = findClickableElement(event.target);
      if (!clickable) return;
      // Only intercept Space on non-text-input controls; always intercept Enter on interactive controls
      if (
        event.key === ' ' &&
        (clickable instanceof HTMLInputElement || clickable instanceof HTMLTextAreaElement)
      ) {
        return;
      }
      const loginUrl = resolveGuestLoginUrl(clickable);
      if (!loginUrl) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      goToLogin(loginUrl);
    };

    const revalidate = async () => {
      if (document.visibilityState === 'hidden') return;
      if (isPublicAuthPath(window.location.pathname)) return;
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (!json.user) {
          authUserRef.current = null;
          setAuthUser(null);
          // On protected pages (anything other than /), kick back to /login immediately.
          // On /, stay on the Home Page in locked guest mode so any click redirects to /login.
          if (window.location.pathname !== '/') {
            goToLogin();
          }
        }
      } catch {
        // Ignore transient network failures.
      }
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) void revalidate();
    };

    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('submit', onSubmitCapture, true);
    document.addEventListener('keydown', onKeyDownCapture, true);
    document.addEventListener('visibilitychange', revalidate);
    window.addEventListener('focus', revalidate);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('submit', onSubmitCapture, true);
      document.removeEventListener('keydown', onKeyDownCapture, true);
      document.removeEventListener('visibilitychange', revalidate);
      window.removeEventListener('focus', revalidate);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  // ── Persist cart to localStorage ────────────────────────────────────────────

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart, cartHydrated]);

  // ── Coupon re-validation on cart change ─────────────────────────────────────

  useEffect(() => {
    if (!appliedCoupon || !authUser) return;
    if (cart.length === 0) {
      setAppliedCoupon(null);
      try { localStorage.removeItem(COUPON_KEY); } catch {}
      return;
    }
    let alive = true;
    const revalidate = async () => {
      try {
        const res = await fetch('/api/cart/validate-coupon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: appliedCoupon.code,
            items: cart.map((c) => ({
              productId: c.productId,
              variantId: c.variantId,
              quantity: c.quantity,
            })),
          }),
        });
        if (!alive) return;
        if (res.ok) {
          const json = await res.json();
          const next = { code: json.code, discountAmount: json.discountAmount };
          setAppliedCoupon(next);
          try { localStorage.setItem(COUPON_KEY, JSON.stringify(next)); } catch {}
        } else {
          setAppliedCoupon(null);
          try { localStorage.removeItem(COUPON_KEY); } catch {}
        }
      } catch {}
    };
    void revalidate();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart]);

  // ── requireCustomerAuth ──────────────────────────────────────────────────────
  // This is intentionally NOT a useCallback so callers always read current state.
  // It is a plain function; it doesn't call any hooks — only reads from closure.

  const requireCustomerAuth = useCallback(
    (returnTo?: string): boolean => {
      if (authUserRef.current?.mainRole === 'CUSTOMER') return true;
      // Determine where to send the user back after login
      const dest = returnTo ?? pathname ?? '/';
      router.push(`/login?role=customer&redirect=${encodeURIComponent(dest)}`);
      return false;
    },
    [router, pathname]
  );

  // ── applyAuthLogin ───────────────────────────────────────────────────────────

  const applyAuthLogin = useCallback(
    (user: AuthUserState, hasAdminSession: boolean, mergedCart?: CartItem[]) => {
      authUserRef.current = user;
      setAuthUser(user);
      setHasActiveAdminSession(hasAdminSession);
      setAuthLoading(false);
      // The catalog is locked for guests; load it now that the user is signed in.
      if (!dataRef.current) void refreshStorefront();
      if (user.mainRole === 'CUSTOMER' && Array.isArray(mergedCart)) {
        setCart(mergedCart);
        try {
          localStorage.setItem(CART_KEY, JSON.stringify(mergedCart));
        } catch {}
      }
    },
    [refreshStorefront]
  );

  // ── logout ───────────────────────────────────────────────────────────────────

  const logout = useCallback(async () => {
    const prevRole = authUserRef.current?.mainRole;
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      setHasActiveAdminSession(Boolean(json.hasActiveAdminSession));
    } catch {
      if (prevRole === 'ADMIN') setHasActiveAdminSession(false);
    }
    authUserRef.current = null;
    setAuthUser(null);
    setData(null);
    if (prevRole === 'CUSTOMER') {
      setCart([]);
      setAppliedCoupon(null);
      try {
        localStorage.removeItem(CART_KEY);
        localStorage.removeItem(COUPON_KEY);
      } catch {}
    }
    // Hard navigation: drops the client router cache so no protected page can be
    // re-shown without going back through the server-side auth check.
    const roleQuery =
      prevRole === 'ADMIN' ? '?role=admin' : prevRole === 'WORKER' ? '?role=worker' : '';
    window.location.replace(`/login${roleQuery}`);
  }, []);

  // ── Zone persistence ─────────────────────────────────────────────────────────

  const setSelectedZone = useCallback((zone: DeliveryZone) => {
    setSelectedZoneState(zone);
    try { localStorage.setItem('omnimart_zone_id', zone.id); } catch {}
  }, []);

  // ── Cart operations ───────────────────────────────────────────────────────────

  const addToCart = useCallback(
    (item: CartItem) => {
      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === item.variantId);
        const next = existing
          ? prev.map((i) =>
              i.variantId === item.variantId
                ? {
                    ...i,
                    quantity: Math.min(item.availableStock, existing.quantity + item.quantity),
                  }
                : i
            )
          : [...prev, item];
        void syncServerCart(next);
        return next;
      });
      setCartDrawerOpen(true);
    },
    [syncServerCart]
  );

  const updateCartQty = useCallback(
    (variantId: string, quantity: number) => {
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => i.variantId !== variantId)
            : prev.map((i) =>
                i.variantId === variantId
                  ? { ...i, quantity: Math.min(i.availableStock, quantity) }
                  : i
              );
        void syncServerCart(next);
        return next;
      });
    },
    [syncServerCart]
  );

  const removeFromCart = useCallback(
    (variantId: string) => {
      setCart((prev) => {
        const next = prev.filter((i) => i.variantId !== variantId);
        void syncServerCart(next);
        return next;
      });
    },
    [syncServerCart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
    try {
      localStorage.removeItem(CART_KEY);
      localStorage.removeItem(COUPON_KEY);
    } catch {}
    void syncServerCart([]);
  }, [syncServerCart]);

  // ── Coupon ────────────────────────────────────────────────────────────────────

  const applyCoupon = useCallback(
    async (code: string): Promise<boolean> => {
      setCouponError('');
      if (!code.trim()) {
        setCouponError('Please enter a coupon code.');
        return false;
      }
      try {
        const res = await fetch('/api/cart/validate-coupon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: code.trim(),
            items: cart.map((c) => ({
              productId: c.productId,
              variantId: c.variantId,
              quantity: c.quantity,
            })),
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setCouponError(json.error || 'Invalid coupon code.');
          setAppliedCoupon(null);
          return false;
        }
        const next = { code: json.code, discountAmount: json.discountAmount };
        setAppliedCoupon(next);
        try { localStorage.setItem(COUPON_KEY, JSON.stringify(next)); } catch {}
        return true;
      } catch {
        setCouponError('Could not validate coupon.');
        return false;
      }
    },
    [cart]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponError('');
    try { localStorage.removeItem(COUPON_KEY); } catch {}
  }, []);

  // ── Wishlist ──────────────────────────────────────────────────────────────────

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try { localStorage.setItem('omnimart_wishlist_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  // ── Customer profile shortcut ─────────────────────────────────────────────────

  const customerProfile =
    authUser?.mainRole === 'CUSTOMER'
      ? {
          id: authUser.id,
          name: authUser.fullName,
          phone: authUser.phone,
          email: authUser.email,
        }
      : null;

  const setCustomerProfile = useCallback(
    (profile: { id: string; name: string; phone: string; email: string } | null) => {
      if (!profile) {
        setAuthUser((prev) => (prev?.mainRole === 'CUSTOMER' ? null : prev));
        return;
      }
      setAuthUser((prev) =>
        prev?.mainRole === 'CUSTOMER'
          ? { ...prev, fullName: profile.name, phone: profile.phone, email: profile.email }
          : prev
      );
    },
    []
  );

  // ── Derived cart values ───────────────────────────────────────────────────────

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <StoreContext.Provider
      value={{
        data,
        loading,
        error,
        refreshStorefront,
        authUser,
        authLoading,
        hasActiveAdminSession,
        refreshAuth,
        applyAuthLogin,
        logout,
        requireCustomerAuth,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartCount,
        cartSubtotal,
        appliedCoupon,
        couponError,
        applyCoupon,
        removeCoupon,
        cartDrawerOpen,
        setCartDrawerOpen,
        selectedZone,
        setSelectedZone,
        wishlist,
        toggleWishlist,
        customerProfile,
        setCustomerProfile,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
