'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  LogOut,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { Order, PickingItemStatus, StaffAccount, SupportTicket, WorkerPosition } from '@/lib/types';

interface WorkerStats {
  pendingCount: number;
  completedCount: number;
  totalAssigned: number;
}

interface ReferencedOrderSummary {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  customerName: string;
  customerPhone: string;
  city: string;
  area: string;
  totalAmount: number;
}

const POSITION_LABELS: Record<WorkerPosition, string> = {
  order_worker: 'ORDER WORKER',
  picker_packer: 'PICKER / PACKER',
  delivery_worker: 'DELIVERY WORKER',
  support_worker: 'SUPPORT WORKER',
};

export default function WorkerPanelPage() {
  const router = useRouter();
  const { authUser, authLoading, logout } = useStore();

  const [worker, setWorker] = useState<StaffAccount | null>(null);
  const [position, setPosition] = useState<WorkerPosition | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [referencedOrders, setReferencedOrders] = useState<ReferencedOrderSummary[]>([]);
  const [stats, setStats] = useState<WorkerStats>({ pendingCount: 0, completedCount: 0, totalAssigned: 0 });
  const [taskView, setTaskView] = useState<'pending' | 'completed'>('pending');
  const [toast, setToast] = useState('');
  const [loadingTasks, setLoadingTasks] = useState(true);

  // Form states
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [showNoteDrawer, setShowNoteDrawer] = useState<Record<string, boolean>>({});
  const [internalNotes, setInternalNotes] = useState<Record<string, string>>({});
  const [parcelCounts, setParcelCounts] = useState<Record<string, string>>({});
  const [handlingNotes, setHandlingNotes] = useState<Record<string, string>>({});
  const [codCollected, setCodCollected] = useState<Record<string, string>>({});
  const [codHandedOver, setCodHandedOver] = useState<Record<string, string>>({});
  const [failedReason, setFailedReason] = useState<Record<string, string>>({});
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!authUser) {
      router.replace('/login?role=worker');
    } else if (authUser.mainRole === 'ADMIN') {
      router.replace('/admin');
    } else if (authUser.mainRole === 'CUSTOMER') {
      router.replace('/account');
    }
  }, [authLoading, authUser, router]);

  const loadWorkerTasks = useCallback(async () => {
    if (!authUser || authUser.mainRole !== 'WORKER') return;
    setLoadingTasks(true);
    try {
      const res = await fetch('/api/worker/tasks', { cache: 'no-store' });
      if (!res.ok) {
        setLoadingTasks(false);
        return;
      }
      const json = await res.json();
      setWorker(json.worker || null);
      setPosition(json.position || null);
      setOrders(json.orders || []);
      setTickets(json.tickets || []);
      setReferencedOrders(json.referencedOrders || []);
      setStats(json.stats || { pendingCount: 0, completedCount: 0, totalAssigned: 0 });
    } finally {
      setLoadingTasks(false);
    }
  }, [authUser]);

  useEffect(() => {
    void loadWorkerTasks();
  }, [loadWorkerTasks]);

  const visibleOrders = useMemo(() => {
    if (position === 'order_worker') {
      return orders.filter((o) =>
        taskView === 'pending'
          ? ['new', 'confirmed'].includes(o.orderStatus)
          : !['new', 'confirmed'].includes(o.orderStatus)
      );
    }
    if (position === 'picker_packer') {
      return orders.filter((o) =>
        taskView === 'pending'
          ? ['confirmed', 'picking'].includes(o.orderStatus)
          : ['packed', 'shipped', 'delivered'].includes(o.orderStatus)
      );
    }
    if (position === 'delivery_worker') {
      return orders.filter((o) =>
        taskView === 'pending'
          ? ['packed', 'shipped'].includes(o.orderStatus)
          : ['delivered', 'failed'].includes(o.orderStatus)
      );
    }
    return orders;
  }, [orders, position, taskView]);

  const visibleTickets = useMemo(() => {
    return tickets.filter((t) =>
      taskView === 'pending' ? t.status !== 'resolved' : t.status === 'resolved'
    );
  }, [tickets, taskView]);

  if (authLoading || !authUser || authUser.mainRole !== 'WORKER' || (loadingTasks && !worker)) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-[#6f675c]">
        Loading Worker Operations...
      </div>
    );
  }

  if (!worker || !position) {
    return (
      <div className="max-w-md mx-auto px-4 py-12 text-[#9e473f]">
        Unable to load worker profile. Please sign in again.
      </div>
    );
  }

  const roleHeaderLabel = POSITION_LABELS[position] || position.toUpperCase();

  const activePickOrder =
    visibleOrders.find((o) => o.id === selectedOrderId) ||
    visibleOrders[0] ||
    null;

  const collectedCount = activePickOrder
    ? activePickOrder.items.filter((i) => i.pickingStatus === 'collected').length
    : 0;
  const totalItems = activePickOrder ? activePickOrder.items.length : 0;

  return (
    <div suppressHydrationWarning className="min-h-screen bg-[#f7f3eb] flex flex-col">
      <div className="max-w-lg w-full mx-auto flex-1 flex flex-col bg-[#f7f3eb] sm:my-4 sm:rounded-3xl sm:border sm:border-[#e6dfd2] overflow-hidden shadow-xs">
        {/* Deep Teal Mobile Header */}
        <header className="bg-[#0b6658] text-white px-5 pt-4 pb-5 space-y-3">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#cfe7e4]">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-white">
              <ArrowLeft className="w-3 h-3" /> Store
            </Link>
            <div className="flex items-center gap-2">
              <span className="bg-white/15 px-2.5 py-0.5 rounded-full font-semibold text-white">
                {worker.workerCode || worker.id} · {worker.isActive ? 'Active' : 'Inactive'}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  router.push('/login?role=worker');
                }}
                className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 px-2.5 py-0.5 rounded-full text-white font-semibold transition"
              >
                <LogOut className="w-3 h-3" /> Sign out
              </button>
            </div>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#cfe7e4]">
              {roleHeaderLabel} · {worker.fullName.toUpperCase()}
              {position === 'picker_packer' && activePickOrder
                ? ` · #${activePickOrder.orderNumber}`
                : ''}
            </p>
            <h1 className="text-2xl font-extrabold mt-0.5">
              {position === 'picker_packer'
                ? 'Packing & Picking'
                : position === 'order_worker'
                ? 'Order Confirmation'
                : position === 'delivery_worker'
                ? 'Assigned Deliveries'
                : 'Support Desk'}
            </h1>
            <p className="text-xs text-[#dceceb] mt-0.5">
              Pending: <strong>{stats.pendingCount}</strong> · Completed: <strong>{stats.completedCount}</strong>
              {position === 'picker_packer' && activePickOrder
                ? ` · ${collectedCount}/${totalItems} picked`
                : ''}
            </p>
          </div>

          {/* Pending / Completed Switch */}
          <div className="flex gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setTaskView('pending');
                setSelectedOrderId('');
              }}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition ${
                taskView === 'pending' ? 'bg-white text-[#0b6658]' : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              Pending Work ({stats.pendingCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setTaskView('completed');
                setSelectedOrderId('');
              }}
              className={`px-3.5 py-1.5 rounded-full font-semibold transition ${
                taskView === 'completed' ? 'bg-white text-[#0b6658]' : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              Completed ({stats.completedCount})
            </button>
          </div>

          {/* Order selector pills when picker has multiple orders */}
          {position === 'picker_packer' && visibleOrders.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pt-1">
              {visibleOrders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => setSelectedOrderId(ord.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                    activePickOrder?.id === ord.id
                      ? 'bg-white text-[#0b6658]'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {ord.orderNumber} ({ord.orderStatus})
                </button>
              ))}
            </div>
          )}
        </header>

        {toast && (
          <div className="mx-4 mt-4 bg-[#1a1713] text-white px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#9ad9ce] shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Main Content Body */}
        <div className="flex-1 p-4 space-y-3 overflow-y-auto">
          {/* PICKER & PACKER */}
          {position === 'picker_packer' && activePickOrder && (
            <>
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-3.5 text-xs flex justify-between items-center">
                <div>
                  <span className="font-bold text-[#1a1713] text-sm">{activePickOrder.orderNumber}</span>
                  <p className="text-[#6f675c]">{activePickOrder.city} · {activePickOrder.area}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#dceceb] text-[#0b6658] font-bold uppercase">
                  {activePickOrder.orderStatus}
                </span>
              </div>

              {activePickOrder.items.map((item) => {
                const isCollected = item.pickingStatus === 'collected';
                const canEditPick = ['confirmed', 'picking'].includes(activePickOrder.orderStatus);
                const updateItem = async (st: PickingItemStatus, reasonText?: string) => {
                  const res = await fetch(`/api/orders/${activePickOrder.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'update_picking_item',
                      itemId: item.id,
                      pickingStatus: st,
                      pickingNote: reasonText,
                    }),
                  });
                  if (res.ok) {
                    notify(`Marked ${item.skuSnapshot} as ${st}.`);
                    void loadWorkerTasks();
                  } else {
                    const j = await res.json().catch(() => ({}));
                    notify(j.error || 'Action failed.');
                  }
                };

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-[#e6dfd2] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        disabled={!canEditPick}
                        aria-label={`Toggle collected for ${item.productNameSnapshot}`}
                        onClick={() =>
                          updateItem(
                            isCollected ? 'pending' : 'collected',
                            isCollected ? undefined : 'Freshness & variant verified'
                          )
                        }
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition border ${
                          isCollected
                            ? 'bg-[#2563eb] border-[#2563eb] text-white'
                            : 'bg-white border-[#c8bfb0] text-transparent'
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </button>

                      <div className="min-w-0">
                        <p className="font-bold text-sm text-[#1a1713] truncate">
                          {item.productNameSnapshot}
                        </p>
                        <p className="text-xs text-[#6f675c]">
                          {item.variantTitleSnapshot}
                          {item.sizeSnapshot ? ` · Size ${item.sizeSnapshot}` : ''}
                          {item.colorSnapshot ? ` · ${item.colorSnapshot}` : ''} · Qty {item.quantity}
                          {item.pickingStatus !== 'pending' && item.pickingStatus !== 'collected' && (
                            <span className="ml-1.5 font-semibold text-[#9e473f] uppercase">
                              ({item.pickingStatus})
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {!isCollected && canEditPick && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const reason = prompt('Reason for marking unavailable:', 'Out of stock') || 'Unavailable';
                            void updateItem('unavailable', reason);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            item.pickingStatus === 'unavailable'
                              ? 'bg-[#9e473f] text-white border-[#9e473f]'
                              : 'border-[#c97b74] text-[#9e473f] bg-white hover:bg-[#f8e6e4]'
                          }`}
                        >
                          Unavailable
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const reason = prompt('Substitution details:', `Substituted (${activePickOrder.grocerySubstitutionPref})`) || 'Substituted';
                            void updateItem('substituted', reason);
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            item.pickingStatus === 'substituted'
                              ? 'bg-[#1a1713] text-white border-[#1a1713]'
                              : 'border-[#dfd5c3] text-[#1a1713] bg-white hover:bg-[#f7f3eb]'
                          }`}
                        >
                          Substitute
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              <p className="text-xs text-[#6f675c] px-1 pt-1">
                Instruction: {activePickOrder.deliveryInstructions || `Grocery preference: ${activePickOrder.grocerySubstitutionPref}`}
              </p>

              {showNoteDrawer[activePickOrder.id] && (
                <div className="bg-white rounded-2xl border border-[#e6dfd2] p-4 space-y-2.5 text-xs">
                  <input
                    type="number"
                    min={1}
                    placeholder="Parcel Count (default 1)"
                    value={parcelCounts[activePickOrder.id] || ''}
                    onChange={(e) => setParcelCounts({ ...parcelCounts, [activePickOrder.id]: e.target.value })}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  />
                  <input
                    placeholder="Special handling notes (e.g. Chilled ice pack added)"
                    value={handlingNotes[activePickOrder.id] || ''}
                    onChange={(e) => setHandlingNotes({ ...handlingNotes, [activePickOrder.id]: e.target.value })}
                    className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                  />
                </div>
              )}
            </>
          )}

          {/* ORDER WORKER */}
          {position === 'order_worker' &&
            visibleOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl border border-[#e6dfd2] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-sm text-[#1a1713]">{order.orderNumber}</span>
                    <span className="ml-2 px-2.5 py-0.5 rounded-full bg-[#dceceb] text-[#0b6658] font-bold uppercase">
                      {order.orderStatus}
                    </span>
                    <p className="text-[#3f3930] mt-1 font-medium">
                      {order.customerName} · {order.customerPhone}
                    </p>
                    <p className="text-[#6f675c]">
                      {order.deliveryAddress}, {order.area}, {order.city}
                      {order.deliverySlotLabel ? ` · ${order.deliverySlotLabel}` : ''}
                    </p>
                  </div>
                  <span className="font-semibold bg-[#f1ebe0] px-2.5 py-1 rounded-full uppercase">
                    {order.paymentMethod}
                  </span>
                </div>

                <div className="bg-[#faf7f1] rounded-xl p-3 space-y-1">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>{item.productNameSnapshot} ({item.variantTitleSnapshot})</span>
                      <span className="font-bold">× {item.quantity}</span>
                    </div>
                  ))}
                </div>

                {['new', 'confirmed'].includes(order.orderStatus) && (
                  <>
                    <input
                      value={internalNotes[order.id] || ''}
                      onChange={(e) => setInternalNotes({ ...internalNotes, [order.id]: e.target.value })}
                      placeholder="Internal note for picker..."
                      className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                    />

                    <div className="flex gap-2">
                      {order.orderStatus === 'new' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch(`/api/orders/${order.id}`, {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: 'transition_status',
                                status: 'confirmed',
                                note: 'Order details and payment confirmed.',
                                internalNote: internalNotes[order.id],
                              }),
                            });
                            if (res.ok) {
                              notify(`${order.orderNumber} confirmed.`);
                              void loadWorkerTasks();
                            }
                          }}
                          className="flex-1 bg-[#0b6658] text-white py-2.5 rounded-full font-bold"
                        >
                          Confirm Order
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/orders/${order.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'transition_status',
                              status: 'picking',
                              note: 'Handed off to Picker & Packer.',
                              internalNote: internalNotes[order.id],
                            }),
                          });
                          if (res.ok) {
                            notify(`${order.orderNumber} sent to picking.`);
                            void loadWorkerTasks();
                          }
                        }}
                        className="flex-1 bg-[#1a1713] text-white py-2.5 rounded-full font-bold"
                      >
                        Hand Off to Picking
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}

          {/* DELIVERY WORKER */}
          {position === 'delivery_worker' &&
            visibleOrders.map((order, idx) => (
              <div key={order.id} className="bg-white rounded-2xl border border-[#e6dfd2] p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-[#0b6658]">Stop #{idx + 1}</span>
                    <h3 className="font-bold text-sm text-[#1a1713]">{order.orderNumber} — {order.customerName}</h3>
                    <p className="text-[#3f3930]">{order.deliveryAddress}, {order.area}, {order.city}</p>
                    <p className="text-[#6f675c]">Phone: {order.customerPhone}</p>
                    {order.deliveryInstructions && (
                      <p className="text-[#8a5d1c] mt-0.5">Note: {order.deliveryInstructions}</p>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#f1ebe0] font-bold uppercase">{order.orderStatus}</span>
                </div>

                {order.codCollection && (
                  <div className="bg-[#f5e7cd] border border-[#e3cca3] rounded-xl p-3 space-y-2 text-[#5b4319]">
                    <p className="font-bold">
                      COD Expected: Rs. {order.codCollection.expectedAmount.toLocaleString()} · Handed Over: Rs. {order.codCollection.handedOverAmount.toLocaleString()}
                    </p>
                    {['packed', 'shipped'].includes(order.orderStatus) && (
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          placeholder="COD Collected"
                          value={codCollected[order.id] ?? String(order.codCollection.collectedAmount || '')}
                          onChange={(e) => setCodCollected({ ...codCollected, [order.id]: e.target.value })}
                          className="rounded-lg border border-[#e3cca3] bg-white px-2.5 py-1.5 text-[#1a1713]"
                        />
                        <input
                          type="number"
                          placeholder="Handed Over"
                          value={codHandedOver[order.id] ?? String(order.codCollection.handedOverAmount || '')}
                          onChange={(e) => setCodHandedOver({ ...codHandedOver, [order.id]: e.target.value })}
                          className="rounded-lg border border-[#e3cca3] bg-white px-2.5 py-1.5 text-[#1a1713]"
                        />
                      </div>
                    )}
                  </div>
                )}

                {['packed', 'shipped'].includes(order.orderStatus) && (
                  <>
                    <input
                      placeholder="Failed-delivery reason / follow-up note"
                      value={failedReason[order.id] || ''}
                      onChange={(e) => setFailedReason({ ...failedReason, [order.id]: e.target.value })}
                      className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                    />

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/orders/${order.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'delivery_update',
                              status: 'shipped',
                            }),
                          });
                          if (res.ok) {
                            notify(`${order.orderNumber} Out for Delivery.`);
                            void loadWorkerTasks();
                          }
                        }}
                        className="bg-[#1a1713] text-white py-2.5 rounded-full font-bold"
                      >
                        Out
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(`/api/orders/${order.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'delivery_update',
                              status: 'delivered',
                              collectedCod: codCollected[order.id] ? Number(codCollected[order.id]) : order.codCollection?.expectedAmount,
                              handedOverCod: codHandedOver[order.id] ? Number(codHandedOver[order.id]) : 0,
                            }),
                          });
                          if (res.ok) {
                            notify(`${order.orderNumber} Delivered!`);
                            void loadWorkerTasks();
                          }
                        }}
                        className="bg-[#0b6658] text-white py-2.5 rounded-full font-bold"
                      >
                        Delivered
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const reason = failedReason[order.id] || 'Customer unreachable';
                          const res = await fetch(`/api/orders/${order.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'delivery_update',
                              status: 'failed',
                              failedReason: reason,
                            }),
                          });
                          if (res.ok) {
                            notify(`${order.orderNumber} marked Delivery Failed.`);
                            void loadWorkerTasks();
                          }
                        }}
                        className="bg-[#9e473f] text-white py-2.5 rounded-full font-bold"
                      >
                        Failed
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}

          {/* SUPPORT WORKER */}
          {position === 'support_worker' && (
            <div className="space-y-4">
              {visibleTickets.map((tkt) => {
                const linkedOrder = tkt.orderNumber
                  ? referencedOrders.find(
                      (o) => o.orderNumber.toLowerCase() === tkt.orderNumber!.toLowerCase()
                    )
                  : undefined;

                return (
                  <div key={tkt.id} className="bg-white rounded-2xl border border-[#e6dfd2] p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-[#1a1713]">
                        {tkt.ticketNumber} {tkt.orderNumber ? `(${tkt.orderNumber})` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {tkt.escalatedToAdmin && (
                          <span className="px-2 py-0.5 rounded-full bg-[#f8e6e4] text-[#9e473f] font-bold">
                            ESCALATED
                          </span>
                        )}
                        <span className="uppercase font-bold text-[#0b6658]">{tkt.status}</span>
                      </div>
                    </div>
                    <p className="font-semibold text-[#1a1713]">{tkt.subject}</p>
                    <p className="text-[#3f3930]">{tkt.customerName} ({tkt.customerContact})</p>
                    <p className="text-[#6f675c]">{tkt.message}</p>

                    {linkedOrder && (
                      <div className="p-2.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2] text-[11px] flex justify-between">
                        <span>
                          Order {linkedOrder.orderNumber}: <strong className="uppercase">{linkedOrder.orderStatus}</strong>
                        </span>
                        <span>{linkedOrder.city} ({linkedOrder.area})</span>
                      </div>
                    )}

                    {Array.isArray(tkt.replies) && tkt.replies.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-[#dceceb]/40 border border-[#b8d8d6] space-y-1">
                        {tkt.replies.map((r) => (
                          <p key={r.id}>
                            <strong>{r.senderName}:</strong> {r.message}
                          </p>
                        ))}
                      </div>
                    )}

                    {tkt.status !== 'resolved' && (
                      <>
                        <div className="flex gap-2 pt-1">
                          <input
                            value={replyText[tkt.id] || ''}
                            onChange={(e) => setReplyText({ ...replyText, [tkt.id]: e.target.value })}
                            placeholder="Write reply to customer..."
                            className="flex-1 rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const msg = (replyText[tkt.id] || '').trim();
                              if (!msg) return;
                              const res = await fetch('/api/support', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  ticketId: tkt.id,
                                  status: 'in_progress',
                                  replyMessage: msg,
                                  sendCustomerUpdate: true,
                                }),
                              });
                              if (res.ok) {
                                setReplyText({ ...replyText, [tkt.id]: '' });
                                notify(`Reply sent for ${tkt.ticketNumber}.`);
                                void loadWorkerTasks();
                              }
                            }}
                            className="bg-[#1a1713] text-white px-3.5 py-2 rounded-xl font-bold inline-flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" /> Reply
                          </button>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch('/api/support', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  ticketId: tkt.id,
                                  escalateToAdmin: true,
                                  sendCustomerUpdate: true,
                                  customerUpdateText: `Your ticket ${tkt.ticketNumber} has been escalated to Admin for review.`,
                                }),
                              });
                              if (res.ok) {
                                notify(`Escalated ${tkt.ticketNumber} to Admin.`);
                                void loadWorkerTasks();
                              }
                            }}
                            className="flex-1 bg-[#f5e7cd] text-[#8a5d1c] border border-[#e3cca3] py-2 rounded-full font-bold inline-flex items-center justify-center gap-1"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            Escalate to Admin
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await fetch('/api/support', {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  ticketId: tkt.id,
                                  status: 'resolved',
                                }),
                              });
                              if (res.ok) {
                                notify(`Resolved ${tkt.ticketNumber}.`);
                                void loadWorkerTasks();
                              }
                            }}
                            className="flex-1 bg-[#0b6658] text-white py-2 rounded-full font-bold"
                          >
                            Mark Resolved
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {visibleTickets.length === 0 && (
                <div className="bg-white rounded-2xl border border-[#e6dfd2] p-8 text-center text-xs text-[#6f675c] flex flex-col items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-[#9a9080]" />
                  <span>No {taskView} support tickets assigned to {worker.fullName}.</span>
                </div>
              )}
            </div>
          )}

          {position !== 'support_worker' && visibleOrders.length === 0 && (
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-8 text-center text-xs text-[#6f675c] flex flex-col items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#9a9080]" />
              <span>No {taskView} tasks currently assigned to {worker.fullName}.</span>
            </div>
          )}
        </div>

        {/* Sticky Bottom Bar for Picker */}
        {position === 'picker_packer' && activePickOrder && ['confirmed', 'picking'].includes(activePickOrder.orderStatus) && (
          <div className="bg-white border-t border-[#e6dfd2] p-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                setShowNoteDrawer((prev) => ({
                  ...prev,
                  [activePickOrder.id]: !prev[activePickOrder.id],
                }))
              }
              className="border border-[#dfd5c3] bg-white hover:bg-[#faf7f1] text-[#1a1713] font-semibold py-3 rounded-full text-sm transition"
            >
              Add note
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await fetch(`/api/orders/${activePickOrder.id}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    action: 'pack_order',
                    parcelCount: Number(parcelCounts[activePickOrder.id] || 1),
                    specialHandlingNotes: handlingNotes[activePickOrder.id],
                  }),
                });
                if (res.ok) {
                  notify(`${activePickOrder.orderNumber} marked as packed.`);
                  void loadWorkerTasks();
                } else {
                  const j = await res.json().catch(() => ({}));
                  notify(j.error || 'Could not pack order.');
                }
              }}
              className="bg-[#1a1713] hover:bg-[#2d2821] text-white font-semibold py-3 rounded-full text-sm transition"
            >
              Mark as packed
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
