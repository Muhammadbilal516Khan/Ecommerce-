'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { CalendarClock, Check, Ruler, ShieldCheck, Star, Truck } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { ProductCard } from '@/components/ProductCard';
import { ProductGallery } from '@/components/ProductGallery';
import { StorefrontLoadError } from '@/components/StorefrontLoadError';
import { getColorHex } from '@/lib/colors';
import { getProductImages } from '@/lib/product-image-utils';
import { getProduct3DProfile, getProductVideoUrl } from '@/lib/product-media';

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const {
    data,
    loading,
    error,
    refreshStorefront,
    addToCart,
    selectedZone,
    wishlist,
    toggleWishlist,
    requireCustomerAuth,
  } = useStore();

  const product = useMemo(
    () =>
      data?.products.find((p) => p.slug === params.slug || p.id === params.slug) || null,
    [data, params.slug]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [selectionError, setSelectionError] = useState('');

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-[#6f675c]">Loading product...</div>
    );
  }
  if (!data) return <StorefrontLoadError error={error} onRetry={refreshStorefront} />;

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#1a1713]">Product not found</h1>
        <p className="text-[#6f675c]">This item may have been archived or moved.</p>
        <Link
          href="/shop"
          className="inline-block bg-[#1a1713] text-white px-6 py-2.5 rounded-full text-sm font-semibold"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const department = data.departments.find((d) => d.id === product.departmentId);
  const category = data.categories.find((c) => c.id === product.categoryId);
  const currency = data.settings.currency === 'PKR' ? 'Rs.' : data.settings.currency;

  const variants = Array.isArray(product.variants) ? product.variants.filter(Boolean) : [];
  const uniqueColors = Array.from(
    new Set(variants.map((v) => v.color).filter(Boolean) as string[])
  );

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ||
    variants.find((v) => v.status === 'active' && v.stockQty - v.reservedQty > 0) ||
    variants[0];

  const activeColor = activeVariant?.color || '';
  const activeSize = activeVariant?.size || '';
  const availableQty = activeVariant
    ? Math.max(0, activeVariant.stockQty - activeVariant.reservedQty)
    : 0;
  const isAvailable = Boolean(
    activeVariant && activeVariant.status === 'active' && availableQty > 0
  );
  const effectivePrice =
    activeVariant?.salePrice ??
    activeVariant?.price ??
    product.salePrice ??
    product.basePrice;
  const originalPrice = activeVariant?.price ?? product.basePrice;
  const savingsAmt = Math.max(0, originalPrice - effectivePrice);
  const savingsPct =
    originalPrice > 0 && savingsAmt > 0
      ? Math.round((savingsAmt / originalPrice) * 100)
      : 0;

  // Filter sizes/options to the active color when the product has both colors & multiple options
  const optionsForActiveColor =
    uniqueColors.length > 0 && activeColor
      ? variants.filter((v) => v.color === activeColor)
      : variants;

  const hasDistinctSizes = optionsForActiveColor.some((v) => Boolean(v.size));
  const optionLabel = (() => {
    if (product.sizeGuideType === 'footwear') return 'Shoe Size';
    if (product.sizeGuideType === 'clothing') return 'Size';
    if (department?.slug === 'electronics' || department?.slug === 'mobiles-accessories') return 'Storage / Model';
    if (department?.slug === 'grocery') return 'Weight / Pack';
    if (department?.slug === 'beauty-personal-care') return 'Shade / Size';
    if (hasDistinctSizes) return 'Size';
    return 'Option / Variant';
  })();

  const handleSelectColor = (col: string) => {
    setSelectionError('');
    // Prefer preserving the current size in the newly selected color if in stock
    const sameSizeInStock = activeSize
      ? variants.find(
          (v) =>
            v.color === col &&
            v.size === activeSize &&
            v.status === 'active' &&
            v.stockQty - v.reservedQty > 0
        )
      : undefined;
    const anyInStock = variants.find(
      (v) =>
        v.color === col &&
        v.status === 'active' &&
        v.stockQty - v.reservedQty > 0
    );
    const sameSizeFallback = activeSize
      ? variants.find((v) => v.color === col && v.size === activeSize)
      : undefined;
    const matched =
      sameSizeInStock ||
      anyInStock ||
      sameSizeFallback ||
      variants.find((v) => v.color === col);

    if (matched) {
      setSelectedVariantId(matched.id);
      setQuantity(1);
    }
  };

  const alternatives = data.products
    .filter((p) => p.id !== product.id && p.departmentId === product.departmentId)
    .slice(0, 3);

  const galleryImages = getProductImages(product, activeVariant);

  /**
   * handleAdd — called by both "Add to cart" and "Buy now".
   * Redirects guests to login, returning them to this product page after sign-in.
   */
  const handleAdd = (buyNow: boolean) => {
    if (!activeVariant || !isAvailable) {
      setSelectionError('Please select an available variant before continuing.');
      return;
    }
    setSelectionError('');

    // Gate: redirect guests to login, return to this product page afterwards
    if (!requireCustomerAuth(`/product/${product.slug}`)) return;

    addToCart({
      productId: product.id,
      variantId: activeVariant.id,
      departmentId: product.departmentId,
      deliveryType: department?.deliveryType || 'standard',
      name: product.name,
      variantTitle: activeVariant.title,
      price: effectivePrice,
      unit: activeVariant.unit,
      size: activeVariant.size,
      color: activeVariant.color,
      photo: galleryImages[0] || '',
      quantity: Math.min(quantity, availableQty),
      availableStock: availableQty,
    });

    if (buyNow) {
      router.push('/checkout');
    }
  };

  const isWished = wishlist.includes(product.id);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Breadcrumbs */}
      <div className="text-xs text-[#6f675c] flex items-center gap-2">
        <Link href="/" className="hover:text-[#1a1713]">
          Home
        </Link>
        <span>/</span>
        {department && (
          <>
            <Link href={`/shop?dept=${department.slug}`} className="hover:text-[#1a1713]">
              {department.name}
            </Link>
            <span>/</span>
          </>
        )}
        {category && (
          <>
            <span>{category.name}</span>
            <span>/</span>
          </>
        )}
        <span className="text-[#1a1713] font-medium">{product.name}</span>
      </div>

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Left — Amazon/Daraz-style image gallery with 3D 360°, Video, hover zoom & lightbox */}
        <ProductGallery
          images={galleryImages}
          productName={product.name}
          activeColor={activeColor}
          accentHex={getColorHex(activeVariant?.color, activeVariant?.colorHex)}
          modelType={getProduct3DProfile(product).modelType}
          videoUrl={getProductVideoUrl(product.id)}
          isWished={isWished}
          onToggleWishlist={() => toggleWishlist(product.id)}
        />

        {/* Right — product info */}
        <div className="space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0b6658]">
                {product.brand}
              </p>
              {activeVariant?.variantCode && (
                <span className="text-[11px] font-mono text-[#6f675c] bg-[#faf7f1] border border-[#e6dfd2] px-2.5 py-0.5 rounded-full">
                  SKU: {activeVariant.variantCode}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1a1713] mt-1">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-baseline gap-3 mt-3">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#1a1713]">
                {currency} {effectivePrice.toLocaleString()}
              </span>
              {savingsAmt > 0 && (
                <>
                  <span className="text-base text-[#9b9080] line-through">
                    {currency} {originalPrice.toLocaleString()}
                  </span>
                  <span className="text-xs font-bold bg-[#b88644] text-white px-2.5 py-0.5 rounded-full">
                    Save {savingsPct}%
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  isAvailable ? 'text-[#0b6658]' : 'text-[#9e473f]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isAvailable ? 'bg-[#0b6658]' : 'bg-[#9e473f]'
                  }`}
                />
                {isAvailable
                  ? `In stock (${availableQty} available) · ${
                      department?.deliveryType === 'grocery'
                        ? 'Same-day delivery'
                        : 'Ships within 1–2 days'
                    }`
                  : 'Currently out of stock'}
              </span>
              {product.ratingCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[#b88644] font-semibold">
                  <Star className="w-3.5 h-3.5 fill-[#b88644]" />
                  {product.ratingAvg.toFixed(1)} ({product.ratingCount} reviews)
                </span>
              )}
            </div>
          </div>

          {/* Dynamic Color Swatches */}
          {uniqueColors.length > 0 && (
            <div className="space-y-2.5 pt-1 border-t border-[#efe8dc]">
              <p className="text-xs font-semibold text-[#1a1713]">
                Color:{' '}
                <span className="font-bold text-[#0b6658]">{activeColor}</span>
                <span className="ml-2 font-normal text-[#6f675c]">
                  ({uniqueColors.length} {uniqueColors.length === 1 ? 'option' : 'colors'})
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {uniqueColors.map((col) => {
                  const colorVars = variants.filter((v) => v.color === col);
                  const colorHasStock = colorVars.some(
                    (v) => v.status === 'active' && v.stockQty - v.reservedQty > 0
                  );
                  const sampleVar = colorVars[0];
                  const isSelected = activeColor === col;
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => handleSelectColor(col)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition border ${
                        isSelected
                          ? 'border-2 border-[#0b6658] bg-[#dceceb]/35 text-[#1a1713] shadow-2xs'
                          : colorHasStock
                          ? 'border-[#dfd5c3] bg-white text-[#3f3930] hover:border-[#1a1713]'
                          : 'border-[#e6dfd2] bg-[#f5f1e8] text-[#9b9080]'
                      }`}
                    >
                      <span
                        className="relative inline-flex items-center justify-center w-4 h-4 rounded-full border border-[#cbbda5] shrink-0"
                        style={{
                          backgroundColor: getColorHex(sampleVar?.color, sampleVar?.colorHex),
                        }}
                      >
                        {isSelected && (
                          <Check className="w-2.5 h-2.5 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]" />
                        )}
                      </span>
                      <span>{col}</span>
                      {!colorHasStock && (
                        <span className="text-[10px] text-[#9e473f]">(Sold out)</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dynamic Size / Category-Specific Variant Selector */}
          {optionsForActiveColor.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1a1713]">
                  {optionLabel}:{' '}
                  <span className="font-bold text-[#0b6658]">
                    {activeVariant?.size || activeVariant?.storage || activeVariant?.title}
                  </span>
                </span>
                {product.sizeGuideType && (
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b6658] hover:underline"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    {product.sizeGuideType === 'clothing' ? 'Size chart' : 'Size guide'}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {optionsForActiveColor.map((variant) => {
                  const vAvail =
                    variant.status === 'active' &&
                    variant.stockQty - variant.reservedQty > 0;
                  const isSelected = activeVariant?.id === variant.id;
                  const label =
                    (uniqueColors.length > 0 && variant.size) ||
                    variant.storage ||
                    variant.title;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={!vAvail}
                      onClick={() => {
                        if (!vAvail) return;
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                        setSelectionError('');
                      }}
                      title={
                        vAvail
                          ? `${variant.title} — ${variant.stockQty - variant.reservedQty} in stock`
                          : `${variant.title} — Out of stock`
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition border ${
                        isSelected
                          ? 'border-2 border-[#0b6658] bg-[#1a1713] text-white'
                          : vAvail
                          ? 'border-[#dfd5c3] bg-white text-[#1a1713] hover:border-[#1a1713] cursor-pointer'
                          : 'border-[#e6dfd2] bg-[#f1ebe0] text-[#9b9080] line-through opacity-60 cursor-not-allowed'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {selectionError && (
                <p className="text-xs font-medium text-[#9e473f]">{selectionError}</p>
              )}
            </div>
          )}

          {showSizeGuide && product.sizeGuideType && (
            <div className="bg-white border border-[#e6dfd2] rounded-2xl p-4 text-xs text-[#1a1713] space-y-2">
              <p className="font-bold text-[#0b6658]">
                {product.sizeGuideType === 'clothing'
                  ? 'Clothing Size Chart (Inches)'
                  : 'Footwear Size Guide'}
              </p>
              {product.sizeGuideType === 'clothing' ? (
                <div className="grid grid-cols-4 gap-2 text-center bg-[#faf7f1] p-2.5 rounded-xl">
                  <span className="font-bold">Size</span>
                  <span className="font-bold">Chest</span>
                  <span className="font-bold">Shoulder</span>
                  <span className="font-bold">Length</span>
                  <span>S</span><span>38</span><span>17</span><span>27.5</span>
                  <span>M</span><span>40</span><span>18</span><span>28.5</span>
                  <span>L</span><span>42</span><span>19</span><span>29.5</span>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center bg-[#faf7f1] p-2.5 rounded-xl">
                  <span className="font-bold">EU Size</span>
                  <span className="font-bold">UK Size</span>
                  <span className="font-bold">Foot Length</span>
                  <span>41</span><span>7</span><span>26.0 cm</span>
                  <span>42</span><span>8</span><span>26.7 cm</span>
                  <span>43</span><span>9</span><span>27.3 cm</span>
                </div>
              )}
            </div>
          )}

          {/* Grocery expiry / weight notes */}
          {(activeVariant?.expiryDate || product.weightEstimated) && (
            <div className="bg-[#dceceb]/70 border border-[#b8d8d6] rounded-2xl p-3.5 text-xs text-[#1a1713] space-y-1">
              {activeVariant?.expiryDate && (
                <p className="flex items-center gap-1.5 font-semibold">
                  <CalendarClock className="w-4 h-4 text-[#0b6658]" />
                  Batch {activeVariant.batchNumber || 'Fresh'} · Best Before:{' '}
                  {activeVariant.expiryDate}
                </p>
              )}
              {product.weightEstimated && (
                <p className="text-[#3f3930]">
                  Estimated weight item — final billed weight verified before dispatch.
                </p>
              )}
            </div>
          )}

          {/* Quantity + Add / Buy buttons */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#6f675c]">Qty</span>
              <div className="inline-flex items-center border border-[#dfd5c3] rounded-full bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-1.5 text-sm font-bold hover:bg-[#f1ebe0] rounded-l-full"
                >
                  -
                </button>
                <span className="px-3 text-xs font-bold text-[#1a1713]">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, availableQty), q + 1))
                  }
                  className="px-3.5 py-1.5 text-sm font-bold hover:bg-[#f1ebe0] rounded-r-full"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => handleAdd(false)}
                className="bg-[#1a1713] hover:bg-[#2d2821] disabled:bg-[#cfc5b4] text-white font-semibold py-3 rounded-full text-sm transition"
              >
                {isAvailable ? 'Add to cart' : 'Unavailable'}
              </button>
              <button
                type="button"
                disabled={!isAvailable}
                onClick={() => handleAdd(true)}
                className="border-2 border-[#0b6658] text-[#0b6658] hover:bg-[#dceceb]/40 disabled:border-[#cfc5b4] disabled:text-[#9b9080] bg-white font-semibold py-3 rounded-full text-sm transition"
              >
                Buy now
              </button>
            </div>
          </div>

          {/* Delivery & exchange info */}
          <div className="bg-white border border-[#e6dfd2] rounded-2xl p-4 text-xs text-[#3f3930] space-y-1.5">
            <p>
              <strong className="text-[#1a1713]">Delivery:</strong>{' '}
              {department?.deliveryType === 'grocery'
                ? `Same-day (${selectedZone?.estimatedMinutesMin || 45}–${
                    selectedZone?.estimatedMinutesMax || 90
                  } mins)`
                : '1–2 business days'}{' '}
              · Charges: {currency} {selectedZone?.deliveryCharge ?? 150} (Free over{' '}
              {currency}{' '}
              {(selectedZone?.freeDeliveryThreshold ?? 2500).toLocaleString()})
            </p>
            <p>
              <strong className="text-[#1a1713]">Exchange:</strong>{' '}
              {department?.exchangePolicy}
            </p>
            <p className="text-[#0b6658] font-medium">Cash on Delivery available</p>
          </div>
        </div>
      </div>

      {/* Description & specifications */}
      <section className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-2">
        <h2 className="text-base font-bold text-[#1a1713]">
          Description and specifications
        </h2>
        <p className="text-sm text-[#3f3930] leading-relaxed">
          {product.description}
          {Object.keys(product.customAttributes).length > 0 && (
            <>
              {' · '}
              {Object.entries(product.customAttributes)
                .map(([k, v]) => `${k.replace(/([A-Z])/g, ' $1')}: ${v}`)
                .join(' · ')}
            </>
          )}
        </p>
      </section>

      {/* Reviews */}
      {product.reviews.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1a1713]">Customer reviews</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {product.reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-4 rounded-xl bg-[#faf7f1] border border-[#e6dfd2] space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#1a1713]">{rev.author}</span>
                  <span className="text-xs text-[#b88644] font-bold">
                    {'★'.repeat(rev.rating)}
                  </span>
                </div>
                <p className="text-xs text-[#3f3930]">{rev.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Alternatives */}
      {alternatives.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#1a1713]">Similar &amp; alternative items</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {alternatives.map((alt) => (
              <ProductCard key={alt.id} product={alt} department={department} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
