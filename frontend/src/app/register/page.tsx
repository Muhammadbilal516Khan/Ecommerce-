'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Auth3DLayout } from '@/components/Auth3DLayout';
import { useStore } from '@/components/StoreProvider';

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authUser, authLoading, applyAuthLogin } = useStore();

  const redirectParam = searchParams.get('redirect');
  const safeRedirect =
    redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
      ? redirectParam
      : null;

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [terms, setTerms] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading || !authUser) return;
    if (authUser.mainRole === 'ADMIN') router.replace('/admin');
    else if (authUser.mainRole === 'WORKER') router.replace('/worker');
    else router.replace(safeRedirect || '/');
  }, [authLoading, authUser, router, safeRedirect]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setIsError(false);

    if (!fullName.trim()) {
      setIsError(true);
      setStatusMsg('Enter your name');
      return;
    }
    if (!email.includes('@')) {
      setIsError(true);
      setStatusMsg('Enter a valid email');
      return;
    }
    if (password.length < 8) {
      setIsError(true);
      setStatusMsg('Password needs 8+ characters');
      return;
    }
    if (password !== confirm) {
      setIsError(true);
      setStatusMsg('Passwords do not match');
      return;
    }
    if (!terms) {
      setIsError(true);
      setStatusMsg('Please accept the terms');
      return;
    }

    setSubmitting(true);
    try {
      let guestCart: { productId: string; variantId: string; quantity: number; size?: string; color?: string }[] = [];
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

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          guestCart,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(json.error || 'Could not create account.');
        setSubmitting(false);
        return;
      }

      applyAuthLogin(json.user, Boolean(json.hasActiveAdminSession), json.cart);
      setIsError(false);
      setStatusMsg('Account created! Redirecting...');
      window.location.assign(safeRedirect || '/');
    } catch {
      setIsError(true);
      setStatusMsg('Network error while creating account.');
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

  return (
    <Auth3DLayout gap={14}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[14px]">
        <div className="flex flex-col gap-1.5 text-center">
          <h1 className="m-0 text-[30px] font-bold tracking-[-0.02em] text-[#1a1512]">
            Create account
          </h1>
          <p className="m-0 text-[15px] text-[#4a443e]">Sign up to start shopping</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-name" className="text-[14px] font-semibold text-[#1a1512]">
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              setStatusMsg('');
            }}
            placeholder="Your name"
            className="h-[50px] box-border px-4 rounded-[14px] border border-[#8a8278] bg-white/80 text-[16px] text-[#1a1512] placeholder:text-[#5f5a54] focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-email" className="text-[14px] font-semibold text-[#1a1512]">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setStatusMsg('');
            }}
            placeholder="you@example.com"
            className="h-[50px] box-border px-4 rounded-[14px] border border-[#8a8278] bg-white/80 text-[16px] text-[#1a1512] placeholder:text-[#5f5a54] focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-phone" className="text-[14px] font-semibold text-[#1a1512]">
            Phone (optional)
          </label>
          <input
            id="reg-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setStatusMsg('');
            }}
            placeholder="+92-300-1234567"
            className="h-[50px] box-border px-4 rounded-[14px] border border-[#8a8278] bg-white/80 text-[16px] text-[#1a1512] placeholder:text-[#5f5a54] focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-password" className="text-[14px] font-semibold text-[#1a1512]">
            Password
          </label>
          <div className="flex gap-2">
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setStatusMsg('');
              }}
              placeholder="At least 8 characters"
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

        <div className="flex flex-col gap-1.5">
          <label htmlFor="reg-confirm" className="text-[14px] font-semibold text-[#1a1512]">
            Confirm password
          </label>
          <input
            id="reg-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setStatusMsg('');
            }}
            placeholder="Repeat password"
            className="h-[50px] box-border px-4 rounded-[14px] border border-[#8a8278] bg-white/80 text-[16px] text-[#1a1512] placeholder:text-[#5f5a54] focus-visible:outline-[3px] focus-visible:outline-[#4f46e5] focus-visible:outline-offset-2"
          />
        </div>

        <label className="flex items-center gap-2 min-h-[44px] text-[14px] cursor-pointer">
          <input
            type="checkbox"
            checked={terms}
            onChange={(e) => {
              setTerms(e.target.checked);
              setStatusMsg('');
            }}
            className="w-[18px] h-[18px] accent-[#1f4bc4]"
          />
          <span>
            I agree to the{' '}
            <Link href="/policies#privacy" className="underline text-[#3730c9]">
              terms and privacy policy
            </Link>
          </span>
        </label>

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
          {submitting ? 'Creating account...' : 'Create account'}
        </button>

        <p
          role="status"
          className={`m-0 min-h-[20px] text-center text-[14px] font-medium ${
            isError ? 'text-[#9e473f]' : 'text-[#0b6658]'
          }`}
        >
          {statusMsg}
        </p>

        <p className="m-0 text-center text-[14px] text-[#4a443e]">
          Already have an account?{' '}
          <Link
            href={safeRedirect ? `/login?redirect=${encodeURIComponent(safeRedirect)}` : '/login'}
            className="font-semibold text-[#3730c9] hover:text-[#1e1a7a]"
          >
            Sign in
          </Link>
        </p>
      </form>
    </Auth3DLayout>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f7f3ea] flex items-center justify-center text-sm text-[#4a443e]">Loading registration...</div>}>
      <RegisterContent />
    </Suspense>
  );
}
