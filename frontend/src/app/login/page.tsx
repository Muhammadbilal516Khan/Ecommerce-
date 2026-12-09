'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Auth3DLayout } from '@/components/Auth3DLayout';
import { useStore } from '@/components/StoreProvider';
import { MainRole } from '@/lib/types';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authUser, hasActiveAdminSession, authLoading, applyAuthLogin } = useStore();

  const requestedRole = searchParams.get('role')?.toUpperCase();
  const redirectParam = searchParams.get('redirect');
  const safeRedirect =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : null;

  // Restore the originally requested page when it belongs to the signed-in role,
  // otherwise send the user to their own dashboard / homepage.
  const destinationFor = (role: MainRole): string => {
    if (safeRedirect) {
      const p = safeRedirect.split(/[?#]/)[0];
      const isAdminPath = p === '/admin' || p.startsWith('/admin/');
      const isWorkerPath = p === '/worker' || p.startsWith('/worker/');
      const isAuthPath = ['/login', '/register', '/forgot-password'].some(
        (a) => p === a || p.startsWith(`${a}/`)
      );
      if (!isAuthPath) {
        if (role === 'ADMIN' && isAdminPath) return safeRedirect;
        if (role === 'WORKER' && isWorkerPath) return safeRedirect;
        if (role === 'CUSTOMER' && !isAdminPath && !isWorkerPath) return safeRedirect;
      }
    }
    if (role === 'ADMIN') return '/admin';
    if (role === 'WORKER') return '/worker';
    return '/';
  };

  const [roleTab, setRoleTab] = useState<MainRole>('CUSTOMER');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Sync requested role tab, strictly hiding ADMIN when an active Admin session exists
  useEffect(() => {
    if (requestedRole === 'WORKER') {
      setRoleTab('WORKER');
    } else if (requestedRole === 'ADMIN' && !hasActiveAdminSession) {
      setRoleTab('ADMIN');
    } else {
      setRoleTab('CUSTOMER');
    }
  }, [requestedRole, hasActiveAdminSession]);

  // If active Admin session starts while Admin tab was selected, drop Admin tab immediately
  useEffect(() => {
    if (hasActiveAdminSession && roleTab === 'ADMIN') {
      setRoleTab('CUSTOMER');
    }
  }, [hasActiveAdminSession, roleTab]);

  // Redirect already authenticated users straight to their dashboard
  useEffect(() => {
    if (authLoading || !authUser) return;
    router.replace(destinationFor(authUser.mainRole));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, authUser, router, safeRedirect]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setIsError(false);

    if (!identifier.trim() || !password) {
      setIsError(true);
      setStatusMsg('Enter a valid email or username and password');
      return;
    }

    setSubmitting(true);
    try {
      let guestCart: { productId: string; variantId: string; quantity: number; size?: string; color?: string }[] = [];
      if (roleTab === 'CUSTOMER') {
        try {
          const raw = localStorage.getItem('omnimart_cart_v1');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              guestCart = parsed.map((i) => ({
                productId: i.productId,
                variantId: i.variantId,
                quantity: i.quantity,
                size: i.size,
                color: i.color,
              }));
            }
          }
        } catch {
          guestCart = [];
        }
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          rememberMe,
          loginAs: roleTab,
          guestCart,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(json.error || 'Sign in failed.');
        setSubmitting(false);
        return;
      }

      applyAuthLogin(json.user, Boolean(json.hasActiveAdminSession), json.cart);
      setIsError(false);
      setStatusMsg('Signed in! Redirecting...');

      // Use full navigation so the server layout re-reads the newly set httpOnly
      // session cookie and hydrates the exact role without any stale router cache.
      const dest = destinationFor((json.user?.mainRole as MainRole) || 'CUSTOMER');
      window.location.assign(dest);
    } catch {
      setIsError(true);
      setStatusMsg('Network error while signing in.');
      setSubmitting(false);
    }
  };

  if (authLoading || authUser) {
    return (
      <Auth3DLayout>
        <div className="text-center py-8 text-sm font-medium text-[#4a443e]">
          Checking session...
        </div>
      </Auth3DLayout>
    );
  }

  const availableRoles: { id: MainRole; label: string }[] = [
    { id: 'CUSTOMER', label: 'Customer' },
    { id: 'WORKER', label: 'Worker' },
    ...(hasActiveAdminSession ? [] : [{ id: 'ADMIN' as MainRole, label: 'Admin' }]),
  ];

  return (
    <Auth3DLayout gap={18}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[16px]">
        <div className="flex flex-col gap-1.5 text-center">
          <h1 className="m-0 text-[30px] font-bold tracking-[-0.02em] text-[#1a1512]">
            Welcome back
          </h1>
          <p className="m-0 text-[15px] text-[#4a443e]">
            {roleTab === 'ADMIN'
              ? 'Sign in to Admin Dashboard'
              : roleTab === 'WORKER'
              ? 'Sign in to Worker Operations'
              : 'Sign in to continue shopping'}
          </p>
        </div>

        {/* Role Selector (Admin option hidden whenever an active Admin session exists) */}
        <div
          role="tablist"
          aria-label="Account role"
          className="flex gap-1.5 p-1 rounded-[14px] bg-white/70 border border-[#dfd5c3]"
        >
          {availableRoles.map((r) => {
            const active = roleTab === r.id;
            return (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setRoleTab(r.id);
                  setStatusMsg('');
                }}
                className={`flex-1 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#1f4bc4] text-white shadow-xs'
                    : 'text-[#4a443e] hover:bg-white/80'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="login-identifier" className="text-[14px] font-semibold text-[#1a1512]">
            {roleTab === 'CUSTOMER' ? 'Email' : 'Email or Username'}
          </label>
          <input
            id="login-identifier"
            type={roleTab === 'CUSTOMER' ? 'email' : 'text'}
            autoComplete={roleTab === 'CUSTOMER' ? 'email' : 'username'}
            value={identifier}
            onChange={(e) => {
              setIdentifier(e.target.value);
              setStatusMsg('');
            }}
            placeholder={
              roleTab === 'CUSTOMER'
                ? 'you@example.com'
                : roleTab === 'WORKER'
                ? 'worker@omnimart.pk or username'
                : 'admin@omnimart.pk'
            }
            className="h-[50px] box-border px-4 rounded-[14px] border border-[#8a8278] bg-white/80 text-[16px] text-[#1a1512] placeholder:text-[#5f5a54] focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="login-password" className="text-[14px] font-semibold text-[#1a1512]">
            Password
          </label>
          <div className="flex gap-2">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setStatusMsg('');
              }}
              placeholder="Enter password"
              className="flex-1 min-w-0 h-[50px] box-border px-4 rounded-[14px] border border-[#8a8278] bg-white/80 text-[16px] text-[#1a1512] placeholder:text-[#5f5a54] focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="w-[68px] h-[50px] rounded-[14px] border border-[#8a8278] bg-white/80 text-[14px] font-semibold text-[#1a1512] cursor-pointer focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-2 text-[14px]">
          <label className="flex items-center gap-2 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-[18px] h-[18px] accent-[#1f4bc4]"
            />
            Remember me
          </label>
          <Link
            href="/forgot-password"
            className="font-semibold text-[#3730c9] hover:text-[#1e1a7a] no-underline py-3"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="auth-btn3d h-[52px] border-0 rounded-[14px] text-[16px] font-semibold text-white cursor-pointer disabled:opacity-60 focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
          style={{
            background: 'linear-gradient(180deg, #3b68db 0%, #1b41a8 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.35), 0 6px 0 #102a72, 0 18px 26px rgba(27,65,168,0.35)',
          }}
        >
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>

        <p
          role="status"
          className={`m-0 min-h-[20px] text-center text-[14px] font-medium ${
            isError ? 'text-[#9e473f]' : 'text-[#0b6658]'
          }`}
        >
          {statusMsg}
        </p>

        {roleTab === 'CUSTOMER' ? (
          <p className="m-0 text-center text-[14px] text-[#4a443e]">
            New here?{' '}
            <Link
              href={safeRedirect ? `/register?redirect=${encodeURIComponent(safeRedirect)}` : '/register'}
              className="font-semibold text-[#3730c9] hover:text-[#1e1a7a]"
            >
              Create account
            </Link>
          </p>
        ) : (
          <p className="m-0 text-center text-[12px] text-[#5f5a54]">
            Staff &amp; worker accounts are provisioned by the store administrator.
          </p>
        )}
      </form>
    </Auth3DLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f3ea] flex items-center justify-center text-sm text-[#4a443e]">Loading sign in...</div>}>
      <LoginContent />
    </Suspense>
  );
}
