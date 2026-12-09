'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Lock, MapPin } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { CustomerAddress, GrocerySubstitutionPref, PaymentMethod } from '@/lib/types';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    data,
    authUser,
    authLoading,
    cart,
    cartSubtotal,
    appliedCoupon,
    couponError,
    applyCoupon,
    removeCoupon,
    clearCart,
    selectedZone,
    setSelectedZone,
    refreshStorefront,
  } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [saveNewAddress, setSaveNewAddress] = useState(true);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [deliverySlotLabel, setDeliverySlotLabel] = useState(
    data?.deliverySlots[0]?.label || 'Morning Express (9 AM - 12 PM)'
  );
  const [promoCode, setPromoCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [groceryPref, setGroceryPref] = useState<GrocerySubstitutionPref>('substitute');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Load saved customer details & addresses when authenticated as Customer
  useEffect(() => {
    if (!authUser || authUser.mainRole !== 'CUSTOMER') return;
    setCustomerName((prev) => prev || authUser.fullName);
    setCustomerPhone((prev) => prev || authUser.phone);
    setCustomerEmail((prev) => prev || authUser.email);

    let active = true;
    const loadAddresses = async () => {
      const res = await fetch('/api/customer/addresses', { cache: 'no-store' });
      if (!active || !res.ok) return;
      const json = await res.json();
      const list: CustomerAddress[] = json.addresses || [];
      setSavedAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) {
        setSelectedAddressId(def.id);
        setCustomerName(def.recipientName);
        setCustomerPhone(def.phone);
        setDeliveryAddress(def.addressLine);
        if (def.deliveryNotes) setDeliveryInstructions(def.deliveryNotes);
        const matchedZone = data?.deliveryZones.find(
          (z) => z.city === def.city && z.area === def.area
        );
        if (matchedZone) setSelectedZone(matchedZone);
      }
    };
    void loadAddresses();
    return () => {
      active = false;
    };
  }, [authUser, data?.deliveryZones, setSelectedZone]);

  useEffect(() => {
    if (appliedCoupon?.code) {
      setPromoCode(appliedCoupon.code);
    }
  }, [appliedCoupon]);

  const handleSelectAddress = (addrId: string) => {
    setSelectedAddressId(addrId);
    if (addrId === 'new') {
      setDeliveryAddress('');
      setDeliveryInstructions('');
      if (authUser) {
        setCustomerName(authUser.fullName);
        setCustomerPhone(authUser.phone);
      }
      return;
    }
    const addr = savedAddresses.find((a) => a.id === addrId);
    if (addr) {
      setCustomerName(addr.recipientName);
      setCustomerPhone(addr.phone);
      setDeliveryAddress(addr.addressLine);
      setDeliveryInstructions(addr.deliveryNotes || '');
      const matchedZone = data?.deliveryZones.find(
        (z) => z.city === addr.city && z.area === addr.area
      );
      if (matchedZone) setSelectedZone(matchedZone);
    }
  };

  const currency = data?.settings.currency === 'PKR' ? 'Rs.' : data?.settings.currency || 'Rs.';

  const shipmentPreview = useMemo(() => {
    const groups = new Map<string, typeof cart>();
    for (const item of cart) {
      const list = groups.get(item.deliveryType) || [];
      list.push(item);
      groups.set(item.deliveryType, list);
    }
    return Array.from(groups.entries());
  }, [cart]);

  const hasGrocery = cart.some((i) => i.deliveryType === 'grocery');

  const deliveryFee = useMemo(() => {
    if (!selectedZone) return 0;
    return cartSubtotal >= selectedZone.freeDeliveryThreshold ? 0 : selectedZone.deliveryCharge;
  }, [selectedZone, cartSubtotal]);

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const finalTotal = Math.max(0, cartSubtotal - discountAmount + deliveryFee);

  const handleApplyPromo = async () => {
    await applyCoupon(promoCode);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Double-check auth (middleware already blocks the page, but protect against race conditions)
    if (!authUser) {
      router.push('/login?role=customer&redirect=/checkout');
      return;
    }
    if (authUser.mainRole !== 'CUSTOMER') {
      setError('Please sign in with a Customer account to place orders.');
      return;
    }
    if (!selectedZone) {
      setError('Please select a serviceable delivery city and area.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      setError('Please enter your name, phone number, and delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      if (selectedAddressId === 'new' && saveNewAddress) {
        await fetch('/api/customer/addresses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            label: savedAddresses.length === 0 ? 'Home' : 'Saved Address',
            recipientName: customerName.trim(),
            phone: customerPhone.trim(),
            addressLine: deliveryAddress.trim(),
            city: selectedZone.city,
            area: selectedZone.area,
            deliveryNotes: deliveryInstructions.trim() || undefined,
            isDefault: savedAddresses.length === 0,
          }),
        }).catch(() => null);
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          deliveryAddress,
          city: selectedZone.city,
          area: selectedZone.area,
          deliveryInstructions,
          deliverySlotLabel,
          promoCode: appliedCoupon?.code || undefined,
          paymentMethod,
          grocerySubstitutionPref: groceryPref,
          items: cart.map((c) => ({
            productId: c.productId,
            variantId: c.variantId,
            quantity: c.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not place order.');
        setSubmitting(false);
        return;
      }
      clearCart();
      await refreshStorefront();
      router.push(`/account?order=${json.order.orderNumber}&placed=1`);
    } catch {
      setError('Network error while placing order.');
      setSubmitting(false);
    }
  };

  if (!data) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-[#6f675c]">Loading checkout...</div>;
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#1a1713]">Your cart is empty</h1>
        <p className="text-sm text-[#6f675c]">Add items from any department before checking out.</p>
        <Link href="/shop" className="inline-block bg-[#1a1713] text-white px-6 py-2.5 rounded-full text-sm font-semibold">
          Browse Storefront
        </Link>
      </div>
    );
  }

  const PAYMENT_LABELS: Record<PaymentMethod, string> = {
    cod: 'Cash on Delivery',
    card: 'Card (secure provider checkout)',
    bank_transfer: 'Bank transfer',
    mobile_wallet: 'Mobile wallet (JazzCash / EasyPaisa)',
  };

  const splitSummaryText = shipmentPreview
    .map(([t]) =>
      t === 'grocery'
        ? `Grocery (${selectedZone?.estimatedMinutesMin || 45}–${selectedZone?.estimatedMinutesMax || 90} mins)`
        : t === 'special'
        ? 'Special handling (1–2 days)'
        : 'Standard parcel (1–2 days)'
    )
    .join(' and ');

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left Column: Auth Gate (if guest) + Delivery, Payment, Substitution */}
        <div className="lg:col-span-7 space-y-5">
          {!authLoading && !authUser && (
            <div className="bg-[#dceceb] border border-[#b8d8d6] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-[#0b6658] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-bold text-[#1a1713] text-sm">
                    Sign in or create an account to place your order
                  </h2>
                  <p className="text-xs text-[#3f3930] mt-0.5">
                    Your guest cart ({cart.reduce((s, i) => s + i.quantity, 0)} items) and applied coupons will merge automatically.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Link
                  href="/login?role=customer&redirect=/checkout"
                  className="bg-[#1a1713] text-white px-4 py-2 rounded-full hover:bg-[#2d2821] transition"
                >
                  Sign in
                </Link>
                <Link
                  href="/register?redirect=/checkout"
                  className="bg-white text-[#1a1713] border border-[#dfd5c3] px-4 py-2 rounded-full hover:bg-[#faf7f1] transition"
                >
                  Create account
                </Link>
              </div>
            </div>
          )}

          {!authLoading && authUser && authUser.mainRole !== 'CUSTOMER' && (
            <div className="bg-[#f8e6e4] border border-[#e3b5b0] rounded-2xl p-4 text-xs text-[#9e473f]">
              You are currently signed in as <strong>{authUser.fullName}</strong> ({authUser.role}). Sign in with a Customer account to place customer orders.
            </div>
          )}

          {/* Delivery Details Card */}
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-bold text-[#1a1713] text-base">Delivery details</h1>
              {authUser?.mainRole === 'CUSTOMER' && (
                <span className="text-xs font-semibold text-[#0b6658] bg-[#dceceb] px-3 py-1 rounded-full">
                  Account: {authUser.fullName}
                </span>
              )}
            </div>

            {/* Saved Delivery Addresses */}
            {savedAddresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#3f3930] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#0b6658]" />
                  Saved delivery addresses
                </p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => handleSelectAddress(addr.id)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold text-left transition ${
                        selectedAddressId === addr.id
                          ? 'border-[#0b6658] bg-[#dceceb]/50 text-[#1a1713]'
                          : 'border-[#dfd5c3] bg-[#faf7f1] text-[#3f3930] hover:border-[#1a1713]'
                      }`}
                    >
                      <span>{addr.label}</span>
                      <span className="block text-[10px] font-normal text-[#6f675c]">
                        {addr.addressLine}, {addr.area}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleSelectAddress('new')}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
                      selectedAddressId === 'new'
                        ? 'border-[#0b6658] bg-[#dceceb]/50 text-[#1a1713]'
                        : 'border-[#dfd5c3] bg-white text-[#3f3930]'
                    }`}
                  >
                    + New address
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[#3f3930] block mb-1">Full name</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#3f3930] block mb-1">Phone number</label>
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+92-300-1234567"
                  className="w-full rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[#3f3930] block mb-1">Address</label>
              <input
                required
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House / Street / Block"
                className="w-full rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[#3f3930] block mb-1">City / Area</label>
                <select
                  value={selectedZone?.id || ''}
                  onChange={(e) => {
                    const z = data.deliveryZones.find((item) => item.id === e.target.value);
                    if (z) setSelectedZone(z);
                  }}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                >
                  {data.deliveryZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.city} — {z.area}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#3f3930] block mb-1">Delivery instructions (optional)</label>
                <input
                  value={deliveryInstructions}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[#3f3930] block mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[#3f3930] block mb-1">Delivery slot</label>
                <select
                  value={deliverySlotLabel}
                  onChange={(e) => setDeliverySlotLabel(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2.5 text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                >
                  {data.deliverySlots.map((slot) => (
                    <option key={slot.id} value={slot.label}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {authUser?.mainRole === 'CUSTOMER' && selectedAddressId === 'new' && (
              <label className="flex items-center gap-2 text-xs text-[#3f3930] cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveNewAddress}
                  onChange={(e) => setSaveNewAddress(e.target.checked)}
                  className="accent-[#0b6658]"
                />
                Save this delivery address to my profile
              </label>
            )}
          </div>

          {/* Payment Method Card */}
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-3">
            <h2 className="font-bold text-[#1a1713] text-base">Payment method</h2>
            <div className="space-y-2.5">
              {data.settings.enabledPaymentMethods.map((method) => (
                <label
                  key={method}
                  className="flex items-center gap-3 text-sm text-[#1a1713] cursor-pointer py-1"
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                    className="w-4 h-4 accent-[#0b6658]"
                  />
                  <span>{PAYMENT_LABELS[method]}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Substitution Preference Card */}
          {hasGrocery && (
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-3">
              <h2 className="font-bold text-[#1a1713] text-base">Substitution preference</h2>
              <p className="text-xs text-[#6f675c]">If a grocery item is unavailable:</p>
              <div className="flex flex-wrap gap-6 text-xs sm:text-sm text-[#1a1713]">
                {[
                  { id: 'substitute', label: 'Substitute' },
                  { id: 'remove', label: 'Remove it' },
                  { id: 'contact', label: 'Contact me' },
                ].map((opt) => (
                  <label key={opt.id} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="groceryPref"
                      checked={groceryPref === opt.id}
                      onChange={() => setGroceryPref(opt.id as GrocerySubstitutionPref)}
                      className="w-4 h-4 accent-[#0b6658]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Order Summary Card */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-4 sticky top-24">
            <h2 className="font-bold text-[#1a1713] text-base">Order summary</h2>

            {shipmentPreview.length > 0 && (
              <div className="bg-[#f5e7cd] border border-[#e3cca3] text-[#5b4319] rounded-xl p-3 text-xs leading-relaxed">
                Your order ships in {shipmentPreview.length}{' '}
                {shipmentPreview.length > 1 ? 'parcels' : 'parcel'}: {splitSummaryText}.
              </div>
            )}

            <div className="divide-y divide-[#f0eae0] text-xs sm:text-sm">
              {cart.map((item) => (
                <div key={item.variantId} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-[#1a1713]">
                    {item.name} · {item.variantTitle} × {item.quantity}
                  </span>
                  <span className="font-semibold text-[#1a1713] shrink-0">
                    {currency} {(item.price * item.quantity).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Code Row */}
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <input
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (WELCOME10)"
                  className="flex-1 rounded-xl border border-[#dfd5c3] bg-white px-3.5 py-2 text-xs uppercase text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="border border-[#0b6658] text-[#0b6658] hover:bg-[#dceceb]/40 text-xs font-semibold px-4 py-2 rounded-xl transition"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-xs text-[#9e473f]">{couponError}</p>}
              {appliedCoupon && (
                <div className="flex items-center justify-between text-xs text-[#0b6658] font-semibold">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Code {appliedCoupon.code} applied (-{currency} {appliedCoupon.discountAmount.toLocaleString()})
                  </span>
                  <button type="button" onClick={removeCoupon} className="text-[#9e473f] hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="border-t border-[#e6dfd2] pt-3 space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-[#3f3930]">
                <span>Item total</span>
                <span>{currency} {cartSubtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[#3f3930]">
                <span>Discount</span>
                <span>– {currency} {discountAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[#3f3930]">
                <span>Delivery charges</span>
                <span>{deliveryFee === 0 ? 'Rs. 0' : `${currency} ${deliveryFee.toLocaleString()}`}</span>
              </div>
              <div className="flex justify-between font-bold text-[#1a1713] text-base border-t border-[#e6dfd2] pt-2.5">
                <span>Payable</span>
                <span>{currency} {finalTotal.toLocaleString()}</span>
              </div>
            </div>

            {error && (
              <div className="bg-[#f8e6e4] border border-[#e3b5b0] text-[#9e473f] rounded-xl p-3 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {authUser?.mainRole === 'CUSTOMER' ? (
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#1a1713] hover:bg-[#2d2821] disabled:bg-[#cfc5b4] text-white font-semibold py-3.5 rounded-full text-sm transition"
              >
                {submitting ? 'Placing order...' : 'Place order'}
              </button>
            ) : (
              <Link
                href="/login?role=customer&redirect=/checkout"
                className="w-full block text-center bg-[#0b6658] hover:bg-[#085247] text-white font-semibold py-3.5 rounded-full text-sm transition"
              >
                Sign in to place order
              </Link>
            )}

            <p className="text-[11px] text-[#6f675c] text-center">
              Returns and refund rules apply as shown on each product.{' '}
              <Link href="/policies" className="text-[#0b6658] underline">View policies</Link>.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
