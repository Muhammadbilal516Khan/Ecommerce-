'use client';

import React from 'react';
import { useStore } from '@/components/StoreProvider';

export default function PoliciesPage() {
  const { data } = useStore();
  if (!data) return <div className="max-w-4xl mx-auto px-4 py-12 text-[#6f675c]">Loading policies...</div>;

  const { policies } = data.settings;
  const currency = data.settings.currency === 'PKR' ? 'Rs.' : data.settings.currency;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#1a1713]">Store Policies & Information</h1>
        <p className="text-sm text-[#6f675c] mt-1">
          Clear delivery, return, exchange, refund, privacy and terms before you place an order.
        </p>
      </div>

      <section id="about" className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-2">
        <h2 className="text-xl font-bold text-[#1a1713]">About Us</h2>
        <p className="text-sm text-[#3f3930] leading-relaxed">{policies.about}</p>
      </section>

      <section id="delivery" className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-3">
        <h2 className="text-xl font-bold text-[#1a1713]">Delivery & Shipping Policy</h2>
        <p className="text-sm text-[#3f3930] leading-relaxed">{policies.delivery}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
          {data.deliveryZones.map((z) => (
            <div key={z.id} className="p-3.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2]">
              <p className="font-bold text-[#1a1713]">{z.city} — {z.area}</p>
              <p className="text-[#6f675c] mt-0.5">
                Charge: {currency} {z.deliveryCharge} (Free over {currency} {z.freeDeliveryThreshold}) • Grocery ETA: {z.estimatedMinutesMin}-{z.estimatedMinutesMax} mins
              </p>
            </div>
          ))}
        </div>
      </section>

      <section id="returns" className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-3">
        <h2 className="text-xl font-bold text-[#1a1713]">Return, Exchange & Refund Policy</h2>
        <p className="text-sm text-[#3f3930] leading-relaxed">{policies.returns}</p>
        <div className="space-y-2 pt-2">
          <h3 className="text-sm font-bold text-[#1a1713]">Department-Specific Rules</h3>
          {data.departments.map((d) => (
            <div key={d.id} className="p-3.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2] text-xs">
              <p className="font-bold text-[#0b6658]">{d.name}</p>
              <p className="text-[#3f3930] mt-0.5">Return: {d.returnPolicy}</p>
              <p className="text-[#3f3930]">Exchange: {d.exchangePolicy}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="faqs" className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-3">
        <h2 className="text-xl font-bold text-[#1a1713]">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {policies.faqs.map((faq, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-[#faf7f1] border border-[#e6dfd2]">
              <p className="font-bold text-sm text-[#1a1713]">{faq.q}</p>
              <p className="text-xs text-[#3f3930] mt-1">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="privacy" className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-3">
        <h2 className="text-xl font-bold text-[#1a1713]">Privacy Policy & Terms and Conditions</h2>
        <p className="text-sm text-[#3f3930] leading-relaxed">{policies.privacy}</p>
        <p className="text-sm text-[#3f3930] leading-relaxed pt-3 border-t border-[#f0eae0]">{policies.terms}</p>
      </section>
    </div>
  );
}
