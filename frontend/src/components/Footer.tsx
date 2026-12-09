'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from './StoreProvider';

export function Footer() {
  const pathname = usePathname();
  const { data, authUser, hasActiveAdminSession } = useStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (
    !mounted ||
    pathname?.startsWith('/admin') ||
    pathname?.startsWith('/worker') ||
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/register') ||
    pathname?.startsWith('/forgot-password')
  ) {
    return null;
  }

  const showAdminLoginLink = !hasActiveAdminSession && !authUser;

  return (
    <footer className="bg-[#1a1713] text-[#d5cbb9] mt-14">
      <div className="max-w-7xl mx-auto px-4 py-7 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-6">
          <Link href="/" className="text-white font-bold text-sm">
            {data?.settings.storeName || 'OmniMart'}
          </Link>
          <nav className="flex flex-wrap items-center gap-5">
            <Link href="/policies#about" className="hover:text-white transition">About Us</Link>
            <Link href="/support" className="hover:text-white transition">Contact</Link>
            <Link href="/policies#faqs" className="hover:text-white transition">FAQs</Link>
            <Link href="/policies#delivery" className="hover:text-white transition">Delivery Policy</Link>
            <Link href="/policies#returns" className="hover:text-white transition">Returns &amp; Refunds</Link>
            <Link href="/policies#privacy" className="hover:text-white transition">Privacy</Link>
            <Link href="/policies#privacy" className="hover:text-white transition">Terms</Link>
          </nav>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-[#9b9080]">
          {showAdminLoginLink && (
            <Link href="/login?role=admin" className="hover:text-amber-300 transition">
              Admin Sign in
            </Link>
          )}
          {!authUser && (
            <Link href="/login?role=worker" className="hover:text-emerald-300 transition">
              Worker Sign in
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
