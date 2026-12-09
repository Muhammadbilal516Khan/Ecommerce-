'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Department, Product } from '@/lib/types';
import { useStore } from './StoreProvider';
import { getColorHex } from '@/lib/colors';
import { clothingColorHex } from '@/lib/clothing-colors';
import { getProductCardImage } from '@/lib/product-image-utils';

export function ProductCard({
  product,
  department,
}: {
  product: Product;
  department?: Department;
}) {
  const { data, addToCart, requireCustomerAuth } = useStore();
  const currency = data?.settings.currency === 'PKR' ? 'Rs.' : data?.settings.currency || 'Rs.';

  const variants = Array.isArray(product?.variants) ? product.variants.filter(Boolean) : [];
  const activeVariants = variants.filter(
    (v) => v.status === 'active' && v.stockQty - v.reservedQty > 0
  );
  const isClothing = product.departmentId === 'dept-clothing';
  const firstAvailable = activeVariants[0] || variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(firstAvailable?.id || '');
  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) || firstAvailable;

  const totalAvailable = variants.reduce(
    (sum, v) => sum + (v.status === 'active' ? Math.max(0, v.stockQty - v.reservedQty) : 0),
    0
  );

  const displayPrice =
    selectedVariant?.salePrice ??
    selectedVariant?.price ??
    product.salePrice ??
    product.basePrice;
  const originalPrice = selectedVariant?.price ?? product.basePrice;
  const discountPct =
    displayPrice < originalPrice
      ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
      : 0;

  const colorSourceVariants = isClothing ? activeVariants : product.variants;
  const colorVariants = Array.from(
    new Set(colorSourceVariants.map((v) => v.color).filter(Boolean) as string[])
  )
    .map((color) =>
      isClothing
        ? colorSourceVariants.find((v) => v.color === color)
        : variants.find(
            (v) =>
              v.color === color &&
              v.status === 'active' &&
              v.stockQty - v.reservedQty > 0
          ) || variants.find((v) => v.color === color)
    )
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  const visibleColorVariants = isClothing
    ? colorVariants.filter((v) => Boolean(clothingColorHex(v.color, v.colorHex)))
    : colorVariants;

  const selectedImage = getProductCardImage(product, selectedVariant);
  const specSubtitle = useMemoSpec(product, selectedVariant);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    // Guard: redirect guests to login before they can add to cart
    if (!requireCustomerAuth(`/product/${product.slug}`)) return;

    if (
      !selectedVariant ||
      selectedVariant.status !== 'active' ||
      selectedVariant.stockQty - selectedVariant.reservedQty <= 0
    )
      return;

    addToCart({
      productId: product.id,
      variantId: selectedVariant.id,
      departmentId: product.departmentId,
      deliveryType: department?.deliveryType || 'standard',
      name: product.name,
      variantTitle: selectedVariant.title,
      price: displayPrice,
      unit: selectedVariant.unit,
      size: selectedVariant.size,
      color: selectedVariant.color,
      photo: selectedImage || '',
      quantity: 1,
      availableStock: Math.max(1, selectedVariant.stockQty - selectedVariant.reservedQty),
    });
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e6dfd2] p-3 flex flex-col justify-between gap-3 hover:shadow-md transition">
      {/* Product image */}
      <Link
        href={`/product/${product.slug}`}
        className={`relative aspect-square rounded-xl overflow-hidden block ${
          selectedImage ? 'bg-[#faf9f6]' : 'bg-[#f1f2f3]'
        }`}
      >
        {selectedImage ? (
          <Image
            src={selectedImage}
            alt={`${product.name}${selectedVariant?.color ? ` in ${selectedVariant.color}` : ''}`}
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-contain hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center px-2 text-center text-xs font-medium text-[#73777c]">
            Photo unavailable
          </div>
        )}
        <div className="absolute top-2.5 left-2.5 flex gap-1.5">
          {discountPct > 0 ? (
            <span className="bg-[#b88644] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              -{discountPct}%
            </span>
          ) : product.isNewArrival ? (
            <span className="bg-[#0b6658] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              NEW
            </span>
          ) : null}
        </div>
        {totalAvailable <= 0 && (
          <div className="absolute inset-0 bg-[#1a1713]/50 flex items-center justify-center">
            <span className="bg-white text-[#1a1713] text-xs font-bold px-3 py-1 rounded-full">
              Out of stock
            </span>
          </div>
        )}
      </Link>

      {/* Product details */}
      <div className="px-1 space-y-1">
        <Link
          href={`/product/${product.slug}`}
          className="font-bold text-sm text-[#1a1713] hover:text-[#0b6658] line-clamp-1 block"
        >
          {product.name}
        </Link>
        <p className="text-xs text-[#6f675c] line-clamp-1">{specSubtitle}</p>

        {/* Colour swatches */}
        {visibleColorVariants.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            {visibleColorVariants.slice(0, 5).map((variant) => (
              <button
                key={variant.id}
                type="button"
                title={variant.color}
                aria-label={`Select ${variant.color} colour`}
                aria-pressed={selectedVariant?.color === variant.color}
                onClick={() => setSelectedVariantId(variant.id)}
                className={`w-3.5 h-3.5 rounded-full border inline-block transition cursor-pointer ${
                  selectedVariant?.color === variant.color
                    ? 'ring-2 ring-[#0b6658] ring-offset-1 scale-110'
                    : 'border-[#d4c8b4] hover:scale-110'
                }`}
                style={{
                  backgroundColor: isClothing
                    ? clothingColorHex(variant.color, variant.colorHex)
                    : getColorHex(variant.color, variant.colorHex),
                }}
              />
            ))}
            {visibleColorVariants.length > 5 && (
              <span className="text-[10px] font-medium text-[#6f675c]">
                +{visibleColorVariants.length - 5}
              </span>
            )}
          </div>
        )}

        {/* Price */}
        <div className="pt-1 flex items-baseline gap-2">
          <span className="font-bold text-sm text-[#1a1713]">
            {currency} {displayPrice.toLocaleString()}
          </span>
          {discountPct > 0 && (
            <span className="text-xs text-[#9b9080] line-through">
              {currency} {originalPrice.toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* CTA */}
      {totalAvailable > 0 ? (
        variants.length > 1 ? (
          <Link
            href={`/product/${product.slug}`}
            className="w-full text-center bg-[#1a1713] hover:bg-[#2d2821] text-white text-xs font-semibold py-2.5 rounded-full transition"
          >
            Select option
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="w-full bg-[#1a1713] hover:bg-[#2d2821] text-white text-xs font-semibold py-2.5 rounded-full transition"
          >
            Add to cart
          </button>
        )
      ) : (
        <Link
          href={`/product/${product.slug}`}
          className="w-full text-center bg-[#f1ebe0] text-[#6f675c] text-xs font-semibold py-2.5 rounded-full"
        >
          View alternatives
        </Link>
      )}
    </div>
  );
}

function useMemoSpec(
  product: Product,
  firstVariant?: Product['variants'][number]
) {
  if (!firstVariant) return product.brand;
  if (firstVariant.expiryDate) {
    return `${firstVariant.packSize || firstVariant.unit} · Expiry shown`;
  }
  if (product.sizeGuideType === 'footwear') {
    return `Size ${firstVariant.size || '42'} · Size guide`;
  }
  if (firstVariant.size && firstVariant.color)
    return `Size ${firstVariant.size} · Color: ${firstVariant.color}`;
  if (firstVariant.color) return `Color: ${firstVariant.color}`;
  return `${firstVariant.title} · ${product.brand}`;
}
