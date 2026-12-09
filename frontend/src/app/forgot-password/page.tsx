'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Auth3DLayout } from '@/components/Auth3DLayout';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setIsError(false);

    if (!email.includes('@')) {
      setIsError(true);
      setStatusMsg('Enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setIsError(true);
        setStatusMsg(json.error || 'Could not submit reset request.');
      } else {
        setIsError(false);
        setStatusMsg(json.message);
      }
    } catch {
      setIsError(true);
      setStatusMsg('Network error submitting request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Auth3DLayout gap={18}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[18px]">
        <div className="flex flex-col gap-1.5 text-center">
          <h1 className="m-0 text-[28px] font-bold tracking-[-0.02em] text-[#1a1512]">
            Reset password
          </h1>
          <p className="m-0 text-[14px] text-[#4a443e]">
            Enter your account email to log a password reset request
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="reset-email" className="text-[14px] font-semibold text-[#1a1512]">
            Email
          </label>
          <input
            id="reset-email"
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
          {submitting ? 'Submitting...' : 'Submit reset request'}
        </button>

        <p
          role="status"
          className={`m-0 min-h-[20px] text-center text-[13px] font-medium ${
            isError ? 'text-[#9e473f]' : 'text-[#0b6658]'
          }`}
        >
          {statusMsg}
        </p>

        <p className="m-0 text-center text-[14px] text-[#4a443e]">
          Remembered it?{' '}
          <Link href="/login" className="font-semibold text-[#3730c9] hover:text-[#1e1a7a]">
            Back to sign in
          </Link>
        </p>
      </form>
    </Auth3DLayout>
  );
}
