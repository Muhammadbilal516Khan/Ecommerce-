'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  ShoppingCart,
  Menu,
  X,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Truck,
  LogOut,
  CheckCircle2,
  User,
} from 'lucide-react';
import { useStore } from './StoreProvider';

export function Navbar() {
  // ─── ALL HOOKS MUST BE CALLED UNCONDITIONALLY AT THE TOP ───────────────────
  // React requires every hook to run on every render in exactly the same order.
  // No hook may appear after any conditional return statement.

  const pathname = usePathname();
  const router = useRouter();

  const {
    data,
    authUser,
    hasActiveAdminSession,
    logout,
    cart,
    cartCount,
    cartSubtotal,
    appliedCoupon,
    couponError,
    applyCoupon,
    removeCoupon,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    selectedZone,
    setSelectedZone,
    requireCustomerAuth,
  } = useStore();

  // useState — all unconditional
  const [query, setQuery] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // useEffect — unconditional
  useEffect(() => {
    setMounted(true);
  }, []);

  // useMemo — ALL must be unconditional, before any early return
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !data) return [];
    return data.products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.searchTerms.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [query, data]);

  // Previously this was placed AFTER the conditional return — that broke the
  // Rules of Hooks whenever the navbar was hidden (12 hooks vs 13 hooks error).
  // It is now unconditional.
  const shipmentGroups = useMemo(
    () => new Set(cart.map((c) => c.deliveryType)).size,
    [cart],
  );

  // ─── DERIVED VALUES (not hooks, safe to compute anywhere) ──────────────────
  const isInternalPanel =
    pathname?.startsWith('/admin') || pathname?.startsWith('/worker');
  const isAuthPage =
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/register') ||
    pathname?.startsWith('/forgot-password');
  const isCheckout = pathname?.startsWith('/checkout');

  const currency =
    data?.settings.currency === 'PKR' ? 'Rs.' : data?.settings.currency || 'Rs.';
  const freeThreshold = selectedZone?.freeDeliveryThreshold ?? 2500;
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const cartPayable = Math.max(0, cartSubtotal - discountAmount);
  const showAdminLoginLink = !hasActiveAdminSession && !authUser;

  // ─── EVENT HANDLERS (not hooks) ────────────────────────────────────────────
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    router.push('/');
  };

  const handleCheckoutClick = (e: React.MouseEvent) => {
    // Guests must sign in before proceeding to checkout
    if (!authUser) {
      e.preventDefault();
      setCartDrawerOpen(false);
      router.push('/login?role=customer&redirect=/checkout');
    }
  };

  // ─── CONDITIONAL RETURNS — only after every hook has been called ────────────
  // On first SSR paint `mounted` is false on the client, so we return null to
  // avoid a server/client DOM mismatch.  Auth/internal pages never show the
  // navbar.  All hooks above have already executed unconditionally.
  if (!mounted || isInternalPanel || isAuthPage) {
    return null;
  }

  // ─── RENDER ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Top Announcement & Utility Bar */}
      <div className="bg-[#1a1713] text-[#e9e2d6] text-[11px]">
        <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <span>
            Free delivery on orders over {currency} {freeThreshold.toLocaleString()} · Easy
            returns
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[#d5cbb9]">
            <Link href="/support" className="hover:text-white transition">
              Help &amp; Support
            </Link>
            <span>·</span>
            <Link
              href={
                authUser?.mainRole === 'CUSTOMER'
                  ? '/account'
                  : '/login?role=customer&redirect=/account'
              }
              className="hover:text-white transition"
            >
              Track order
            </Link>
            <span>·</span>
            <span>EN</span>
            <span>·</span>
            <span>{data?.settings.currency || 'PKR'}</span>
            {showAdminLoginLink && (
              <>
                <span>·</span>
                <Link
                  href="/login?role=admin"
                  className="hover:text-amber-300 font-medium transition"
                >
                  Admin
                </Link>
              </>
            )}
            {!authUser && (
              <>
                <span>·</span>
                <Link
                  href="/login?role=worker"
                  className="hover:text-emerald-300 font-medium transition"
                >
                  Worker
                </Link>
              </>
            )}
            {authUser?.mainRole === 'WORKER' && (
              <>
                <span>·</span>
                <Link
                  href="/worker"
                  className="text-emerald-300 hover:underline font-medium transition"
                >
                  Worker Dashboard
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-[#faf7f1]/95 backdrop-blur-xs border-b border-[#e6dfd2]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-1.5 rounded-lg text-[#1a1713] hover:bg-[#eadfcb]/60"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link href="/" className="text-xl font-extrabold tracking-tight text-[#1a1713]">
              {data?.settings.storeName || 'OmniMart'}
              <span className="text-[#0b6658]">.</span>
            </Link>

            {isCheckout && (
              <span className="text-xs text-[#6f675c] hidden sm:inline pl-2 border-l border-[#e6dfd2]">
                Checkout ·{' '}
                {authUser ? `Signed in as ${authUser.fullName}` : 'Sign in at checkout'}
              </span>
            )}
          </div>

          {/* Desktop Nav Links */}
          {!isCheckout && (
            <nav className="hidden lg:flex items-center gap-5 text-[13px] font-medium text-[#3f3930] whitespace-nowrap">
              <Suspense fallback={null}>
                <CategoryNavLinks pathname={pathname} />
              </Suspense>
            </nav>
          )}

          {/* Pill Search — desktop */}
          {!isCheckout && (
            <div className="flex-1 max-w-xs relative hidden md:block">
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  value={query}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Search products, brands, categories..."
                  className="w-full pl-4 pr-9 py-1.5 rounded-full border border-[#dfd5c3] bg-white focus:border-[#0b6658] focus:outline-none text-xs text-[#1a1713] placeholder:text-[#9a9080]"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6f675c] hover:text-[#1a1713]"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </form>

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#e6dfd2] rounded-2xl shadow-lg overflow-hidden z-50">
                  {suggestions.map((item) => (
                    <Link
                      key={item.id}
                      href={`/product/${item.slug}`}
                      className="flex items-center justify-between px-4 py-2.5 hover:bg-[#f7f3eb] text-xs border-b last:border-b-0 border-[#f0eae0]"
                    >
                      <div>
                        <p className="font-semibold text-[#1a1713]">{item.name}</p>
                        <p className="text-[11px] text-[#6f675c]">{item.brand}</p>
                      </div>
                      <span className="font-bold text-[#0b6658]">
                        {currency} {(item.salePrice ?? item.basePrice).toLocaleString()}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-3 text-xs">
            {!isCheckout && data?.deliveryZones.length ? (
              <div className="hidden xl:flex items-center gap-1 text-[#6f675c]">
                <span>Deliver to:</span>
                <select
                  aria-label="Delivery Location"
                  value={selectedZone?.id || ''}
                  onChange={(e) => {
                    const z = data.deliveryZones.find((item) => item.id === e.target.value);
                    if (z) setSelectedZone(z);
                  }}
                  className="bg-transparent text-[#1a1713] font-semibold focus:outline-none cursor-pointer"
                >
                  {data.deliveryZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.city} ({z.area})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {authUser ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href={
                    authUser.mainRole === 'ADMIN'
                      ? '/admin'
                      : authUser.mainRole === 'WORKER'
                      ? '/worker'
                      : '/account'
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[#1a1713] hover:text-[#0b6658]"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{authUser.fullName.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  className="inline-flex items-center gap-1 text-[#6f675c] hover:text-[#9e473f] font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="font-semibold text-[#1a1713] hover:text-[#0b6658] hidden sm:inline"
              >
                Sign in
              </Link>
            )}

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-[#f1ebe0] text-[#1a1713] border border-[#dfd5c3] px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-2xs transition"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Cart ({cartCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        {!isCheckout && (
          <div className="px-4 pb-2.5 md:hidden">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, brands..."
                className="w-full pl-4 pr-9 py-2 rounded-full border border-[#dfd5c3] bg-white text-xs"
              />
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6f675c]"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Category Scroll */}
        {!isCheckout && (
          <nav
            aria-label="Categories"
            className="lg:hidden flex items-center gap-5 overflow-x-auto px-4 pb-3 text-[13px] font-medium text-[#3f3930] whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <Suspense fallback={null}>
              <CategoryNavLinks pathname={pathname} />
            </Suspense>
          </nav>
        )}

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#e6dfd2] bg-white px-4 py-3 space-y-2 text-sm">
            <Link
              href="/shop"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1 font-medium"
            >
              All Departments
            </Link>
            {data?.departments.map((d) => (
              <Link
                key={d.id}
                href={`/shop?dept=${d.slug}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 text-[#6f675c]"
              >
                {d.name}
              </Link>
            ))}
            {authUser ? (
              <>
                <Link
                  href={
                    authUser.mainRole === 'ADMIN'
                      ? '/admin'
                      : authUser.mainRole === 'WORKER'
                      ? '/worker'
                      : '/account'
                  }
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1 font-medium text-[#0b6658]"
                >
                  My Dashboard ({authUser.fullName})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="block py-1 font-medium text-[#9e473f]"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1 font-medium text-[#0b6658]"
              >
                Sign in / Register
              </Link>
            )}
            <Link
              href="/policies"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1 font-medium"
            >
              Store Policies
            </Link>
            {!authUser && (
              <div className="pt-2 border-t border-[#e6dfd2] flex gap-4 text-xs font-semibold">
                {showAdminLoginLink && (
                  <Link
                    href="/login?role=admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[#0b6658]"
                  >
                    Admin Sign in
                  </Link>
                )}
                <Link
                  href="/login?role=worker"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[#1a1713]"
                >
                  Worker Sign in
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Slide-over Cart Drawer */}
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-[#faf7f1] h-full flex flex-col shadow-2xl border-l border-[#e6dfd2]">
            <div className="px-5 py-4 bg-white border-b border-[#e6dfd2] flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg text-[#1a1713]">Your Cart ({cartCount})</h2>
                <p className="text-xs text-[#6f675c]">
                  {authUser?.mainRole === 'CUSTOMER'
                    ? 'Synced to your customer account'
                    : 'Guest cart saved automatically'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                className="p-2 rounded-full hover:bg-[#f7f3eb] text-[#6f675c]"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {cart.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <ShoppingCart className="w-12 h-12 text-[#cfc5b4] mx-auto" />
                  <p className="text-[#6f675c] font-medium text-sm">Your cart is empty</p>
                  <Link
                    href="/shop"
                    onClick={() => setCartDrawerOpen(false)}
                    className="inline-block bg-[#1a1713] text-white px-5 py-2.5 rounded-full text-xs font-semibold"
                  >
                    Start shopping
                  </Link>
                </div>
              ) : (
                <>
                  {shipmentGroups > 1 && (
                    <div className="bg-[#f5e7cd] border border-[#e3cca3] rounded-2xl p-3 text-xs text-[#5b4319] flex items-start gap-2">
                      <Truck className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Your order ships in {shipmentGroups} separate parcels based on department
                        delivery schedules.
                      </span>
                    </div>
                  )}

                  {cart.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex gap-3 p-3.5 rounded-2xl border border-[#e6dfd2] bg-white"
                    >
                      {typeof item.photo === 'string' && item.photo.trim() ? (
                        <Image
                          src={item.photo}
                          alt={item.name}
                          width={64}
                          height={64}
                          unoptimized
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#eadfcb]"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-xl shrink-0 bg-[#f1f2f3] flex items-center justify-center text-center text-[9px] font-medium text-[#73777c]">
                          No photo yet
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-[#1a1713] truncate">{item.name}</p>
                        <p className="text-xs text-[#6f675c]">
                          {item.variantTitle}
                          {item.size ? ` · Size ${item.size}` : ''}
                          {item.color ? ` · ${item.color}` : ''}
                        </p>
                        <p className="text-sm font-bold text-[#1a1713] mt-1">
                          {currency} {(item.price * item.quantity).toLocaleString()}
                        </p>

                        <div className="flex items-center justify-between mt-2">
                          <div className="flex items-center border border-[#dfd5c3] rounded-full bg-[#faf7f1]">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                              className="p-1.5 hover:bg-[#eadfcb] rounded-l-full"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                              className="p-1.5 hover:bg-[#eadfcb] rounded-r-full"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.variantId)}
                            className="text-[#9e473f] hover:text-rose-700 p-1"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-[#e6dfd2] bg-white space-y-3">
                {/* Coupon Input */}
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code (WELCOME10)"
                      className="flex-1 rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-1.5 text-xs uppercase text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void applyCoupon(couponInput)}
                      className="border border-[#0b6658] text-[#0b6658] hover:bg-[#dceceb]/40 text-xs font-semibold px-3.5 py-1.5 rounded-xl transition"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError && <p className="text-[11px] text-[#9e473f]">{couponError}</p>}
                  {appliedCoupon && (
                    <div className="flex items-center justify-between text-[11px] text-[#0b6658] font-semibold">
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {appliedCoupon.code} (-{currency}{' '}
                        {appliedCoupon.discountAmount.toLocaleString()})
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-[#9e473f] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-sm">
                  <div className="flex items-center justify-between text-xs text-[#6f675c]">
                    <span>Subtotal</span>
                    <span>
                      {currency} {cartSubtotal.toLocaleString()}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between text-xs text-[#0b6658] font-semibold">
                      <span>Coupon Discount</span>
                      <span>
                        - {currency} {discountAmount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-[#6f675c]">Estimated Total</span>
                    <span className="font-bold text-[#1a1713] text-base">
                      {currency} {cartPayable.toLocaleString()}
                    </span>
                  </div>
                </div>

                {selectedZone && (
                  <p className="text-xs text-[#6f675c]">
                    {selectedZone.city} ({selectedZone.area}):{' '}
                    {cartSubtotal >= selectedZone.freeDeliveryThreshold ? (
                      <span className="text-[#0b6658] font-semibold">
                        Free delivery unlocked
                      </span>
                    ) : (
                      <span>
                        {currency} {selectedZone.deliveryCharge} (Free over {currency}{' '}
                        {selectedZone.freeDeliveryThreshold.toLocaleString()})
                      </span>
                    )}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/shop"
                    onClick={() => setCartDrawerOpen(false)}
                    className="flex items-center justify-center border border-[#dfd5c3] text-[#1a1713] hover:bg-[#faf7f1] py-3 rounded-full font-semibold text-xs transition"
                  >
                    Continue shopping
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={(e) => {
                      setCartDrawerOpen(false);
                      handleCheckoutClick(e);
                    }}
                    className="flex items-center justify-center gap-1.5 bg-[#1a1713] hover:bg-[#2d2821] text-white py-3 rounded-full font-semibold text-xs transition"
                  >
                    <span>Checkout</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CategoryNavLinks — separate component, its own hook order is independent
// ─────────────────────────────────────────────────────────────────────────────
function CategoryNavLinks({ pathname }: { pathname: string | null }) {
  const { data } = useStore();
  const searchParams = useSearchParams();
  const [moreOpen, setMoreOpen] = useState(false);

  const activeDeptSlug = searchParams.get('dept') ?? null;

  const mainLinks = [
    { label: 'Home',           href: '/',                       deptSlug: null,           isElectronics: false },
    { label: 'Grocery',        href: '/shop?dept=grocery',      deptSlug: 'grocery',      isElectronics: false },
    { label: 'Clothing',       href: '/shop?dept=clothing',     deptSlug: 'clothing',     isElectronics: false },
    { label: 'Footwear',       href: '/shop?dept=footwear',     deptSlug: 'footwear',     isElectronics: false },
    { label: 'Electronics',    href: '/shop?dept=electronics',  deptSlug: 'electronics',  isElectronics: true  },
    { label: 'Home & Kitchen', href: '/shop?dept=home-kitchen', deptSlug: 'home-kitchen', isElectronics: false },
  ];

  const mainSlugs = new Set(['grocery', 'clothing', 'footwear', 'electronics', 'home-kitchen']);
  const moreDepts = data?.departments.filter((d) => !mainSlugs.has(d.slug)) ?? [];
  const moreActive =
    activeDeptSlug !== null && !mainSlugs.has(activeDeptSlug) && pathname === '/shop';

  return (
    <>
      {mainLinks.map((link) => {
        let active: boolean;
        if (link.label === 'Home') {
          active = pathname === '/' && activeDeptSlug === null;
        } else if (link.isElectronics) {
          active =
            (pathname?.startsWith('/category/electronics') ?? false) ||
            (pathname === '/shop' && activeDeptSlug === 'electronics');
        } else {
          active = pathname === '/shop' && activeDeptSlug === link.deptSlug;
        }

        return (
          <Link
            key={link.label}
            href={link.href}
            className={`relative py-1 hover:text-[#0b6658] transition ${
              active
                ? 'text-[#0b6658] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:bg-[#0b6658]'
                : ''
            }`}
          >
            {link.label}
          </Link>
        );
      })}

      {moreDepts.length > 0 && (
        <div
          className="relative"
          onMouseEnter={() => setMoreOpen(true)}
          onMouseLeave={() => setMoreOpen(false)}
        >
          <button
            type="button"
            className={`relative py-1 hover:text-[#0b6658] transition flex items-center gap-1 ${
              moreActive
                ? 'text-[#0b6658] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-0.5 after:bg-[#0b6658]'
                : ''
            }`}
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
          >
            More
            <svg
              className={`w-3 h-3 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
          {moreOpen && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-[#e6dfd2] rounded-2xl shadow-xl py-2 z-50 grid grid-cols-1">
              {moreDepts.map((d) => (
                <Link
                  key={d.id}
                  href={`/shop?dept=${d.slug}`}
                  onClick={() => setMoreOpen(false)}
                  className={`px-4 py-2 text-xs hover:bg-[#f7f3eb] hover:text-[#0b6658] transition ${
                    activeDeptSlug === d.slug ? 'text-[#0b6658] font-semibold' : 'text-[#3f3930]'
                  }`}
                >
                  {d.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
