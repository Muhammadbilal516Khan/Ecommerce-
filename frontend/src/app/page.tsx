'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ShoppingBasket,
  Shirt,
  Footprints,
  Home,
  Cpu,
  Package,
  Sparkles,
  Truck,
  Headphones,
  ShieldCheck,
  HeartPulse,
  Smartphone,
  Laptop,
  Baby,
  Gamepad2,
  BookOpen,
  Dumbbell,
  BriefcaseBusiness,
  Watch,
  Armchair,
  Car,
  PawPrint,
  Wrench,
  Gem,
  Luggage,
  Briefcase,
} from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { ProductCard } from '@/components/ProductCard';
import { AutoProductSlider } from '@/components/AutoProductSlider';
import { FeaturedDealsCarousel } from '@/components/FeaturedDealsCarousel';
import { StorefrontLoadError } from '@/components/StorefrontLoadError';

const DEPT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  ShoppingBasket,
  Shirt,
  Footprints,
  Home,
  Cpu,
  Package,
  Sparkles,
  HeartPulse,
  Smartphone,
  Laptop,
  Baby,
  Gamepad2,
  BookOpen,
  Dumbbell,
  BriefcaseBusiness,
  Watch,
  Armchair,
  Car,
  PawPrint,
  Wrench,
  Gem,
  Luggage,
  Briefcase,
  Monitor: Laptop,
};

export default function HomePage() {
  const { data, loading, error, refreshStorefront, selectedZone } = useStore();

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-[#6f675c]">
        Loading storefront...
      </div>
    );
  }

  if (!data) {
    return <StorefrontLoadError error={error} onRetry={refreshStorefront} />;
  }

  const currency = data.settings.currency === 'PKR' ? 'Rs.' : data.settings.currency;
  const trendingProducts = data.products
    .filter((p) => p.isFeatured || p.isNewArrival)
    .slice(0, 8);
  const multiColorShowcase = data.products
    .filter((p) => new Set(p.variants.map((v) => v.color).filter(Boolean)).size > 1)
    .slice(0, 12);
  const heroPhoto = '/images/hero-shopping.png';

  const departmentCounts = new Map<string, number>();
  for (const p of data.products) {
    departmentCounts.set(p.departmentId, (departmentCounts.get(p.departmentId) || 0) + 1);
  }

  return (
    <div className="space-y-12 pb-6">
      {/* Hero Sand Card (Page 1 Mockup) */}
      <section className="max-w-7xl mx-auto px-4 pt-6">
        <div className="bg-[#eadfcb] rounded-3xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-block bg-white text-[#1a1713] text-[10px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full">
              New Collection
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#1a1713] tracking-tight leading-[1.08]">
              Elevate your everyday, delivered to your door.
            </h1>

            <p className="text-sm sm:text-base text-[#5a5246] max-w-xl leading-relaxed">
              Groceries, fashion, footwear and home essentials in one cart. Use code{' '}
              <strong className="text-[#1a1713]">WELCOME10</strong> for 10% off or{' '}
              <strong className="text-[#1a1713]">FRESH200</strong> on groceries.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/shop"
                className="bg-[#1a1713] hover:bg-[#2d2821] text-white font-semibold px-6 py-3 rounded-full text-sm transition"
              >
                Shop now
              </Link>
              <Link
                href="/shop?sort=price-asc"
                className="border border-[#1a1713] text-[#1a1713] hover:bg-[#1a1713]/5 font-semibold px-6 py-3 rounded-full text-sm transition"
              >
                View offers
              </Link>
            </div>

            <div className="bg-white/95 rounded-2xl px-5 py-3 inline-flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#3f3930] border border-[#e6dfd2]">
              <span>Free shipping</span>
              <span>Easy returns</span>
              <span>Secure payment</span>
              <span>Cash on delivery</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] lg:aspect-square rounded-2xl overflow-hidden bg-[#d4c3a7] border border-[#dfd2ba]">
              <Image
                src={heroPhoto}
                alt="Happy shopper with colorful bags"
                fill
                unoptimized
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover object-top"
              />
              <span className="absolute bottom-3 left-3 bg-white/95 text-[#1a1713] text-[11px] font-semibold px-3 py-1 rounded-full shadow-2xs">
                {selectedZone
                  ? `Express to ${selectedZone.area} (${selectedZone.estimatedMinutesMin}–${selectedZone.estimatedMinutesMax}m)`
                  : 'Same-day grocery & parcels'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Department (Circular Icons Row) */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-[#1a1713]">Shop by department</h2>
          <Link href="/shop" className="text-xs font-semibold text-[#1a1713] hover:text-[#0b6658]">
            View all
          </Link>
        </div>

        {/* Mobile: horizontal scroll row; Tablet+: multi-row grid */}
        <div className="flex gap-4 overflow-x-auto pb-3 sm:pb-0 sm:grid sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10 sm:gap-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {data.departments
            .filter((dept) => (departmentCounts.get(dept.id) || 0) > 0)
            .map((dept, idx) => {
            const Icon = DEPT_ICONS[dept.icon] || Package;
            const colorIdx = idx % 4;
            const bgColors = [
              'bg-[#dceceb] text-[#0b6658]',
              'bg-[#eadfcb] text-[#1a1713]',
              'bg-[#e8e4f4] text-[#4f46e5]',
              'bg-[#fce9ec] text-[#be123c]',
            ];
            const count = departmentCounts.get(dept.id) || 0;
            return (
              <Link
                key={dept.id}
                href={`/shop?dept=${dept.slug}`}
                className="group flex flex-col items-center text-center gap-2 shrink-0 w-16 sm:w-auto"
              >
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 lg:w-18 lg:h-18 rounded-full flex items-center justify-center transition group-hover:scale-105 ${bgColors[colorIdx]}`}
                >
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
                </div>
                <div className="w-full">
                  <h3 className="text-[10px] sm:text-xs font-semibold text-[#1a1713] group-hover:text-[#0b6658] leading-tight line-clamp-2">
                    {dept.name.replace(' & Fresh', '').replace(' & Apparel', '')}
                  </h3>
                  <p className="text-[9px] sm:text-[11px] text-[#6f675c]">
                    {count} {count === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Automatic Product Slider — Multi-Color Fashion & Footwear Showcase */}
      <AutoProductSlider
        title="Shop by Color & Style"
        subtitle="Explore multi-color fashion, footwear & electronics — hover to pause"
        products={multiColorShowcase}
        departments={data.departments}
        currency={currency}
        viewAllHref="/shop?dept=clothing"
        intervalMs={3400}
      />

      {/* Two Promo Split Banners */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Season Sale Teal Card */}
          <div className="bg-[#0b6658] text-white rounded-3xl p-7 sm:p-9 flex flex-col justify-between min-h-[210px]">
            <div className="space-y-3">
              <span className="inline-block bg-white/95 text-[#0b6658] text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                Season Sale
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold">Up to 15% off</h3>
              <p className="text-xs sm:text-sm text-[#dceceb]">On selected items across groceries, fashion &amp; tech</p>
            </div>
            <div className="pt-5">
              <Link
                href="/shop?sort=price-asc"
                className="inline-block bg-white hover:bg-[#f7f3eb] text-[#1a1713] font-semibold px-5 py-2.5 rounded-full text-xs transition"
              >
                Shop now
              </Link>
            </div>
          </div>

          {/* New Arrivals Sand Card */}
          <div className="bg-[#eadfcb] text-[#1a1713] rounded-3xl p-7 sm:p-9 flex flex-col justify-between min-h-[210px]">
            <div className="space-y-3">
              <span className="inline-block bg-[#1a1713] text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                New Arrivals
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold">Discover the latest</h3>
              <p className="text-xs sm:text-sm text-[#5a5246]">Fresh picks across every department</p>
            </div>
            <div className="pt-5">
              <Link
                href="/shop?sort=newest"
                className="inline-block bg-[#1a1713] hover:bg-[#2d2821] text-white font-semibold px-5 py-2.5 rounded-full text-xs transition"
              >
                Explore now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trending Products (4-Column Grid) */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-[#1a1713]">Trending products</h2>
          <Link href="/shop?sort=popular" className="text-xs font-semibold text-[#1a1713] hover:text-[#0b6658]">
            View all
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trendingProducts.slice(0, 4).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              department={data.departments.find((d) => d.id === product.departmentId)}
            />
          ))}
        </div>
      </section>

      {/* Continuous Infinite Featured Deals & Top Picks — 3D 360° & Video Showcase */}
      <FeaturedDealsCarousel
        title="Featured Deals & Top Picks"
        subtitle="Continuous showcase with interactive 3D 360° rotation & product videos — hover to pause"
        products={data.products}
        departments={data.departments}
        currency={currency}
        viewAllHref="/shop?sort=price-asc"
      />

      {/* Bottom 3-Column Trust Strip (Page 2 Mockup) */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="bg-white border border-[#e6dfd2] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
          <div className="flex items-start gap-3">
            <Truck className="w-5 h-5 text-[#0b6658] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#1a1713] text-sm">Fast delivery</p>
              <p className="text-[#6f675c] mt-0.5">
                Same-day grocery ({selectedZone?.estimatedMinutesMin || 45}–{selectedZone?.estimatedMinutesMax || 90} mins), 1–2 days for parcels
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Headphones className="w-5 h-5 text-[#0b6658] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#1a1713] text-sm">24/7 support</p>
              <p className="text-[#6f675c] mt-0.5">Link any complaint or inquiry to your order number</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0b6658] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#1a1713] text-sm">Quality guaranteed</p>
              <p className="text-[#6f675c] mt-0.5">
                Free delivery over {currency} {(selectedZone?.freeDeliveryThreshold ?? 2500).toLocaleString()} · Easy returns per policy
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
