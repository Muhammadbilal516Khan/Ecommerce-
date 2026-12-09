'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, Search, AlertTriangle } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { ProductCard } from '@/components/ProductCard';
import { StorefrontLoadError } from '@/components/StorefrontLoadError';

// ─────────────────────────────────────────────────────────────────────────────
// ShopContent
//
// ARCHITECTURE NOTE — why this works without useEffect:
//
// `urlDept` is read from `useSearchParams()` on every render.  Every time the
// URL changes Next.js triggers a re-render of this component with fresh
// searchParams, so `urlDept` is always current.
//
// `activeDept` is a useMemo that depends on `urlDept` — it recomputes
// immediately on the same render that sees the new URL, with no async gap.
//
// `filteredProducts` depends on `activeDept` — same render, same tick.
//
// Sidebar-only filters (brand, size, colour …) are plain useState.  They are
// intentionally NOT synced via useEffect; instead they are reset by giving
// the whole component a `key={urlDept}` from the parent.  When the key
// changes React unmounts the old instance and mounts a fresh one, so every
// useState initialiser re-runs with 'all' / default values automatically.
// This is cleaner and more reliable than a chain of useEffect resets.
// ─────────────────────────────────────────────────────────────────────────────
function ShopContent({ forcedDept }: { forcedDept?: string }) {
  const { data, loading, error, refreshStorefront } = useStore();
  const searchParams = useSearchParams();
  const router = useRouter();

  // URL is the single source of truth — read on every render, never stored in state.
  const urlDept  = forcedDept || searchParams.get('dept') || 'all';
  const urlCat   = searchParams.get('cat')  || 'all';
  const urlSort  = searchParams.get('sort') || 'popular';
  const urlQuery = searchParams.get('q')    || '';

  const catalogMaxPrice = useMemo(() => {
    if (!data?.products.length) return 250000;
    const highest = Math.max(...data.products.map((p) => p.salePrice ?? p.basePrice));
    return Math.max(15000, Math.ceil(highest / 1000) * 1000);
  }, [data]);

  // Sidebar-only filters — these reset automatically when the key changes (see ShopPage).
  const [categoryId,     setCategoryId]     = useState(urlCat);
  const [searchTerm,     setSearchTerm]     = useState(urlQuery);
  const [selectedBrand,  setSelectedBrand]  = useState('all');
  const [selectedSize,   setSelectedSize]   = useState('all');
  const [selectedColor,  setSelectedColor]  = useState('all');
  const [maxPrice,       setMaxPrice]       = useState<number | null>(null);
  const [minRating,      setMinRating]      = useState<number>(0);
  const [inStockOnly,    setInStockOnly]    = useState(false);
  const [sortBy,         setSortBy]         = useState(urlSort);

  const effectiveMaxPrice = maxPrice ?? catalogMaxPrice;

  // Derive active department directly — no state, no effect, no stale closure.
  const activeDept = useMemo(
    () => (urlDept === 'all' ? null : (data?.departments.find((d) => d.slug === urlDept) ?? null)),
    [data, urlDept],
  );

  const availableCategories = useMemo(() => {
    if (!data) return [];
    const base = activeDept
      ? data.categories.filter((c) => c.departmentId === activeDept.id)
      : data.categories;
    if (forcedDept === 'electronics') {
      const ids = new Set([
        'cat-elec-mobiles-tablets', 'cat-elec-audio', 'cat-elec-watches',
        'cat-elec-chargers', 'cat-elec-power-banks',
        'cat-elec-computer-accessories', 'cat-elec-small-appliances',
      ]);
      return base.filter((c) => ids.has(c.id));
    }
    return base;
  }, [data, activeDept, forcedDept]);

  const brands = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.products.map((p) => p.brand))).sort();
  }, [data]);

  const sizes = useMemo(() => {
    if (!data) return [];
    return Array.from(
      new Set(data.products.flatMap((p) => p.variants.map((v) => v.size).filter(Boolean) as string[])),
    );
  }, [data]);

  const colors = useMemo(() => {
    if (!data) return [];
    return Array.from(
      new Set(data.products.flatMap((p) => p.variants.map((v) => v.color).filter(Boolean) as string[])),
    );
  }, [data]);

  // filteredProducts — recomputes whenever urlDept (via activeDept) or any
  // sidebar filter changes.  activeDept already encodes urlDept so listing it
  // explicitly as well makes the dep array self-documenting.
  const filteredProducts = useMemo(() => {
    if (!data) return [];
    const q = searchTerm.trim().toLowerCase();

    const list = data.products.filter((p) => {
      if (activeDept && p.departmentId !== activeDept.id) return false;
      if (categoryId    !== 'all' && p.categoryId !== categoryId)                            return false;
      if (selectedBrand !== 'all' && p.brand      !== selectedBrand)                         return false;
      if (p.ratingAvg < minRating)                                                            return false;
      if ((p.salePrice ?? p.basePrice) > effectiveMaxPrice)                                   return false;
      if (selectedSize  !== 'all' && !p.variants.some((v) => v.size  === selectedSize))      return false;
      if (selectedColor !== 'all' && !p.variants.some((v) => v.color === selectedColor))     return false;

      const stock = p.variants.reduce(
        (s, v) => s + (v.status === 'active' ? Math.max(0, v.stockQty - v.reservedQty) : 0), 0,
      );
      if (inStockOnly && stock <= 0) return false;

      if (q) {
        const catName  = data.categories.find((c)  => c.id === p.categoryId)?.name.toLowerCase()  ?? '';
        const deptName = data.departments.find((d)  => d.id === p.departmentId)?.name.toLowerCase() ?? '';
        const hay = `${p.name} ${p.brand} ${p.description} ${p.searchTerms} ${catName} ${deptName} ${p.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const pa = a.salePrice ?? a.basePrice;
      const pb = b.salePrice ?? b.basePrice;
      if (sortBy === 'price-asc')  return pa - pb;
      if (sortBy === 'price-desc') return pb - pa;
      if (sortBy === 'rating')     return b.ratingAvg - a.ratingAvg;
      if (sortBy === 'newest')     return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
      return b.popularityScore - a.popularityScore;
    });
  }, [
    data, activeDept, categoryId, selectedBrand,
    minRating, effectiveMaxPrice, selectedSize, selectedColor,
    inStockOnly, searchTerm, sortBy,
  ]);

  const alternatives = useMemo(
    () => (!data || filteredProducts.length > 0 ? [] : data.products.filter((p) => p.isFeatured).slice(0, 4)),
    [data, filteredProducts],
  );

  if (loading && !data) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-[#6f675c]">Loading catalog...</div>;
  }
  if (!data) return <StorefrontLoadError error={error} onRetry={refreshStorefront} />;

  const currency = data.settings.currency === 'PKR' ? 'Rs.' : data.settings.currency;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* ── Page heading + sort ───────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1713]">
            {activeDept ? activeDept.name : 'All Departments Catalog'}
          </h1>
          <p className="text-sm text-[#6f675c]">
            {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'} matching your filters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9a9080] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Refine search..."
              className="pl-10 pr-4 py-2 rounded-full border border-[#dfd5c3] bg-white text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 rounded-full border border-[#dfd5c3] bg-white text-sm font-medium text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
          >
            <option value="popular">Sort: Popularity</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* ── Filter Sidebar ─────────────────────────────────────────────── */}
        <aside className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-5 h-fit">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#1a1713] flex items-center gap-2 text-sm">
              <SlidersHorizontal className="w-4 h-4 text-[#0b6658]" />
              Filters
            </span>
            <button
              type="button"
              onClick={() => {
                setCategoryId('all');
                setSelectedBrand('all');
                setSelectedSize('all');
                setSelectedColor('all');
                setMaxPrice(null);
                setMinRating(0);
                setInStockOnly(false);
                setSearchTerm('');
                router.push('/shop');
              }}
              className="text-xs text-[#0b6658] font-semibold hover:underline"
            >
              Reset all
            </button>
          </div>

          {/* Department — changes the URL, which changes the key, which remounts */}
          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1.5">Department</label>
            <select
              value={urlDept}
              onChange={(e) => {
                const slug = e.target.value;
                router.push(slug === 'all' ? '/shop' : `/shop?dept=${slug}`);
              }}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-sm text-[#1a1713]"
            >
              <option value="all">All Departments</option>
              {data.departments.map((d) => (
                <option key={d.id} value={d.slug}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1.5">Category</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-sm text-[#1a1713]"
            >
              <option value="all">All Categories</option>
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1.5">
              Max Price ({currency} {effectiveMaxPrice.toLocaleString()})
            </label>
            <input
              type="range"
              min={300}
              max={catalogMaxPrice}
              step={500}
              value={effectiveMaxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#0b6658]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1.5">Brand</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-sm text-[#1a1713]"
            >
              <option value="all">All Brands</option>
              {brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-semibold text-[#3f3930] block mb-1">Size</label>
              <select
                value={selectedSize}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1.5 text-xs text-[#1a1713]"
              >
                <option value="all">Any</option>
                {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#3f3930] block mb-1">Color</label>
              <select
                value={selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1.5 text-xs text-[#1a1713]"
              >
                <option value="all">Any</option>
                {colors.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#3f3930] block mb-1.5">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-sm text-[#1a1713]"
            >
              <option value={0}>Any Rating</option>
              <option value={4}>4.0+ Stars</option>
              <option value={4.5}>4.5+ Stars</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm text-[#3f3930] cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded accent-[#0b6658]"
            />
            <span>Available in stock only</span>
          </label>
        </aside>

        {/* ── Product Grid ───────────────────────────────────────────────── */}
        <div className="lg:col-span-3">
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  department={data.departments.find((d) => d.id === product.departmentId)}
                />
              ))}
            </div>
          ) : forcedDept === 'electronics' ? (
            <div className="bg-white border border-[#e6dfd2] rounded-2xl p-10 text-center">
              <h2 className="text-lg font-bold text-[#1a1713]">No products yet</h2>
              <p className="text-sm text-[#6f675c] mt-2">We&apos;re adding more Electronics products soon.</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-[#f5e7cd] border border-[#e3cca3] rounded-2xl p-6 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#b88644] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-[#1a1713]">No exact match found</h3>
                  <p className="text-sm text-[#5b4319] mt-1">
                    Try adjusting your filters or explore these popular alternatives:
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {alternatives.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    department={data.departments.find((d) => d.id === product.departmentId)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ShopPage — outer shell
//
// KEY PROP is the definitive fix:
//   <ShopContent key={dept} …>
//
// When `dept` changes (e.g. "footwear" → "clothing"), React sees a different
// key and fully unmounts the old ShopContent + mounts a fresh one.  Every
// useState inside resets to its initial value automatically — no useEffect
// chains, no stale closures, no cached Suspense snapshots.
//
// The Suspense boundary wraps ShopContent (not ShopPage) so the fallback only
// shows during the initial data load, not on every category switch.
// ─────────────────────────────────────────────────────────────────────────────
function ShopPageInner({ forcedDept }: { forcedDept?: string }) {
  const searchParams = useSearchParams();
  const dept = forcedDept || searchParams.get('dept') || 'all';
  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'popular';
  const cat = searchParams.get('cat') || 'all';

  return (
    <ShopContent key={`${dept}::${cat}::${q}::${sort}`} forcedDept={forcedDept} />
  );
}

export default function ShopPage({ forcedDept }: { forcedDept?: string }) {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-[#6f675c]">Loading catalog...</div>}>
      <ShopPageInner forcedDept={forcedDept} />
    </Suspense>
  );
}
