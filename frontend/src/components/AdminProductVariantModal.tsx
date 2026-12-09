'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Check, Eye, Plus, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { Category, Department, Product, ProductStatus } from '@/lib/types';
import { getColorHex } from '@/lib/colors';

interface DraftVariant {
  id?: string;
  variantCode: string;
  title: string;
  color: string;
  colorHex: string;
  size: string;
  storage: string;
  price: string;
  salePrice: string;
  stockQty: string;
  status: ProductStatus;
  images: string[];
}

interface AdminProductVariantModalProps {
  product: Product | null; // null = create new product
  departments: Department[];
  categories: Category[];
  currency: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function AdminProductVariantModal({
  product,
  departments,
  categories,
  currency,
  onClose,
  onSaved,
}: AdminProductVariantModalProps) {
  const isEdit = Boolean(product);

  const [name, setName] = useState(product?.name || '');
  const [brand, setBrand] = useState(product?.brand || '');
  const [departmentId, setDepartmentId] = useState(
    product?.departmentId || departments[0]?.id || 'dept-clothing'
  );
  const [categoryId, setCategoryId] = useState(
    product?.categoryId || categories[0]?.id || ''
  );
  const [description, setDescription] = useState(product?.description || '');
  const [basePrice, setBasePrice] = useState(String(product?.basePrice ?? ''));
  const [salePrice, setSalePrice] = useState(
    product?.salePrice ? String(product.salePrice) : ''
  );
  const [status, setStatus] = useState<ProductStatus>(product?.status || 'active');
  const [sizeGuideType, setSizeGuideType] = useState<'clothing' | 'footwear' | ''>(
    product?.sizeGuideType || ''
  );

  const [variants, setVariants] = useState<DraftVariant[]>(() => {
    if (product && product.variants.length > 0) {
      return product.variants.map((v) => ({
        id: v.id,
        variantCode: v.variantCode,
        title: v.title,
        color: v.color || '',
        colorHex: v.colorHex || getColorHex(v.color),
        size: v.size || '',
        storage: v.storage || '',
        price: String(v.price),
        salePrice: v.salePrice ? String(v.salePrice) : '',
        stockQty: String(v.stockQty),
        status: v.status,
        images: Array.isArray(v.images) ? [...v.images] : [],
      }));
    }
    return [
      {
        variantCode: `SKU-${Date.now().toString().slice(-4)}-1`,
        title: 'Black / M',
        color: 'Black',
        colorHex: '#1a1713',
        size: 'M',
        storage: '',
        price: '1999',
        salePrice: '',
        stockQty: '20',
        status: 'active',
        images: [],
      },
    ];
  });

  // Matrix quick-generator inputs
  const [matrixColors, setMatrixColors] = useState('Black, White, Navy');
  const [matrixSizes, setMatrixSizes] = useState('S, M, L, XL');
  const [matrixStock, setMatrixStock] = useState('25');

  // Preview state
  const [previewColor, setPreviewColor] = useState('');
  const [previewSize, setPreviewSize] = useState('');
  const [uploadingColor, setUploadingColor] = useState<string | null>(null);
  const [urlInputs, setUrlInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const deptCategories = useMemo(
    () => categories.filter((c) => c.departmentId === departmentId),
    [categories, departmentId]
  );

  const uniqueColors = useMemo(
    () => Array.from(new Set(variants.map((v) => v.color.trim()).filter(Boolean))),
    [variants]
  );

  const activePreviewColor = previewColor && uniqueColors.includes(previewColor)
    ? previewColor
    : uniqueColors[0] || '';

  const previewVariantsForColor = useMemo(() => {
    if (!activePreviewColor) return variants;
    return variants.filter((v) => v.color.trim() === activePreviewColor);
  }, [variants, activePreviewColor]);

  const activePreviewVariant =
    previewVariantsForColor.find((v) => v.size === previewSize) ||
    previewVariantsForColor[0] ||
    variants[0];

  const handleGenerateMatrix = () => {
    const colors = matrixColors
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sizes = matrixSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const p = basePrice || '1999';
    const sp = salePrice || '';
    const st = matrixStock || '20';
    const prefix = (name || 'ITEM')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '')
      .slice(0, 5) || 'ITEM';

    const generated: DraftVariant[] = [];
    const colorList = colors.length > 0 ? colors : [''];
    const sizeList = sizes.length > 0 ? sizes : [''];

    // Preserve any images already attached to matching colors
    const existingColorImgs = new Map<string, string[]>();
    for (const v of variants) {
      if (v.color.trim() && v.images.length > 0 && !existingColorImgs.has(v.color.trim())) {
        existingColorImgs.set(v.color.trim(), v.images);
      }
    }

    let idx = 1;
    for (const c of colorList) {
      for (const s of sizeList) {
        generated.push({
          variantCode: `${prefix}-${(c || 'STD').slice(0, 3).toUpperCase()}-${(s || idx).toString().toUpperCase()}`,
          title: [c, s].filter(Boolean).join(' / ') || `Option ${idx}`,
          color: c,
          colorHex: getColorHex(c),
          size: s,
          storage: '',
          price: p,
          salePrice: sp,
          stockQty: st,
          status: Number(st) > 0 ? 'active' : 'unavailable',
          images: existingColorImgs.get(c) || [],
        });
        idx++;
      }
    }
    setVariants(generated);
  };

  const handleUploadColorImage = async (colorKey: string, file: File) => {
    setUploadingColor(colorKey);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: form });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Upload failed.');
        return;
      }
      const url = json.url as string;
      setVariants((prev) =>
        prev.map((v) =>
          (v.color.trim() || '__default') === colorKey
            ? { ...v, images: Array.from(new Set([...v.images, url])) }
            : v
        )
      );
    } catch {
      setError('Network error during upload.');
    } finally {
      setUploadingColor(null);
    }
  };

  const handleAddColorImageUrl = (colorKey: string) => {
    const url = (urlInputs[colorKey] || '').trim();
    if (!url) return;
    setVariants((prev) =>
      prev.map((v) =>
        (v.color.trim() || '__default') === colorKey
          ? { ...v, images: Array.from(new Set([...v.images, url])) }
          : v
      )
    );
    setUrlInputs((prev) => ({ ...prev, [colorKey]: '' }));
  };

  const handleRemoveColorImage = (colorKey: string, imgUrl: string) => {
    setVariants((prev) =>
      prev.map((v) =>
        (v.color.trim() || '__default') === colorKey
          ? { ...v, images: v.images.filter((i) => i !== imgUrl) }
          : v
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !brand.trim()) {
      setError('Product name and brand are required.');
      return;
    }
    if (variants.length === 0) {
      setError('At least one variant is required.');
      return;
    }

    const chosenCat =
      deptCategories.find((c) => c.id === categoryId)?.id ||
      deptCategories[0]?.id ||
      categoryId;

    const payloadVariants = variants.map((v) => ({
      id: v.id,
      variantCode: v.variantCode.trim(),
      title: v.title.trim() || [v.color, v.size || v.storage].filter(Boolean).join(' / ') || 'Standard',
      color: v.color.trim() || undefined,
      colorHex: v.colorHex.trim() || undefined,
      size: v.size.trim() || undefined,
      storage: v.storage.trim() || undefined,
      price: Number(v.price || basePrice || 0),
      salePrice: v.salePrice.trim() ? Number(v.salePrice) : null,
      stockQty: Math.max(0, Math.floor(Number(v.stockQty || 0))),
      status: v.status,
      images: v.images,
    }));

    setSaving(true);
    try {
      const res = await fetch('/api/admin/catalog', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isEdit
            ? {
                action: 'update_product_full',
                productId: product!.id,
                name: name.trim(),
                brand: brand.trim(),
                departmentId,
                categoryId: chosenCat,
                description,
                basePrice: Number(basePrice || payloadVariants[0]?.price || 0),
                salePrice: salePrice.trim() ? Number(salePrice) : null,
                status,
                sizeGuideType: sizeGuideType || null,
                variants: payloadVariants,
              }
            : {
                entity: 'product',
                name: name.trim(),
                brand: brand.trim(),
                departmentId,
                categoryId: chosenCat,
                description,
                basePrice: Number(basePrice || payloadVariants[0]?.price || 0),
                salePrice: salePrice.trim() ? Number(salePrice) : null,
                status,
                sizeGuideType: sizeGuideType || null,
                variants: payloadVariants,
              }
        ),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not save product.');
        setSaving(false);
        return;
      }
      onSaved(
        isEdit
          ? `Updated "${name}" with ${payloadVariants.length} variants.`
          : `Created "${name}" with ${payloadVariants.length} variants.`
      );
    } catch {
      setError('Network error while saving product.');
      setSaving(false);
    }
  };

  const colorBuckets = useMemo(() => {
    const map = new Map<string, { label: string; hex: string; images: string[] }>();
    for (const v of variants) {
      const key = v.color.trim() || '__default';
      if (!map.has(key)) {
        map.set(key, {
          label: v.color.trim() || 'Default / All Variants',
          hex: v.colorHex || getColorHex(v.color),
          images: v.images,
        });
      }
    }
    return Array.from(map.entries());
  }, [variants]);

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-[#faf7f1] border border-[#e6dfd2] rounded-3xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#e6dfd2] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#1a1713]">
              {isEdit ? `Edit Product & Variants — ${product?.name}` : 'Create Product with Multi-Color & Size Variants'}
            </h2>
            <p className="text-xs text-[#6f675c]">
              Manage colors, per-color studio photos, sizes, SKUs, stock, and live preview before publishing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#f1ebe0] text-[#6f675c]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="bg-[#f8e6e4] border border-[#e2b8b3] text-[#9e473f] text-xs font-semibold px-4 py-3 rounded-xl">
              {error}
            </div>
          )}

          {/* Top Grid: Basics + Live Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Basics */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
              <h3 className="font-bold text-sm text-[#1a1713]">1. Product Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Product Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Men's Casual Cotton T-Shirt"
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Brand *</label>
                  <input
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. UrbanThread"
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Department</label>
                  <select
                    value={departmentId}
                    onChange={(e) => {
                      const nextDept = e.target.value;
                      setDepartmentId(nextDept);
                      const firstCat = categories.find((c) => c.departmentId === nextDept);
                      if (firstCat) setCategoryId(firstCat.id);
                    }}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  >
                    {deptCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Regular Price ({currency})</label>
                  <input
                    type="number"
                    required
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Sale Price (Optional)</label>
                  <input
                    type="number"
                    value={salePrice}
                    onChange={(e) => setSalePrice(e.target.value)}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Size Guide Type</label>
                  <select
                    value={sizeGuideType}
                    onChange={(e) => setSizeGuideType(e.target.value as 'clothing' | 'footwear' | '')}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  >
                    <option value="">None</option>
                    <option value="clothing">Clothing (S–XXL)</option>
                    <option value="footwear">Footwear (EU/UK)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-[#3f3930] block mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  >
                    <option value="active">Active (Visible)</option>
                    <option value="hidden">Hidden (Draft)</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-semibold text-[#3f3930] text-xs block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-xs"
                />
              </div>
            </div>

            {/* Right: Live Storefront Preview */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#1a1713] flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-[#0b6658]" />
                  Live Storefront Preview
                </h3>
                <span className="text-[10px] font-semibold bg-[#dceceb] text-[#0b6658] px-2.5 py-0.5 rounded-full">
                  Interactive
                </span>
              </div>

              <div className="grid grid-cols-12 gap-3 items-start">
                <div className="col-span-5 relative aspect-square rounded-xl overflow-hidden border border-[#e6dfd2] bg-[#faf9f6]">
                  {activePreviewVariant?.images?.[0] ? (
                    <Image
                      src={activePreviewVariant.images[0]}
                      alt={name || 'Preview'}
                      fill
                      unoptimized
                      className="object-contain p-1.5"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-[11px] text-[#6f675c] text-center px-2">
                      Upload a color photo below
                    </div>
                  )}
                </div>

                <div className="col-span-7 space-y-2 text-xs">
                  <p className="text-[10px] font-semibold uppercase text-[#0b6658]">
                    {brand || 'Brand'}
                  </p>
                  <p className="font-bold text-sm text-[#1a1713] line-clamp-2">
                    {name || 'Product Title Preview'}
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="font-extrabold text-base text-[#1a1713]">
                      {currency}{' '}
                      {Number(
                        activePreviewVariant?.salePrice ||
                          activePreviewVariant?.price ||
                          basePrice ||
                          0
                      ).toLocaleString()}
                    </span>
                    {activePreviewVariant?.salePrice && (
                      <span className="text-[11px] text-[#9b9080] line-through">
                        {currency} {Number(activePreviewVariant.price || 0).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6f675c]">
                    SKU: <span className="font-mono">{activePreviewVariant?.variantCode || '—'}</span> ·{' '}
                    Stock: <strong>{activePreviewVariant?.stockQty || 0}</strong>
                  </p>

                  {uniqueColors.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-[#6f675c]">
                        Color: {activePreviewColor}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {uniqueColors.map((col) => {
                          const vSample = variants.find((v) => v.color.trim() === col);
                          const active = col === activePreviewColor;
                          return (
                            <button
                              key={col}
                              type="button"
                              onClick={() => setPreviewColor(col)}
                              title={col}
                              className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                                active ? 'ring-2 ring-[#0b6658] ring-offset-1' : 'border-[#cbbda5]'
                              }`}
                              style={{ backgroundColor: vSample?.colorHex || getColorHex(col) }}
                            >
                              {active && <Check className="w-3 h-3 text-white drop-shadow" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {previewVariantsForColor.some((v) => v.size) && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {previewVariantsForColor.map((v, i) => {
                        const inStock = Number(v.stockQty) > 0 && v.status === 'active';
                        const active = activePreviewVariant === v;
                        return (
                          <button
                            key={i}
                            type="button"
                            disabled={!inStock}
                            onClick={() => setPreviewSize(v.size)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              active
                                ? 'bg-[#1a1713] text-white border-[#1a1713]'
                                : inStock
                                ? 'bg-white text-[#1a1713] border-[#dfd5c3]'
                                : 'bg-[#f1ebe0] text-[#9b9080] line-through opacity-60'
                            }`}
                          >
                            {v.size || v.title}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Quick Color x Size Matrix Generator */}
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-[#1a1713] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#0b6658]" />
                2. Quick Variant Matrix Generator
              </h3>
              <span className="text-[11px] text-[#6f675c]">
                Generate all Color × Size combinations in one click
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end">
              <div>
                <label className="font-semibold text-[#3f3930] block mb-1">Colors (comma-separated)</label>
                <input
                  value={matrixColors}
                  onChange={(e) => setMatrixColors(e.target.value)}
                  placeholder="Black, White, Blue, Red"
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#3f3930] block mb-1">Sizes / Options</label>
                <input
                  value={matrixSizes}
                  onChange={(e) => setMatrixSizes(e.target.value)}
                  placeholder="S, M, L, XL, XXL"
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-[#3f3930] block mb-1">Default Stock / Variant</label>
                <input
                  type="number"
                  value={matrixStock}
                  onChange={(e) => setMatrixStock(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                />
              </div>
              <button
                type="button"
                onClick={handleGenerateMatrix}
                className="bg-[#1a1713] hover:bg-[#2d2821] text-white font-semibold py-2 px-4 rounded-xl transition"
              >
                Generate Variants
              </button>
            </div>
          </div>

          {/* 3. Per-Color Image Uploader */}
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
            <h3 className="font-bold text-sm text-[#1a1713]">
              3. Color-Specific Product Images ({colorBuckets.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {colorBuckets.map(([colorKey, bucket]) => (
                <div
                  key={colorKey}
                  className="rounded-xl border border-[#e6dfd2] bg-[#faf7f1] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-[#cbbda5]"
                        style={{ backgroundColor: bucket.hex }}
                      />
                      <span className="font-bold text-xs text-[#1a1713]">{bucket.label}</span>
                      <span className="text-[11px] text-[#6f675c]">
                        ({bucket.images.length} {bucket.images.length === 1 ? 'photo' : 'photos'})
                      </span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 bg-[#0b6658] hover:bg-[#085247] text-white text-[11px] font-semibold px-3 py-1.5 rounded-full cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingColor === colorKey ? 'Uploading...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        className="hidden"
                        disabled={uploadingColor === colorKey}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleUploadColorImage(colorKey, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {/* Paste URL fallback */}
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={urlInputs[colorKey] || ''}
                      onChange={(e) => setUrlInputs({ ...urlInputs, [colorKey]: e.target.value })}
                      placeholder="Or paste image path/URL (/images/...)"
                      className="flex-1 rounded-lg border border-[#dfd5c3] bg-white px-2.5 py-1.5 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddColorImageUrl(colorKey)}
                      className="px-3 py-1.5 rounded-lg border border-[#1a1713] text-[#1a1713] text-[11px] font-semibold hover:bg-[#eadfcb]/50"
                    >
                      Add
                    </button>
                  </div>

                  {/* Thumbnails */}
                  {bucket.images.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {bucket.images.map((imgUrl) => (
                        <div
                          key={imgUrl}
                          className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#dfd5c3] bg-white group"
                        >
                          <Image src={imgUrl} alt="" fill unoptimized className="object-contain p-0.5" />
                          <button
                            type="button"
                            onClick={() => handleRemoveColorImage(colorKey, imgUrl)}
                            className="absolute top-0.5 right-0.5 bg-[#9e473f] text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition"
                            aria-label="Remove image"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 4. Individual Variants Table */}
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#1a1713]">
                4. Variants, SKUs, Pricing &amp; Stock ({variants.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      variantCode: `SKU-${Date.now().toString().slice(-4)}-${prev.length + 1}`,
                      title: '',
                      color: '',
                      colorHex: '#1a1713',
                      size: '',
                      storage: '',
                      price: basePrice || '0',
                      salePrice: salePrice || '',
                      stockQty: '10',
                      status: 'active',
                      images: [],
                    },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b6658] hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Variant Row
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#faf7f1] text-[#6f675c] border-b border-[#e6dfd2]">
                  <tr>
                    <th className="p-2">SKU</th>
                    <th className="p-2">Color</th>
                    <th className="p-2">Hex</th>
                    <th className="p-2">Size / Opt</th>
                    <th className="p-2">Price ({currency})</th>
                    <th className="p-2">Sale</th>
                    <th className="p-2">Stock</th>
                    <th className="p-2">Status</th>
                    <th className="p-2 text-right">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0eae0]">
                  {variants.map((v, idx) => (
                    <tr key={v.id || idx}>
                      <td className="p-1.5">
                        <input
                          value={v.variantCode}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, variantCode: e.target.value } : item
                              )
                            )
                          }
                          className="w-28 rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1 font-mono text-[11px]"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          value={v.color}
                          onChange={(e) => {
                            const nextColor = e.target.value;
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      color: nextColor,
                                      colorHex: getColorHex(nextColor),
                                      title: [nextColor, item.size].filter(Boolean).join(' / ') || item.title,
                                    }
                                  : item
                              )
                            );
                          }}
                          placeholder="Black"
                          className="w-24 rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="color"
                          value={/^#[\da-f]{6}$/i.test(v.colorHex) ? v.colorHex : '#1a1713'}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, colorHex: e.target.value } : item
                              )
                            )
                          }
                          className="w-8 h-7 rounded cursor-pointer border border-[#dfd5c3]"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          value={v.size}
                          onChange={(e) => {
                            const nextSize = e.target.value;
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      size: nextSize,
                                      title: [item.color, nextSize].filter(Boolean).join(' / ') || item.title,
                                    }
                                  : item
                              )
                            );
                          }}
                          placeholder="M / 42 / 128GB"
                          className="w-24 rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={v.price}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, price: e.target.value } : item
                              )
                            )
                          }
                          className="w-20 rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={v.salePrice}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, salePrice: e.target.value } : item
                              )
                            )
                          }
                          placeholder="—"
                          className="w-20 rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="number"
                          value={v.stockQty}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, stockQty: e.target.value } : item
                              )
                            )
                          }
                          className="w-16 rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1"
                        />
                      </td>
                      <td className="p-1.5">
                        <select
                          value={v.status}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, status: e.target.value as ProductStatus } : item
                              )
                            )
                          }
                          className="rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-1.5 py-1 text-[11px]"
                        >
                          <option value="active">Active</option>
                          <option value="unavailable">Out of Stock</option>
                          <option value="hidden">Hidden</option>
                        </select>
                      </td>
                      <td className="p-1.5 text-right">
                        <button
                          type="button"
                          disabled={variants.length <= 1}
                          onClick={() =>
                            setVariants((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[#9e473f] hover:text-rose-700 disabled:opacity-30 p-1"
                          aria-label="Remove variant"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[#dfd5c3] bg-white text-xs font-semibold text-[#1a1713] hover:bg-[#f1ebe0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#0b6658] hover:bg-[#085247] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes & Publish' : 'Publish Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
