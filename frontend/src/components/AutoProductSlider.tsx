'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Department, Product } from '@/lib/types';
import { getProductCardImage } from '@/lib/product-image-utils';

interface AutoProductSliderProps {
  title: string;
  subtitle?: string;
  products: Product[];
  departments: Department[];
  currency: string;
  viewAllHref?: string;
  intervalMs?: number;
}

export function AutoProductSlider({
  title,
  subtitle,
  products,
  departments,
  currency,
  viewAllHref = '/shop',
  intervalMs = 3600,
}: AutoProductSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Respect prefers-reduced-motion accessibility setting
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const items = products.slice(0, 12);

  const scrollToIndex = (nextIdx: number) => {
    const el = trackRef.current;
    if (!el || items.length === 0) return;
    const wrapped = ((nextIdx % items.length) + items.length) % items.length;
    setActiveIndex(wrapped);
    const card = el.children[wrapped] as HTMLElement | undefined;
    if (card) {
      el.scrollTo({
        left: card.offsetLeft - el.offsetLeft,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    }
  };

  // Automatic smooth horizontal advancement
  useEffect(() => {
    if (paused || reducedMotion || items.length <= 1) return;
    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 10) return;

      // If near the end, smoothly loop back to start; otherwise advance one card width
      const firstCard = el.children[0] as HTMLElement | undefined;
      const step = (firstCard?.offsetWidth || 240) + 16;
      if (el.scrollLeft >= maxScroll - 24) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
        setActiveIndex(0);
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
        setActiveIndex((prev) => (prev + 1) % items.length);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, items.length, intervalMs]);

  if (items.length === 0) return null;

  return (
    <section
      className="max-w-7xl mx-auto px-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={title}
    >
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#1a1713]">{title}</h2>
          {subtitle && <p className="text-xs sm:text-sm text-[#6f675c] mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume auto-sliding' : 'Pause auto-sliding'}
            className="p-2 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#f1ebe0] text-[#3f3930] transition"
          >
            {paused || reducedMotion ? (
              <Play className="w-3.5 h-3.5" />
            ) : (
              <Pause className="w-3.5 h-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Previous slide"
            className="p-2 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#f1ebe0] text-[#1a1713] transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="Next slide"
            className="p-2 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#f1ebe0] text-[#1a1713] transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <Link
            href={viewAllHref}
            className="ml-1 text-xs font-semibold text-[#1a1713] hover:text-[#0b6658] transition"
          >
            View all
          </Link>
        </div>
      </div>

      {/* Horizontal Smooth Slider Track */}
      <div
        ref={trackRef}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((product) => {
          const dept = departments.find((d) => d.id === product.departmentId);
          const firstVar =
            product.variants.find((v) => v.status === 'active' && v.stockQty - v.reservedQty > 0) ||
            product.variants[0];
          const img = getProductCardImage(product, firstVar);
          const price = firstVar?.salePrice ?? firstVar?.price ?? product.salePrice ?? product.basePrice;
          const orig = firstVar?.price ?? product.basePrice;
          const discount = price < orig ? Math.round(((orig - price) / orig) * 100) : 0;
          const colorCount = new Set(product.variants.map((v) => v.color).filter(Boolean)).size;

          return (
            <Link
              key={product.id}
              href={`/product/${product.slug}`}
              className="snap-start shrink-0 w-[210px] sm:w-[240px] bg-white rounded-2xl border border-[#e6dfd2] p-3 hover:shadow-md hover:border-[#0b6658]/50 transition flex flex-col justify-between gap-2.5 group"
            >
              <div className="relative aspect-square rounded-xl overflow-hidden bg-[#faf9f6]">
                {img ? (
                  <Image
                    src={img}
                    alt={product.name}
                    fill
                    unoptimized
                    sizes="240px"
                    className="object-contain p-1.5 group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-[#6f675c]">
                    No photo
                  </div>
                )}
                {discount > 0 && (
                  <span className="absolute top-2 left-2 bg-[#b88644] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    -{discount}%
                  </span>
                )}
                {colorCount > 1 && (
                  <span className="absolute bottom-2 right-2 bg-white/95 border border-[#e6dfd2] text-[#1a1713] text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    {colorCount} colors
                  </span>
                )}
              </div>

              <div className="space-y-0.5 px-0.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#0b6658] truncate">
                  {dept?.name.replace(' & Fresh', '').replace(' & Apparel', '') || product.brand}
                </p>
                <h3 className="text-xs sm:text-sm font-bold text-[#1a1713] group-hover:text-[#0b6658] line-clamp-1">
                  {product.name}
                </h3>
                <div className="flex items-baseline gap-1.5 pt-0.5">
                  <span className="text-sm font-extrabold text-[#1a1713]">
                    {currency} {price.toLocaleString()}
                  </span>
                  {discount > 0 && (
                    <span className="text-[11px] text-[#9b9080] line-through">
                      {currency} {orig.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
