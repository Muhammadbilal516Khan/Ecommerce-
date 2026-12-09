'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Box, ChevronLeft, ChevronRight, Film, Heart, Image as ImageIcon, Maximize2, X, ZoomIn } from 'lucide-react';
import type { Model3DType } from '@/lib/product-media';
import { Product3DViewer } from './Product3DViewer';
import { ProductVideoPreview } from './ProductVideoPreview';

interface ProductGalleryProps {
  images: string[];
  productName: string;
  activeColor?: string;
  accentHex?: string;
  modelType?: Model3DType;
  videoUrl?: string | null;
  isWished: boolean;
  onToggleWishlist: () => void;
}

const VIEW_LABELS = ['Front View', 'Close-up Detail', 'Alternate Angle', 'Studio View'];

export function ProductGallery({
  images,
  productName,
  activeColor,
  accentHex,
  modelType = 'package',
  videoUrl,
  isWished,
  onToggleWishlist,
}: ProductGalleryProps) {
  // Always deduplicate so no thumbnail is ever repeated.
  const uniqueImages = Array.from(new Set(images.filter((src) => typeof src === 'string' && src.trim())));
  const [activeIdx, setActiveIdx] = useState(0);
  const [mediaTab, setMediaTab] = useState<'photo' | '3d' | 'video'>('photo');
  const [isZooming, setIsZooming] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Reset to first image whenever the image set changes (e.g. user selects another color)
  const imageKey = uniqueImages.join('|');
  useEffect(() => {
    setActiveIdx(0);
    setIsZooming(false);
    setMediaTab('photo');
  }, [imageKey]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && uniqueImages.length > 1) {
        setActiveIdx((i) => (i + 1) % uniqueImages.length);
      }
      if (e.key === 'ArrowLeft' && uniqueImages.length > 1) {
        setActiveIdx((i) => (i - 1 + uniqueImages.length) % uniqueImages.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, uniqueImages.length]);

  const safeIdx = activeIdx < uniqueImages.length ? activeIdx : 0;
  const activeImage = uniqueImages[safeIdx] || '';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomPos({ x, y });
  };

  const goPrev = () => {
    if (uniqueImages.length <= 1) return;
    setActiveIdx((i) => (i - 1 + uniqueImages.length) % uniqueImages.length);
  };

  const goNext = () => {
    if (uniqueImages.length <= 1) return;
    setActiveIdx((i) => (i + 1) % uniqueImages.length);
  };

  return (
    <div className="space-y-3">
      {/* Media Mode Switcher: Studio Photos | Interactive 3D 360° | Video */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMediaTab('photo')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            mediaTab === 'photo'
              ? 'bg-[#1a1713] text-white border-[#1a1713]'
              : 'bg-white text-[#3f3930] border-[#dfd5c3] hover:border-[#1a1713]'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Photos ({uniqueImages.length})</span>
        </button>

        {activeImage && (
          <button
            type="button"
            onClick={() => setMediaTab('3d')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              mediaTab === '3d'
                ? 'bg-[#0b6658] text-white border-[#0b6658]'
                : 'bg-white text-[#0b6658] border-[#b8d8d6] hover:bg-[#dceceb]/40'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D 360° View</span>
          </button>
        )}

        {videoUrl && (
          <button
            type="button"
            onClick={() => setMediaTab('video')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              mediaTab === 'video'
                ? 'bg-[#b88644] text-white border-[#b88644]'
                : 'bg-white text-[#8a5d1c] border-[#e3cca3] hover:bg-[#f5e7cd]/60'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Product Video</span>
          </button>
        )}
      </div>

      {/* Main Viewport */}
      {mediaTab === '3d' && activeImage ? (
        <div className="aspect-square rounded-2xl overflow-hidden border border-[#e6dfd2] shadow-2xs">
          <Product3DViewer
            imageUrl={uniqueImages[0] || activeImage}
            secondaryImageUrl={uniqueImages[2] || uniqueImages[1] || activeImage}
            productName={productName}
            modelType={modelType}
            accentHex={accentHex}
          />
        </div>
      ) : mediaTab === 'video' && videoUrl ? (
        <div className="aspect-square rounded-2xl overflow-hidden border border-[#e6dfd2] shadow-2xs">
          <ProductVideoPreview
            videoUrl={videoUrl}
            posterUrl={uniqueImages[0] || activeImage}
            productName={productName}
            autoPlayWhenVisible
          />
        </div>
      ) : (
      /* Main Studio Image Frame with Hover Zoom */
      <div
        className="group relative aspect-square rounded-2xl overflow-hidden border border-[#e6dfd2] bg-white shadow-2xs select-none"
        onMouseEnter={() => activeImage && setIsZooming(true)}
        onMouseLeave={() => setIsZooming(false)}
        onMouseMove={handleMouseMove}
      >
        {activeImage ? (
          <div
            onClick={() => setLightboxOpen(true)}
            className="relative w-full h-full cursor-zoom-in"
          >
            <Image
              key={activeImage}
              src={activeImage}
              alt={`${productName}${activeColor ? ` in ${activeColor}` : ''} — ${VIEW_LABELS[safeIdx] || `View ${safeIdx + 1}`}`}
              fill
              unoptimized
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-contain p-3 transition-transform duration-200 ease-out"
              style={
                isZooming
                  ? {
                      transform: 'scale(2.15)',
                      transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    }
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-base font-medium text-[#6f675c] bg-[#faf9f6]">
            Photo unavailable
          </div>
        )}

        {/* Active Color + View Badge */}
        {activeImage && (
          <div className="absolute top-3.5 left-3.5 flex items-center gap-1.5 pointer-events-none">
            {activeColor && (
              <span className="bg-[#1a1713]/85 text-white text-[11px] font-semibold px-3 py-1 rounded-full backdrop-blur-xs">
                {activeColor}
              </span>
            )}
            {uniqueImages.length > 1 && (
              <span className="bg-white/90 text-[#3f3930] border border-[#e6dfd2] text-[10px] font-semibold px-2.5 py-1 rounded-full">
                {VIEW_LABELS[safeIdx] || `View ${safeIdx + 1}`}
              </span>
            )}
          </div>
        )}

        {/* Top-Right Controls: Wishlist + Fullscreen Zoom */}
        <div className="absolute top-3.5 right-3.5 flex flex-col gap-2 z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist();
            }}
            className="p-2.5 rounded-full bg-white/95 shadow-xs hover:bg-white border border-[#e6dfd2] transition"
            aria-label="Save to wishlist"
          >
            <Heart
              className={`w-4 h-4 ${
                isWished ? 'fill-[#9e473f] text-[#9e473f]' : 'text-[#3f3930]'
              }`}
            />
          </button>
          {activeImage && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(true);
              }}
              className="p-2.5 rounded-full bg-white/95 shadow-xs hover:bg-white border border-[#e6dfd2] text-[#3f3930] transition"
              aria-label="Open fullscreen zoom"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Hover Zoom Hint */}
        {activeImage && !isZooming && (
          <span className="hidden sm:inline-flex items-center gap-1.5 absolute bottom-3.5 right-3.5 bg-white/90 text-[#5a5246] border border-[#e6dfd2] text-[11px] font-medium px-2.5 py-1 rounded-full pointer-events-none">
            <ZoomIn className="w-3.5 h-3.5 text-[#0b6658]" />
            Hover to zoom
          </span>
        )}

        {/* Prev / Next Arrows */}
        {uniqueImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white border border-[#e6dfd2] text-[#1a1713] shadow-xs transition opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white border border-[#e6dfd2] text-[#1a1713] shadow-xs transition opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
      )}

      {/* User-Controlled Thumbnail Strip (Deduplicated) */}
      {mediaTab === 'photo' && uniqueImages.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
          {uniqueImages.slice(0, 5).map((src, idx) => {
            const isActive = safeIdx === idx;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`group relative aspect-square rounded-xl overflow-hidden border-2 transition bg-white ${
                  isActive
                    ? 'border-[#0b6658] ring-2 ring-[#0b6658]/20'
                    : 'border-[#e6dfd2] hover:border-[#1a1713]'
                }`}
                aria-label={`Show ${VIEW_LABELS[idx] || `view ${idx + 1}`}`}
                aria-current={isActive ? 'true' : undefined}
              >
                <Image
                  src={src}
                  alt={`${productName} ${VIEW_LABELS[idx] || `view ${idx + 1}`}`}
                  fill
                  unoptimized
                  sizes="100px"
                  className="object-contain p-1"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} zoomed preview`}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#e6dfd2]"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e6dfd2] bg-[#faf7f1]">
              <div>
                <p className="font-bold text-sm text-[#1a1713]">{productName}</p>
                <p className="text-xs text-[#6f675c]">
                  {activeColor ? `${activeColor} · ` : ''}
                  {VIEW_LABELS[safeIdx] || `View ${safeIdx + 1}`} ({safeIdx + 1}/{uniqueImages.length})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-full hover:bg-[#eadfcb] text-[#1a1713]"
                aria-label="Close zoom preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-square max-h-[72vh] w-full bg-white">
              <Image
                src={activeImage}
                alt={`${productName} zoomed`}
                fill
                unoptimized
                sizes="(max-width: 1024px) 100vw, 768px"
                className="object-contain p-4"
              />
              {uniqueImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous zoomed image"
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/95 border border-[#e6dfd2] shadow-md text-[#1a1713] hover:bg-[#faf7f1]"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next zoomed image"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/95 border border-[#e6dfd2] shadow-md text-[#1a1713] hover:bg-[#faf7f1]"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {uniqueImages.length > 1 && (
              <div className="flex items-center justify-center gap-2 p-3 bg-[#faf7f1] border-t border-[#e6dfd2]">
                {uniqueImages.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`relative w-14 h-14 rounded-lg overflow-hidden border-2 bg-white ${
                      safeIdx === idx ? 'border-[#0b6658]' : 'border-[#e6dfd2]'
                    }`}
                  >
                    <Image src={src} alt="" fill unoptimized className="object-contain p-0.5" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
