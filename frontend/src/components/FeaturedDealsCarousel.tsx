'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Maximize2,
  Pause,
  Play,
  Star,
  X,
} from 'lucide-react';
import { Department, Product } from '@/lib/types';
import { getProductCardImage, getProductImages } from '@/lib/product-image-utils';
import { getColorHex } from '@/lib/colors';
import {
  getInterleavedFeaturedDeals,
  getProduct3DProfile,
  getProductVideoUrl,
} from '@/lib/product-media';
import { Product3DViewer } from './Product3DViewer';
import { ProductVideoPreview } from './ProductVideoPreview';

interface FeaturedDealsCarouselProps {
  title?: string;
  subtitle?: string;
  products: Product[];
  departments: Department[];
  currency: string;
  viewAllHref?: string;
}

type CardViewMode = 'photo' | '3d' | 'video';

export function FeaturedDealsCarousel({
  title = 'Featured Deals & Top Picks',
  subtitle = 'Interactive 3D 360° views & product showcase videos — hover to pause',
  products,
  departments,
  currency,
  viewAllHref = '/shop?sort=price-asc',
}: FeaturedDealsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Quick-view interactive 3D / Video modal
  const [modalState, setModalState] = useState<{
    product: Product;
    mode: '3d' | 'video';
  } | null>(null);

  // Interleave ALL available featured/deal products so every department appears cleanly
  const items = useMemo(() => getInterleavedFeaturedDeals(products), [products]);

  // Duplicate items once for seamless infinite looping with zero jump
  const loopItems = useMemo(() => {
    if (items.length <= 1) return items;
    return [...items, ...items];
  }, [items]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const isAutoPlaying =
    !userPaused && !hoverPaused && !touchPaused && !reducedMotion && !modalState;

  // Continuous seamless right-to-left infinite horizontal movement
  useEffect(() => {
    if (!isAutoPlaying || items.length <= 1) return;

    let rafId = 0;
    let lastTime = performance.now();
    // Smooth speed: ~46px/sec right-to-left
    const speedPxPerSec = 46;

    const tick = (now: number) => {
      const el = trackRef.current;
      if (el) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          el.scrollLeft += speedPxPerSec * dt;
          if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoPlaying, items.length]);

  // Seamless manual Previous / Next stepping
  const stepCarousel = useCallback(
    (direction: -1 | 1) => {
      const el = trackRef.current;
      if (!el) return;
      const step = 286; // card width + gap
      const halfWidth = el.scrollWidth / 2;

      if (direction === -1 && el.scrollLeft < step && halfWidth > 0) {
        el.scrollLeft += halfWidth;
      } else if (direction === 1 && halfWidth > 0 && el.scrollLeft >= halfWidth - step) {
        el.scrollLeft -= halfWidth;
      }

      el.scrollBy({
        left: direction * step,
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    },
    [reducedMotion]
  );

  // Close modal on Escape
  useEffect(() => {
    if (!modalState) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalState(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalState]);

  if (items.length === 0) return null;

  return (
    <section
      className="max-w-7xl mx-auto px-4"
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocusCapture={() => setHoverPaused(true)}
      onBlurCapture={() => setHoverPaused(false)}
      aria-roledescription="carousel"
      aria-label={title}
    >
      {/* Header + Controls */}
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2" data-public-control="true">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1a1713]">{title}</h2>
            <span className="hidden sm:inline-flex items-center gap-1 bg-[#dceceb] text-[#0b6658] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              3D &amp; Video Ready
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#6f675c] mt-0.5">
            {subtitle} · {items.length} deals live
          </p>
        </div>

        <div className="flex items-center gap-2" data-public-control="true">
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-label={userPaused ? 'Play continuous carousel' : 'Pause continuous carousel'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#f1ebe0] text-[#1a1713] text-xs font-semibold transition"
          >
            {userPaused || reducedMotion ? (
              <>
                <Play className="w-3.5 h-3.5 text-[#0b6658]" />
                <span>Play</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 text-[#0b6658]" />
                <span>Pause</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => stepCarousel(-1)}
            aria-label="Previous featured products"
            className="p-2 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#f1ebe0] text-[#1a1713] transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => stepCarousel(1)}
            aria-label="Next featured products"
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

      {/* Seamless Infinite Continuous Carousel Track */}
      <div
        ref={trackRef}
        onTouchStart={() => setTouchPaused(true)}
        onTouchEnd={() => window.setTimeout(() => setTouchPaused(false), 1800)}
        className="flex gap-4 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {loopItems.map((product, idx) => (
          <FeaturedDealCard
            key={`${product.id}-${idx}`}
            product={product}
            department={departments.find((d) => d.id === product.departmentId)}
            currency={currency}
            defaultAutoVideo={idx < 8}
            onOpenModal={(mode) => setModalState({ product, mode })}
          />
        ))}
      </div>

      {/* Interactive 3D / Video Full Preview Modal */}
      {modalState && (
        <FeaturedMediaModal
          product={modalState.product}
          initialMode={modalState.mode}
          currency={currency}
          onClose={() => setModalState(null)}
        />
      )}
    </section>
  );
}

function FeaturedDealCard({
  product,
  department,
  currency,
  defaultAutoVideo,
  onOpenModal,
}: {
  product: Product;
  department?: Department;
  currency: string;
  defaultAutoVideo: boolean;
  onOpenModal: (mode: '3d' | 'video') => void;
}) {
  const videoUrl = getProductVideoUrl(product.id);
  const profile3D = getProduct3DProfile(product);

  const variants = Array.isArray(product.variants) ? product.variants.filter(Boolean) : [];
  const firstAvailable =
    variants.find((v) => v.status === 'active' && v.stockQty - v.reservedQty > 0) || variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(firstAvailable?.id || '');
  const [viewMode, setViewMode] = useState<CardViewMode>(
    videoUrl && defaultAutoVideo ? 'video' : 'photo'
  );

  const activeVariant = variants.find((v) => v.id === selectedVariantId) || firstAvailable;
  const gallery = getProductImages(product, activeVariant);
  const primaryImg = getProductCardImage(product, activeVariant);
  const secondaryImg = gallery[2] || gallery[1] || primaryImg;

  const price =
    activeVariant?.salePrice ?? activeVariant?.price ?? product.salePrice ?? product.basePrice;
  const originalPrice = activeVariant?.price ?? product.basePrice;
  const discountPct =
    price < originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  const colorVariants = useMemo(() => {
    const seen = new Set<string>();
    const out: typeof variants = [];
    for (const v of variants) {
      if (v.color && !seen.has(v.color)) {
        seen.add(v.color);
        out.push(v);
      }
    }
    return out;
  }, [variants]);

  const accentHex = getColorHex(activeVariant?.color, activeVariant?.colorHex);

  return (
    <article className="shrink-0 w-[262px] sm:w-[270px] bg-white rounded-2xl border border-[#e6dfd2] p-3 flex flex-col justify-between gap-2.5 hover:shadow-lg hover:border-[#0b6658]/50 hover:-translate-y-0.5 transition duration-200 group">
      {/* Media Viewport: Photo | 3D 360° | Video */}
      <div className="relative aspect-square rounded-xl overflow-hidden bg-[#faf9f6]">
        {viewMode === '3d' && primaryImg ? (
          <Product3DViewer
            imageUrl={primaryImg}
            secondaryImageUrl={secondaryImg}
            productName={product.name}
            modelType={profile3D.modelType}
            accentHex={accentHex}
            compact
          />
        ) : viewMode === 'video' && videoUrl ? (
          <ProductVideoPreview
            videoUrl={videoUrl}
            posterUrl={primaryImg}
            productName={product.name}
            autoPlayWhenVisible
          />
        ) : (
          <Link href={`/product/${product.slug}`} className="block relative w-full h-full">
            {primaryImg ? (
              <Image
                src={primaryImg}
                alt={product.name}
                fill
                unoptimized
                loading="lazy"
                sizes="270px"
                className="object-contain p-2 group-hover:scale-105 transition duration-300"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-[#6f675c]">
                No photo
              </div>
            )}
          </Link>
        )}

        {/* Discount Badge */}
        {discountPct > 0 && viewMode === 'photo' && (
          <span className="pointer-events-none absolute top-2.5 left-2.5 bg-[#b88644] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-2xs">
            -{discountPct}%
          </span>
        )}

        {/* Expand Full 3D / Video Modal Button */}
        <button
          type="button"
          data-public-control="true"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenModal(viewMode === 'video' && videoUrl ? 'video' : '3d');
          }}
          title="Open interactive 3D / Video showcase"
          aria-label={`Open full 3D preview for ${product.name}`}
          className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/95 hover:bg-white border border-[#e6dfd2] text-[#1a1713] shadow-xs transition z-10"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Bottom-Left Mode Switcher Pills */}
        <div
          data-public-control="true"
          className="absolute bottom-2 left-2 flex items-center gap-1 bg-white/92 backdrop-blur-xs border border-[#e6dfd2] rounded-full p-0.5 shadow-2xs z-10"
        >
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setViewMode('photo');
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition ${
              viewMode === 'photo'
                ? 'bg-[#1a1713] text-white'
                : 'text-[#3f3930] hover:bg-[#f1ebe0]'
            }`}
          >
            <ImageIcon className="w-2.5 h-2.5" />
            <span>Photo</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setViewMode('3d');
            }}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition ${
              viewMode === '3d'
                ? 'bg-[#0b6658] text-white'
                : 'text-[#0b6658] hover:bg-[#dceceb]/70'
            }`}
          >
            <Box className="w-2.5 h-2.5" />
            <span>3D</span>
          </button>

          {videoUrl && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setViewMode('video');
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold transition ${
                viewMode === 'video'
                  ? 'bg-[#b88644] text-white'
                  : 'text-[#8a5d1c] hover:bg-[#f5e7cd]'
              }`}
            >
              <Film className="w-2.5 h-2.5" />
              <span>Video</span>
            </button>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="space-y-1 px-0.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#0b6658] truncate">
            {department?.name.replace(' & Fresh', '').replace(' & Apparel', '') || product.brand}
          </p>
          {product.ratingCount > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#b88644] shrink-0">
              <Star className="w-3 h-3 fill-[#b88644]" />
              {product.ratingAvg.toFixed(1)}
            </span>
          )}
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="block font-bold text-sm text-[#1a1713] group-hover:text-[#0b6658] line-clamp-1 transition"
        >
          {product.name}
        </Link>

        {/* Color Swatches */}
        {colorVariants.length > 1 && (
          <div className="flex items-center gap-1.5 pt-0.5">
            {colorVariants.slice(0, 5).map((v) => (
              <button
                key={v.id}
                type="button"
                title={v.color}
                aria-label={`Preview ${v.color}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedVariantId(v.id);
                  if (viewMode === 'video') setViewMode('photo');
                }}
                className={`w-3.5 h-3.5 rounded-full border transition ${
                  activeVariant?.color === v.color
                    ? 'ring-2 ring-[#0b6658] ring-offset-1 scale-110'
                    : 'border-[#d4c8b4]'
                }`}
                style={{ backgroundColor: getColorHex(v.color, v.colorHex) }}
              />
            ))}
            {colorVariants.length > 5 && (
              <span className="text-[10px] text-[#6f675c]">+{colorVariants.length - 5}</span>
            )}
          </div>
        )}

        {/* Pricing */}
        <div className="flex items-baseline gap-2 pt-0.5">
          <span className="font-extrabold text-sm text-[#1a1713]">
            {currency} {price.toLocaleString()}
          </span>
          {discountPct > 0 && (
            <>
              <span className="text-xs text-[#9b9080] line-through">
                {currency} {originalPrice.toLocaleString()}
              </span>
              <span className="text-[10px] font-bold text-[#b88644]">-{discountPct}%</span>
            </>
          )}
        </div>
      </div>

      {/* CTA Button */}
      <Link
        href={`/product/${product.slug}`}
        className="w-full text-center bg-[#1a1713] hover:bg-[#0b6658] text-white text-xs font-semibold py-2.5 rounded-full transition"
      >
        Select Option
      </Link>
    </article>
  );
}

function FeaturedMediaModal({
  product,
  initialMode,
  currency,
  onClose,
}: {
  product: Product;
  initialMode: '3d' | 'video';
  currency: string;
  onClose: () => void;
}) {
  const videoUrl = getProductVideoUrl(product.id);
  const profile3D = getProduct3DProfile(product);
  const [mode, setMode] = useState<'3d' | 'video'>(
    initialMode === 'video' && videoUrl ? 'video' : '3d'
  );

  const firstVar =
    product.variants.find((v) => v.status === 'active' && v.stockQty - v.reservedQty > 0) ||
    product.variants[0];
  const gallery = getProductImages(product, firstVar);
  const primaryImg = getProductCardImage(product, firstVar);
  const secondaryImg = gallery[2] || gallery[1] || primaryImg;
  const price = firstVar?.salePrice ?? firstVar?.price ?? product.salePrice ?? product.basePrice;
  const accentHex = getColorHex(firstVar?.color, firstVar?.colorHex);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} interactive showcase`}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        data-public-control="true"
        className="w-full max-w-2xl bg-white rounded-3xl overflow-hidden border border-[#e6dfd2] shadow-2xl"
      >
        <div className="px-5 py-3.5 bg-[#faf7f1] border-b border-[#e6dfd2] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0b6658]">
              {profile3D.label}
            </p>
            <h3 className="font-extrabold text-sm sm:text-base text-[#1a1713]">{product.name}</h3>
          </div>

          <div className="flex items-center gap-2" data-public-control="true">
            <div className="flex items-center bg-white border border-[#dfd5c3] rounded-full p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('3d')}
                className={`px-3 py-1 rounded-full font-semibold transition ${
                  mode === '3d' ? 'bg-[#0b6658] text-white' : 'text-[#3f3930]'
                }`}
              >
                3D 360°
              </button>
              {videoUrl && (
                <button
                  type="button"
                  onClick={() => setMode('video')}
                  className={`px-3 py-1 rounded-full font-semibold transition ${
                    mode === 'video' ? 'bg-[#b88644] text-white' : 'text-[#3f3930]'
                  }`}
                >
                  Video
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="p-2 rounded-full hover:bg-[#eadfcb] text-[#1a1713]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="aspect-square max-h-[62vh] w-full p-4 bg-[#faf7f1]">
          {mode === 'video' && videoUrl ? (
            <ProductVideoPreview
              videoUrl={videoUrl}
              posterUrl={primaryImg}
              productName={product.name}
              autoPlayWhenVisible
            />
          ) : (
            <Product3DViewer
              imageUrl={primaryImg}
              secondaryImageUrl={secondaryImg}
              productName={product.name}
              modelType={profile3D.modelType}
              accentHex={accentHex}
            />
          )}
        </div>

        <div className="px-5 py-3.5 bg-white border-t border-[#e6dfd2] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#6f675c]">{product.brand}</p>
            <p className="text-base font-extrabold text-[#1a1713]">
              {currency} {price.toLocaleString()}
            </p>
          </div>
          <Link
            href={`/product/${product.slug}`}
            onClick={onClose}
            className="bg-[#1a1713] hover:bg-[#0b6658] text-white text-xs font-bold px-5 py-2.5 rounded-full transition"
          >
            Select Option &amp; Buy
          </Link>
        </div>
      </div>
    </div>
  );
}
