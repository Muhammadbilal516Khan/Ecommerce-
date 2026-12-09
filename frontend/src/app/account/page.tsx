'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Package,
  Search,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Heart,
  User,
  Clock,
  MapPin,
  MessageSquare,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { CustomerAddress, Order, ReturnRequest, SupportTicket } from '@/lib/types';
import { ProductCard } from '@/components/ProductCard';

function AccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const placedOrderNum = searchParams.get('order');
  const justPlaced = searchParams.get('placed') === '1';
  const initialTab = searchParams.get('tab') || 'orders';

  const { data, authUser, authLoading, logout, refreshAuth, wishlist, refreshStorefront } = useStore();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [returnsList, setReturnsList] = useState<ReturnRequest[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  const [lookupNumber, setLookupNumber] = useState(placedOrderNum || '');
  const [lookedUpOrder, setLookedUpOrder] = useState<Order | null>(null);
  const [feedback, setFeedback] = useState('');

  // Return modal
  const [returnModalOrder, setReturnModalOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnType, setReturnType] = useState<'return' | 'exchange' | 'refund'>('return');

  // Profile form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [commPrefs, setCommPrefs] = useState({ sms: true, email: true, whatsapp: true });

  // Password change form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // New Address form
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    recipientName: '',
    phone: '',
    addressLine: '',
    city: 'Lahore',
    area: 'Gulberg',
    deliveryNotes: '',
    isDefault: false,
  });

  // New Support Ticket form
  const [newTicket, setNewTicket] = useState({
    orderNumber: '',
    subject: '',
    message: '',
  });

  // Redirect unauthenticated or non-customer users
  useEffect(() => {
    if (authLoading) return;
    if (!authUser) {
      router.replace('/login?role=customer&redirect=/account');
    } else if (authUser.mainRole === 'ADMIN') {
      router.replace('/admin');
    } else if (authUser.mainRole === 'WORKER') {
      router.replace('/worker');
    }
  }, [authLoading, authUser, router]);

  const currency = data?.settings.currency === 'PKR' ? 'Rs.' : data?.settings.currency || 'Rs.';

  const loadAccountData = useCallback(async () => {
    if (!authUser || authUser.mainRole !== 'CUSTOMER') return;
    const [ordRes, profRes, addrRes, retRes, supRes] = await Promise.all([
      fetch('/api/orders', { cache: 'no-store' }),
      fetch('/api/customer/profile', { cache: 'no-store' }),
      fetch('/api/customer/addresses', { cache: 'no-store' }),
      fetch('/api/customer/returns', { cache: 'no-store' }),
      fetch('/api/customer/support', { cache: 'no-store' }),
    ]);

    if (ordRes.ok) {
      const json = await ordRes.json();
      setOrders(json.orders || []);
    }
    if (profRes.ok) {
      const json = await profRes.json();
      if (json.profile) {
        setFullName(json.profile.fullName || '');
        setPhone(json.profile.phone || '');
        setCommPrefs(json.profile.communicationPrefs || { sms: true, email: true, whatsapp: true });
        setNewAddr((prev) => ({
          ...prev,
          recipientName: prev.recipientName || json.profile.fullName || '',
          phone: prev.phone || json.profile.phone || '',
        }));
      }
    }
    if (addrRes.ok) {
      const json = await addrRes.json();
      setAddresses(json.addresses || []);
    }
    if (retRes.ok) {
      const json = await retRes.json();
      setReturnsList(json.returnRequests || []);
    }
    if (supRes.ok) {
      const json = await supRes.json();
      setTickets(json.tickets || []);
    }

    if (placedOrderNum) {
      const one = await fetch(`/api/orders?orderNumber=${encodeURIComponent(placedOrderNum)}`, {
        cache: 'no-store',
      });
      if (one.ok) {
        const j = await one.json();
        setLookedUpOrder(j.order);
      }
    }
  }, [authUser, placedOrderNum]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    if (!lookupNumber.trim()) {
      setLookedUpOrder(null);
      return;
    }
    const res = await fetch(`/api/orders?orderNumber=${encodeURIComponent(lookupNumber.trim())}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const j = await res.json();
      setLookedUpOrder(j.order);
    } else {
      setLookedUpOrder(null);
      const err = await res.json().catch(() => ({}));
      setFeedback(err.error || `Order "${lookupNumber}" was not found for your account.`);
    }
  };

  const handleCancelOrder = async (order: Order) => {
    setFeedback('');
    const res = await fetch(`/api/orders/${order.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'transition_status',
        status: 'cancelled',
        note: 'Cancelled by customer within allowed cancellation window.',
      }),
    });
    const j = await res.json();
    if (!res.ok) {
      setFeedback(j.error || 'Cannot cancel this order.');
      return;
    }
    setFeedback(`Order ${order.orderNumber} cancelled and reserved stock released.`);
    await loadAccountData();
    await refreshStorefront();
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnModalOrder || !returnReason.trim()) return;
    const res = await fetch('/api/customer/returns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: returnModalOrder.orderNumber,
        requestType: returnType,
        reason: returnReason,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setFeedback(`${returnType.toUpperCase()} request submitted for ${returnModalOrder.orderNumber}.`);
      setReturnModalOrder(null);
      setReturnReason('');
      await loadAccountData();
    } else {
      setFeedback(json.error || 'Could not submit return request.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const res = await fetch('/api/customer/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, phone, communicationPrefs: commPrefs }),
    });
    if (res.ok) {
      setFeedback('Profile and communication preferences saved.');
      await refreshAuth();
      await loadAccountData();
    } else {
      setFeedback('Failed to update profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const json = await res.json();
    if (res.ok) {
      setCurrentPassword('');
      setNewPassword('');
      setFeedback('Password updated securely.');
    } else {
      setFeedback(json.error || 'Could not change password.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const res = await fetch('/api/customer/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAddr),
    });
    const json = await res.json();
    if (res.ok) {
      setAddresses(json.addresses || []);
      setNewAddr((prev) => ({ ...prev, addressLine: '', deliveryNotes: '' }));
      setFeedback('Delivery address added.');
    } else {
      setFeedback(json.error || 'Could not add address.');
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    const res = await fetch(`/api/customer/addresses?addressId=${encodeURIComponent(addressId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const json = await res.json();
      setAddresses(json.addresses || []);
      setFeedback('Address removed.');
    }
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    const res = await fetch('/api/customer/addresses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addressId, isDefault: true }),
    });
    if (res.ok) {
      const json = await res.json();
      setAddresses(json.addresses || []);
      setFeedback('Default delivery address updated.');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    const res = await fetch('/api/customer/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTicket),
    });
    const json = await res.json();
    if (res.ok) {
      setNewTicket({ orderNumber: '', subject: '', message: '' });
      setFeedback(`Support ticket ${json.ticket.ticketNumber} created.`);
      await loadAccountData();
    } else {
      setFeedback(json.error || 'Could not submit support request.');
    }
  };

  if (authLoading || !authUser || authUser.mainRole !== 'CUSTOMER') {
    return <div className="max-w-6xl mx-auto px-4 py-12 text-[#6f675c]">Verifying customer session...</div>;
  }

  const displayedOrders = lookedUpOrder
    ? [lookedUpOrder, ...orders.filter((o) => o.id !== lookedUpOrder.id)]
    : orders;

  const wishedProducts = data?.products.filter((p) => wishlist.includes(p.id)) || [];

  return (
    <div suppressHydrationWarning className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {justPlaced && placedOrderNum && (
        <div className="bg-[#dceceb] border border-[#b8d8d6] rounded-2xl p-5 flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#0b6658] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-bold text-[#1a1713] text-lg">
              Order {placedOrderNum} Confirmed!
            </h2>
            <p className="text-sm text-[#3f3930] mt-0.5">
              Stock has been reserved and confirmation notifications have been queued. Track your shipment stages below.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div className="bg-[#1a1713] text-white rounded-2xl px-4 py-3 text-sm">{feedback}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1a1713]">
            Welcome, {authUser.fullName}
          </h1>
          <p className="text-sm text-[#6f675c]">
            {authUser.email} · Customer Dashboard
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await logout();
            router.push('/');
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#f8e6e4] text-xs font-semibold text-[#9e473f] transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>

      {/* Dashboard Navigation Tabs */}
      <div className="flex flex-wrap bg-white border border-[#e6dfd2] rounded-2xl p-1.5 gap-1 text-xs font-semibold">
        {[
          { id: 'orders', label: `My Orders (${orders.length})`, icon: Package },
          { id: 'addresses', label: `Addresses (${addresses.length})`, icon: MapPin },
          { id: 'returns', label: `Returns & Refunds (${returnsList.length})`, icon: RotateCcw },
          { id: 'support', label: `Support (${tickets.length})`, icon: MessageSquare },
          { id: 'wishlist', label: `Wishlist (${wishedProducts.length})`, icon: Heart },
          { id: 'profile', label: 'Profile & Security', icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition ${
                activeTab === tab.id ? 'bg-[#1a1713] text-white' : 'text-[#6f675c] hover:bg-[#faf7f1]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ORDERS TAB */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <form onSubmit={handleTrackOrder} className="bg-white border border-[#e6dfd2] rounded-2xl p-4 flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#9a9080] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={lookupNumber}
                onChange={(e) => setLookupNumber(e.target.value)}
                placeholder="Track your order by number (e.g. ORD-1001)"
                className="w-full pl-10 pr-4 py-2 rounded-full border border-[#dfd5c3] bg-[#faf7f1] text-sm text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="bg-[#0b6658] hover:bg-[#085247] text-white text-sm font-semibold px-5 py-2 rounded-full transition"
            >
              Track Order
            </button>
          </form>

          {displayedOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-10 text-center space-y-3">
              <p className="text-[#6f675c]">No orders found for your account yet.</p>
              <Link href="/shop" className="inline-block bg-[#1a1713] text-white px-5 py-2.5 rounded-full text-sm font-semibold">
                Start Shopping
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {displayedOrders.map((order) => {
                const canCancel = ['new', 'confirmed'].includes(order.orderStatus);
                return (
                  <div key={order.id} className="bg-white border border-[#e6dfd2] rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eae0] pb-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-bold text-lg text-[#1a1713]">{order.orderNumber}</span>
                          <span className="px-3 py-0.5 rounded-full text-xs font-bold uppercase bg-[#dceceb] text-[#0b6658]">
                            {order.orderStatus}
                          </span>
                          <span className="px-3 py-0.5 rounded-full text-xs font-semibold uppercase bg-[#f1ebe0] text-[#3f3930]">
                            Payment: {order.paymentStatus} ({order.paymentMethod.toUpperCase()})
                          </span>
                        </div>
                        <p className="text-xs text-[#6f675c] mt-1">
                          Deliver to: {order.deliveryAddress}, {order.area}, {order.city}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-lg text-[#1a1713]">
                          {currency} {order.totalAmount.toLocaleString()}
                        </p>
                        <p className="text-xs text-[#6f675c]">
                          {new Date(order.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Split Shipments */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {order.shipments.map((shp) => (
                        <div key={shp.id} className="rounded-xl bg-[#faf7f1] border border-[#e6dfd2] p-3.5 text-xs space-y-1.5">
                          <div className="flex items-center justify-between font-bold text-[#1a1713]">
                            <span>{shp.shipmentNumber} — {shp.departmentGroup}</span>
                            <span className="uppercase text-[#0b6658]">{shp.shipmentStatus}</span>
                          </div>
                          <p className="text-[#3f3930]">ETA: {shp.estimatedArrival}</p>
                          {shp.trackingRef && <p className="text-[#6f675c]">Tracking: {shp.courierName} ({shp.trackingRef})</p>}
                          <ul className="pt-1.5 border-t border-[#e6dfd2] space-y-1">
                            {order.items
                              .filter((i) => i.shipmentId === shp.id)
                              .map((item) => (
                                <li key={item.id} className="flex justify-between">
                                  <span>
                                    {item.productNameSnapshot} ({item.variantTitleSnapshot}) × {item.quantity}
                                  </span>
                                  <span className="font-semibold">{currency} {item.lineTotal.toLocaleString()}</span>
                                </li>
                              ))}
                          </ul>
                        </div>
                      ))}
                    </div>

                    {/* Status History */}
                    <div className="bg-[#faf7f1] rounded-xl p-3 border border-[#f0eae0] space-y-1.5">
                      <p className="text-xs font-bold text-[#3f3930] flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0b6658]" /> Status Timeline
                      </p>
                      {order.statusHistory.map((h) => (
                        <div key={h.id} className="text-xs text-[#3f3930] flex flex-wrap justify-between gap-2">
                          <span>
                            <strong className="uppercase text-[#1a1713]">{h.toStatus}</strong> — {h.note}
                          </span>
                          <span className="text-[#9a9080]">{new Date(h.createdAt).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f8e6e4] text-[#9e473f] border border-[#e3b5b0] text-xs font-semibold hover:bg-[#f2d6d3]"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel Order
                        </button>
                      )}
                      {order.orderStatus === 'delivered' && (
                        <button
                          type="button"
                          onClick={() => setReturnModalOrder(order)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#dceceb] text-[#0b6658] border border-[#b8d8d6] text-xs font-semibold hover:bg-[#cce3e1]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Request Return / Exchange / Refund
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setNewTicket((prev) => ({ ...prev, orderNumber: order.orderNumber }));
                          setActiveTab('support');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f1ebe0] text-[#3f3930] text-xs font-semibold hover:bg-[#eadfcb]"
                      >
                        Need Help with Order?
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ADDRESSES TAB */}
      {activeTab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-bold text-[#1a1713] text-base">Saved Delivery Addresses</h2>
            {addresses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-6 text-sm text-[#6f675c]">
                No saved addresses yet. Add one on the right for faster checkout.
              </div>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="bg-white rounded-2xl border border-[#e6dfd2] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#1a1713]">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="bg-[#dceceb] text-[#0b6658] px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-[#3f3930]">{addr.recipientName} · {addr.phone}</p>
                    <p className="text-[#6f675c]">{addr.addressLine}, {addr.area}, {addr.city}</p>
                    {addr.deliveryNotes && <p className="text-[#9a9080] italic">{addr.deliveryNotes}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="px-3 py-1.5 rounded-full border border-[#dfd5c3] font-semibold hover:bg-[#faf7f1]"
                      >
                        Set default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="p-2 rounded-full text-[#9e473f] hover:bg-[#f8e6e4]"
                      aria-label="Delete address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddAddress} className="lg:col-span-5 bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-[#1a1713] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#0b6658]" /> Add Delivery Address
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                placeholder="Label (Home / Office)"
                value={newAddr.label}
                onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
              />
              <input
                required
                placeholder="Recipient Name"
                value={newAddr.recipientName}
                onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
              />
            </div>
            <input
              required
              placeholder="Phone Number"
              value={newAddr.phone}
              onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
            />
            <input
              required
              placeholder="Street / House / Block"
              value={newAddr.addressLine}
              onChange={(e) => setNewAddr({ ...newAddr, addressLine: e.target.value })}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={`${newAddr.city}::${newAddr.area}`}
                onChange={(e) => {
                  const [city, area] = e.target.value.split('::');
                  setNewAddr({ ...newAddr, city, area });
                }}
                className="col-span-2 rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
              >
                {(data?.deliveryZones || []).map((z) => (
                  <option key={z.id} value={`${z.city}::${z.area}`}>
                    {z.city} — {z.area}
                  </option>
                ))}
              </select>
            </div>
            <input
              placeholder="Delivery notes (optional)"
              value={newAddr.deliveryNotes}
              onChange={(e) => setNewAddr({ ...newAddr, deliveryNotes: e.target.value })}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
            />
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newAddr.isDefault}
                onChange={(e) => setNewAddr({ ...newAddr, isDefault: e.target.checked })}
                className="accent-[#0b6658]"
              />
              Set as default address
            </label>
            <button type="submit" className="w-full bg-[#1a1713] text-white font-bold py-2.5 rounded-full">
              Save Address
            </button>
          </form>
        </div>
      )}

      {/* RETURNS & REFUNDS TAB */}
      {activeTab === 'returns' && (
        <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
          <h2 className="font-bold text-[#1a1713] text-base">My Return, Exchange &amp; Refund Requests</h2>
          {returnsList.length === 0 ? (
            <p className="text-sm text-[#6f675c]">No return or refund requests yet. You can request a return on any delivered order.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {returnsList.map((ret) => (
                <div key={ret.id} className="p-4 rounded-xl bg-[#faf7f1] border border-[#e6dfd2] flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm text-[#1a1713]">
                      {ret.orderNumber} — {ret.requestType.toUpperCase()} ({ret.itemName})
                    </p>
                    <p className="text-[#3f3930] mt-0.5">Reason: {ret.reason}</p>
                    {ret.decisionReason && (
                      <p className="text-[#6f675c] mt-0.5">Note: {ret.decisionReason}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className={`px-3 py-1 rounded-full font-bold uppercase ${
                      ret.decision === 'approved'
                        ? 'bg-[#dceceb] text-[#0b6658]'
                        : ret.decision === 'rejected'
                        ? 'bg-[#f8e6e4] text-[#9e473f]'
                        : 'bg-[#f5e7cd] text-[#8a5d1c]'
                    }`}>
                      {ret.decision}
                    </span>
                    {ret.refundAmount > 0 && (
                      <p className="font-bold text-[#1a1713] mt-1">
                        Refund: {currency} {ret.refundAmount.toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUPPORT TAB */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-bold text-[#1a1713] text-base">My Support Requests</h2>
            {tickets.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-6 text-sm text-[#6f675c]">
                No support requests yet.
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="bg-white rounded-2xl border border-[#e6dfd2] p-4 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm text-[#1a1713]">
                      {t.ticketNumber} {t.orderNumber ? `(${t.orderNumber})` : ''}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#dceceb] text-[#0b6658] font-bold uppercase">
                      {t.status}
                    </span>
                  </div>
                  <p className="font-semibold text-[#1a1713]">{t.subject}</p>
                  <p className="text-[#6f675c]">{t.message}</p>
                  {Array.isArray(t.replies) && t.replies.length > 0 && (
                    <div className="bg-[#faf7f1] rounded-xl p-3 space-y-1.5 border border-[#f0eae0]">
                      <p className="font-bold text-[#0b6658]">Support Responses:</p>
                      {t.replies.map((rep) => (
                        <div key={rep.id} className="text-[#3f3930]">
                          <strong>{rep.senderName}:</strong> {rep.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleCreateTicket} className="lg:col-span-5 bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3 text-xs">
            <h3 className="font-bold text-sm text-[#1a1713]">Contact Customer Support</h3>
            <input
              placeholder="Order Number (optional, e.g. ORD-1001)"
              value={newTicket.orderNumber}
              onChange={(e) => setNewTicket({ ...newTicket, orderNumber: e.target.value })}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
            />
            <input
              required
              placeholder="Subject *"
              value={newTicket.subject}
              onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
            />
            <textarea
              required
              rows={4}
              placeholder="Describe how we can help..."
              value={newTicket.message}
              onChange={(e) => setNewTicket({ ...newTicket, message: e.target.value })}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
            />
            <button type="submit" className="w-full bg-[#0b6658] text-white font-bold py-2.5 rounded-full">
              Submit Support Ticket
            </button>
          </form>
        </div>
      )}

      {/* WISHLIST TAB */}
      {activeTab === 'wishlist' && (
        <div>
          {wishedProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-10 text-center text-[#6f675c]">
              No saved favourites yet. Tap the heart icon on any product to save it here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {wishedProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  department={data?.departments.find((d) => d.id === p.departmentId)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* PROFILE & SECURITY TAB */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-4">
            <h2 className="font-bold text-[#1a1713]">Profile &amp; Communication Preferences</h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-[#3f3930] block mb-1">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2 text-[#1a1713]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#3f3930] block mb-1">Email</label>
                <input
                  disabled
                  value={authUser.email}
                  className="w-full rounded-xl border border-[#e6dfd2] bg-[#f1ebe0] px-3.5 py-2 text-[#6f675c]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#3f3930] block mb-1">Phone Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2 text-[#1a1713]"
                />
              </div>
            </div>

            <div className="border-t border-[#e6dfd2] pt-4 space-y-2.5">
              <p className="text-xs font-bold text-[#1a1713]">Order Notification Channels</p>
              <div className="flex flex-wrap gap-4 text-xs text-[#3f3930]">
                {(['sms', 'email', 'whatsapp'] as const).map((ch) => (
                  <label key={ch} className="flex items-center gap-2 cursor-pointer uppercase font-semibold">
                    <input
                      type="checkbox"
                      checked={commPrefs[ch]}
                      onChange={(e) => setCommPrefs({ ...commPrefs, [ch]: e.target.checked })}
                      className="accent-[#0b6658]"
                    />
                    <span>{ch}</span>
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" className="bg-[#0b6658] hover:bg-[#085247] text-white text-xs font-bold px-5 py-2.5 rounded-full">
              Save Profile
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="bg-white rounded-2xl border border-[#e6dfd2] p-6 space-y-4">
            <h2 className="font-bold text-[#1a1713]">Change Password</h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-[#3f3930] block mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2 text-[#1a1713]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#3f3930] block mb-1">New Password (8+ chars)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2 text-[#1a1713]"
                />
              </div>
            </div>
            <button type="submit" className="bg-[#1a1713] hover:bg-[#2d2821] text-white text-xs font-bold px-5 py-2.5 rounded-full">
              Update Password
            </button>
          </form>
        </div>
      )}

      {/* Return/Exchange Modal */}
      {returnModalOrder && (
        <div className="fixed inset-0 z-50 bg-[#1a1713]/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form onSubmit={handleSubmitReturn} className="bg-white rounded-2xl border border-[#e6dfd2] max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-bold text-lg text-[#1a1713]">
              After-Sales Request ({returnModalOrder.orderNumber})
            </h3>
            <div>
              <label className="text-xs font-semibold text-[#3f3930] block mb-1">Request Type</label>
              <select
                value={returnType}
                onChange={(e) => setReturnType(e.target.value as 'return' | 'exchange' | 'refund')}
                className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-sm text-[#1a1713]"
              >
                <option value="return">Return Item</option>
                <option value="exchange">Size / Variant Exchange</option>
                <option value="refund">Refund Request</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#3f3930] block mb-1">Reason *</label>
              <textarea
                required
                rows={3}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Describe size issue, damage, or missing item..."
                className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-sm text-[#1a1713]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReturnModalOrder(null)}
                className="px-4 py-2 rounded-full border border-[#dfd5c3] text-sm font-semibold text-[#3f3930]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#0b6658] text-white text-sm font-semibold"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-4 py-12 text-[#6f675c]">Loading account...</div>}>
      <AccountContent />
    </Suspense>
  );
}
