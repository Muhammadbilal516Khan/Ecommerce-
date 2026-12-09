'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Bell,
  ArrowLeft,
  AlertTriangle,
  ShieldAlert,
  LogOut,
  KeyRound,
  History,
  Pencil,
  Users,
  MessageSquare,
} from 'lucide-react';
import { useStore } from '@/components/StoreProvider';
import { AdminProductVariantModal } from '@/components/AdminProductVariantModal';
import {
  AuditLog,
  Category,
  Coupon,
  CustomerAccount,
  DeliveryZone,
  Department,
  InventoryAdjustment,
  NotificationLog,
  Order,
  OrderStatus,
  PasswordResetRequest,
  Product,
  ProductStatus,
  ReturnRequest,
  StaffAccount,
  StoreSettings,
  SupportTicket,
  UserRole,
} from '@/lib/types';

interface StaffWithMetrics extends StaffAccount {
  metrics?: {
    pendingTasks: number;
    completedTasks: number;
    totalAssigned: number;
  };
}

interface CustomerWithStats extends CustomerAccount {
  orderCount?: number;
  totalSpent?: number;
}

interface AdminOpsData {
  orders: Order[];
  products: Product[];
  departments: Department[];
  categories: Category[];
  deliveryZones: DeliveryZone[];
  coupons: Coupon[];
  staffAccounts: StaffWithMetrics[];
  customers: CustomerWithStats[];
  returnRequests: ReturnRequest[];
  supportTickets: SupportTicket[];
  notifications: NotificationLog[];
  auditLogs: AuditLog[];
  inventoryAdjustments: InventoryAdjustment[];
  passwordResetRequests: PasswordResetRequest[];
  settings: StoreSettings;
}

type AdminSection =
  | 'dashboard'
  | 'orders'
  | 'products'
  | 'inventory'
  | 'returns'
  | 'support'
  | 'customers'
  | 'staff'
  | 'delivery'
  | 'reports'
  | 'settings';

const NAV_ITEMS: { id: AdminSection; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'orders', label: 'Orders' },
  { id: 'products', label: 'Products & Categories' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'returns', label: 'Returns & Refunds' },
  { id: 'support', label: 'Support & Tickets' },
  { id: 'customers', label: 'Customers' },
  { id: 'staff', label: 'Workers & Roles' },
  { id: 'delivery', label: 'Delivery & Areas' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
];

function statusBadgeStyle(status: OrderStatus) {
  if (status === 'new') return 'bg-[#dceceb] text-[#0b6658]';
  if (status === 'confirmed' || status === 'packed') return 'bg-[#eadfcb] text-[#3f3930]';
  if (status === 'picking') return 'bg-[#f5e7cd] text-[#8a5d1c]';
  if (status === 'shipped' || status === 'delivered') return 'bg-[#dcf0dc] text-[#1f6b36]';
  return 'bg-[#f8e6e4] text-[#9e473f]';
}

export default function AdminPanelPage() {
  const router = useRouter();
  const { authUser, authLoading, logout } = useStore();

  const [data, setData] = useState<AdminOpsData | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);
  useEffect(() => {
    setNowMs(Date.now());
  }, []);
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [toast, setToast] = useState('');

  // Dashboard Filters
  const [reportStatusFilter, setReportStatusFilter] = useState('all');
  const [reportDeptFilter, setReportDeptFilter] = useState('all');

  // Order Filters & History Drawer
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [expandedOrderHistory, setExpandedOrderHistory] = useState<Record<string, boolean>>({});

  // New Product Form & Full Variant Manager Modal
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [variantModalOpen, setVariantModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [newProd, setNewProd] = useState({
    name: '',
    brand: '',
    departmentId: 'dept-grocery',
    categoryId: 'cat-pantry',
    basePrice: '',
    salePrice: '',
    initialStock: '20',
    variantTitle: 'Standard Pack',
    color: '',
    colorHex: '',
    imageUrl: '',
    unit: 'piece',
    batchNumber: '',
    expiryDate: '',
    description: '',
  });

  // Price editing state
  const [priceEdit, setPriceEdit] = useState<Record<string, { basePrice: string; salePrice: string }>>({});

  // New Department & Category Forms
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptType, setNewDeptType] = useState<'grocery' | 'standard' | 'special'>('standard');
  const [newCatName, setNewCatName] = useState('');
  const [newCatDeptId, setNewCatDeptId] = useState('dept-grocery');

  // New Coupon Form
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: '10',
    minOrderAmount: '1000',
    maxDiscount: '1000',
  });

  // Stock Adjustment
  const [adjDelta, setAdjDelta] = useState<Record<string, string>>({});
  const [adjReason, setAdjReason] = useState<Record<string, string>>({});

  // Staff Forms
  const [newStaff, setNewStaff] = useState({
    fullName: '',
    email: '',
    username: '',
    phone: '',
    role: 'picker_packer' as UserRole,
    password: '',
  });
  const [editingStaff, setEditingStaff] = useState<StaffWithMetrics | null>(null);
  const [resetTarget, setResetTarget] = useState<{
    type: 'staff' | 'customer';
    id: string;
    name: string;
  } | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');

  // Support reply
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});

  // New Zone Form
  const [newZone, setNewZone] = useState({
    city: 'Lahore',
    area: '',
    deliveryCharge: '150',
    freeDeliveryThreshold: '2500',
  });

  useEffect(() => {
    if (authLoading) return;
    if (!authUser) {
      router.replace('/login');
    } else if (authUser.mainRole === 'WORKER') {
      router.replace('/worker');
    } else if (authUser.mainRole === 'CUSTOMER') {
      router.replace('/account');
    }
  }, [authLoading, authUser, router]);

  const loadData = useCallback(async () => {
    if (!authUser || authUser.mainRole !== 'ADMIN') return;
    const res = await fetch('/api/admin/operations', { cache: 'no-store' });
    if (res.ok) {
      setData(await res.json());
    }
  }, [authUser]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const lowStockVariants = useMemo(() => {
    if (!data) return [];
    return data.products.flatMap((p) =>
      p.variants
        .filter((v) => v.status !== 'archived' && v.stockQty - v.reservedQty <= v.lowStockThreshold)
        .map((v) => ({ product: p, variant: v, available: v.stockQty - v.reservedQty }))
    );
  }, [data]);

  const expiringSoonVariants = useMemo(() => {
    if (!data) return [];
    const cutoff = nowMs + 7 * 24 * 60 * 60 * 1000;
    return data.products.flatMap((p) =>
      p.variants
        .filter((v) => v.expiryDate && new Date(v.expiryDate).getTime() <= cutoff)
        .map((v) => ({ product: p, variant: v }))
    );
  }, [data, nowMs]);

  const reportOrders = useMemo(() => {
    if (!data) return [];
    return data.orders.filter((o) => {
      if (reportStatusFilter !== 'all' && o.orderStatus !== reportStatusFilter) return false;
      if (reportDeptFilter !== 'all' && !o.items.some((i) => i.departmentId === reportDeptFilter)) return false;
      return true;
    });
  }, [data, reportStatusFilter, reportDeptFilter]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = orderSearch.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter) return false;
      if (deptFilter !== 'all' && !o.items.some((i) => i.departmentId === deptFilter)) return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.city} ${o.area}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, orderSearch, orderStatusFilter, deptFilter]);

  if (authLoading || !authUser || authUser.mainRole !== 'ADMIN' || !data) {
    return <div className="max-w-7xl mx-auto px-4 py-12 text-[#6f675c]">Loading Admin Panel...</div>;
  }

  const currency = data.settings.currency === 'PKR' ? 'Rs.' : data.settings.currency;
  const totalSales = reportOrders
    .filter((o) => o.orderStatus !== 'cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = reportOrders.filter((o) => !['delivered', 'cancelled', 'returned'].includes(o.orderStatus));
  const openReturnsCount = data.returnRequests.filter((r) => r.decision === 'pending').length;
  const codPending = reportOrders
    .filter((o) => o.codCollection)
    .reduce((sum, o) => sum + ((o.codCollection?.expectedAmount || 0) - (o.codCollection?.handedOverAmount || 0)), 0);

  const staffNameById = (id?: string) =>
    data.staffAccounts.find((s) => s.id === id)?.fullName || 'Unassigned';

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'product', ...newProd }),
    });
    const result = await res.json();
    if (res.ok) {
      setShowAddProduct(false);
      setNewProd({ ...newProd, name: '', brand: '', basePrice: '', salePrice: '', description: '', color: '', colorHex: '', imageUrl: '' });
      notify('Product added to catalog.');
      void loadData();
    } else {
      notify(result.error || 'Product could not be saved.');
    }
  };

  const handleUpdateProductPrice = async (prod: Product) => {
    const draft = priceEdit[prod.id];
    if (!draft) return;
    const basePrice = Number(draft.basePrice);
    const salePrice = draft.salePrice.trim() ? Number(draft.salePrice) : null;
    if (isNaN(basePrice) || basePrice < 0) {
      notify('Enter a valid base price.');
      return;
    }
    const res = await fetch('/api/admin/catalog', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_product_price',
        productId: prod.id,
        basePrice,
        salePrice,
      }),
    });
    if (res.ok) {
      notify(`Updated pricing for ${prod.name}.`);
      setPriceEdit((prev) => {
        const next = { ...prev };
        delete next[prod.id];
        return next;
      });
      void loadData();
    }
  };

  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    const res = await fetch('/api/admin/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'department', name: newDeptName, deliveryType: newDeptType }),
    });
    if (res.ok) {
      setNewDeptName('');
      notify('New department added.');
      void loadData();
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch('/api/admin/catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'category', name: newCatName, departmentId: newCatDeptId }),
    });
    if (res.ok) {
      setNewCatName('');
      notify('New category added.');
      void loadData();
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Confirm action on "${product.name}"? Products linked to past orders will be safely archived.`)) {
      return;
    }
    const res = await fetch(`/api/admin/catalog?productId=${encodeURIComponent(product.id)}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    notify(json.message || 'Product removed.');
    void loadData();
  };

  const handleAdjustStock = async (productId: string, variantId: string) => {
    const delta = Number(adjDelta[variantId] || 0);
    const reason = (adjReason[variantId] || '').trim();
    if (!delta || !reason) {
      notify('Enter both stock delta (+/-) and a mandatory reason.');
      return;
    }
    const res = await fetch('/api/admin/catalog', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'adjust_stock',
        productId,
        variantId,
        deltaQty: delta,
        reason,
      }),
    });
    if (res.ok) {
      setAdjDelta({ ...adjDelta, [variantId]: '' });
      setAdjReason({ ...adjReason, [variantId]: '' });
      notify('Stock adjusted and audit record created.');
      void loadData();
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'transition_status',
        status,
        note: `Admin updated order to ${status}`,
      }),
    });
    if (res.ok) {
      notify(`Order moved to ${status.toUpperCase()}.`);
      void loadData();
    }
  };

  const handleAssignWorker = async (
    orderId: string,
    field: 'assignedOrderWorkerId' | 'assignedPickerId' | 'assignedDeliveryWorkerId',
    staffId: string
  ) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'assign_workers',
        [field]: staffId || null,
      }),
    });
    if (res.ok) {
      notify('Worker assignment updated.');
      void loadData();
    }
  };

  const handleReconcileCod = async (order: Order) => {
    const res = await fetch(`/api/orders/${order.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reconcile_cod',
        handedOverAmount: order.codCollection?.expectedAmount,
      }),
    });
    if (res.ok) {
      notify(`COD reconciled for ${order.orderNumber}.`);
      void loadData();
    }
  };

  const handleReturnDecision = async (ret: ReturnRequest, decision: 'approved' | 'rejected') => {
    const refundAmount = decision === 'approved' ? Number(prompt('Enter refund amount (0 if exchange only):', '0') || 0) : 0;
    const returnToSellableInventory =
      decision === 'approved' ? confirm('Return item back to sellable inventory?') : false;
    const res = await fetch('/api/admin/operations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'review_return',
        returnId: ret.id,
        decision,
        decisionReason: decision === 'approved' ? 'Verified under department policy' : 'Does not meet policy criteria',
        returnToSellableInventory,
        refundAmount,
      }),
    });
    if (res.ok) {
      notify(`Return request ${decision}.`);
      void loadData();
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/operations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_staff', ...newStaff }),
    });
    const json = await res.json();
    if (res.ok) {
      setNewStaff({ fullName: '', email: '', username: '', phone: '', role: 'picker_packer', password: '' });
      notify('Staff account created with hashed password.');
      void loadData();
    } else {
      notify(json.error || 'Could not create staff account.');
    }
  };

  const handleSaveStaffEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    const res = await fetch('/api/admin/operations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_staff',
        staffId: editingStaff.id,
        fullName: editingStaff.fullName,
        email: editingStaff.email,
        username: editingStaff.username,
        phone: editingStaff.phone,
        role: editingStaff.role,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setEditingStaff(null);
      notify('Worker details updated.');
      void loadData();
    } else {
      notify(json.error || 'Could not update worker.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetNewPassword.length < 8) {
      notify('New password must be at least 8 characters.');
      return;
    }
    const res = await fetch('/api/admin/operations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'reset_user_password',
        targetType: resetTarget.type,
        userId: resetTarget.id,
        newPassword: resetNewPassword,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      notify(`Password securely reset for ${resetTarget.name}.`);
      setResetTarget(null);
      setResetNewPassword('');
      void loadData();
    } else {
      notify(json.error || 'Could not reset password.');
    }
  };

  const orderWorkers = data.staffAccounts.filter((s) => s.isActive && s.role === 'order_worker');
  const pickers = data.staffAccounts.filter((s) => s.isActive && s.role === 'picker_packer');
  const drivers = data.staffAccounts.filter((s) => s.isActive && s.role === 'delivery_worker');
  const supportWorkers = data.staffAccounts.filter((s) => s.isActive && s.role === 'support_worker');

  const flowStages: { status: OrderStatus; label: string }[] = [
    { status: 'new', label: 'New' },
    { status: 'confirmed', label: 'Confirmed' },
    { status: 'picking', label: 'Picking' },
    { status: 'packed', label: 'Packed' },
    { status: 'shipped', label: 'Out for delivery' },
    { status: 'delivered', label: 'Delivered' },
  ];

  return (
    <div suppressHydrationWarning className="min-h-screen flex flex-col lg:flex-row bg-[#f7f3eb]">
      {/* Left Dark Espresso Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-[#1a1713] text-[#d5cbb9] flex flex-col justify-between p-4 lg:p-5">
        <div className="space-y-5">
          <div className="flex items-center justify-between lg:block">
            <div>
              <h1 className="text-white font-bold text-base tracking-tight">
                {data.settings.storeName} Admin
              </h1>
              <p className="text-[11px] text-[#9ad9ce] mt-0.5">
                {authUser.fullName} ({authUser.workerCode || 'ADMIN'})
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await logout();
                router.push('/login');
              }}
              className="lg:hidden inline-flex items-center gap-1 text-xs text-amber-300 font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 text-xs">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`text-left px-3.5 py-2.5 rounded-xl whitespace-nowrap transition font-medium ${
                    active ? 'bg-[#0b6658] text-white font-semibold' : 'text-[#d5cbb9] hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2.5 pt-6 border-t border-white/10 text-xs">
          <Link href="/shop" className="inline-flex items-center gap-1.5 text-[#d5cbb9] hover:text-white">
            <ArrowLeft className="w-3.5 h-3.5" /> Browse Catalog
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push('/login');
            }}
            className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-semibold text-left"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign out securely
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 p-5 sm:p-8 space-y-6 max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold text-[#1a1713]">
            {NAV_ITEMS.find((n) => n.id === section)?.label}
          </h2>

          {section === 'dashboard' && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6f675c]">
              <span>Filter:</span>
              <select
                value={reportDeptFilter}
                onChange={(e) => setReportDeptFilter(e.target.value)}
                className="rounded-full border border-[#dfd5c3] bg-white px-3 py-1.5 text-[#1a1713] font-medium"
              >
                <option value="all">All departments</option>
                {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select
                value={reportStatusFilter}
                onChange={(e) => setReportStatusFilter(e.target.value)}
                className="rounded-full border border-[#dfd5c3] bg-white px-3 py-1.5 text-[#1a1713] font-medium"
              >
                <option value="all">All statuses</option>
                {['new', 'confirmed', 'picking', 'packed', 'shipped', 'delivered', 'cancelled'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {toast && (
          <div className="bg-[#0b6658] text-white px-4 py-3 rounded-2xl text-sm font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* DASHBOARD SECTION */}
        {section === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5">
                <p className="text-xs text-[#6f675c]">Today&apos;s orders</p>
                <p className="text-3xl font-extrabold text-[#1a1713] mt-1">{reportOrders.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5">
                <p className="text-xs text-[#6f675c]">Today&apos;s sales</p>
                <p className="text-3xl font-extrabold text-[#1a1713] mt-1">
                  {currency} {totalSales.toLocaleString()}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5">
                <p className="text-xs text-[#6f675c]">Pending work</p>
                <p className="text-3xl font-extrabold text-[#1a1713] mt-1">{pendingOrders.length}</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5">
                <p className="text-xs text-[#6f675c]">Returns / refunds</p>
                <p className="text-3xl font-extrabold text-[#1a1713] mt-1">{openReturnsCount}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <button
                type="button"
                onClick={() => setSection('customers')}
                className="bg-white rounded-2xl border border-[#e6dfd2] p-4 text-left hover:border-[#0b6658] transition"
              >
                <p className="text-[#6f675c] flex items-center gap-1.5 font-semibold">
                  <Users className="w-4 h-4 text-[#0b6658]" /> Registered Customers
                </p>
                <p className="text-2xl font-extrabold text-[#1a1713] mt-1">{data.customers.length}</p>
              </button>
              <button
                type="button"
                onClick={() => setSection('staff')}
                className="bg-white rounded-2xl border border-[#e6dfd2] p-4 text-left hover:border-[#0b6658] transition"
              >
                <p className="text-[#6f675c] font-semibold">Active Workers</p>
                <p className="text-2xl font-extrabold text-[#1a1713] mt-1">
                  {data.staffAccounts.filter((s) => s.role !== 'admin' && s.isActive).length}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setSection('support')}
                className="bg-white rounded-2xl border border-[#e6dfd2] p-4 text-left hover:border-[#0b6658] transition"
              >
                <p className="text-[#6f675c] flex items-center gap-1.5 font-semibold">
                  <MessageSquare className="w-4 h-4 text-[#b88644]" /> Open / Escalated Tickets
                </p>
                <p className="text-2xl font-extrabold text-[#1a1713] mt-1">
                  {data.supportTickets.filter((t) => t.status !== 'resolved').length}
                </p>
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[#1a1713] text-sm">Recent orders</h3>
                <button
                  type="button"
                  onClick={() => setSection('orders')}
                  className="text-xs font-semibold text-[#0b6658] hover:underline"
                >
                  Manage all →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#e6dfd2] text-[#6f675c]">
                    <tr>
                      <th className="py-2.5 pr-4 font-medium">Order</th>
                      <th className="py-2.5 pr-4 font-medium">Customer</th>
                      <th className="py-2.5 pr-4 font-medium">Payment</th>
                      <th className="py-2.5 pr-4 font-medium">Status</th>
                      <th className="py-2.5 font-medium">Assigned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0eae0]">
                    {reportOrders.slice(0, 6).map((order) => (
                      <tr key={order.id}>
                        <td className="py-3 pr-4 font-semibold text-[#1a1713]">{order.orderNumber}</td>
                        <td className="py-3 pr-4 text-[#3f3930]">{order.customerName}</td>
                        <td className="py-3 pr-4 text-[#6f675c] uppercase">
                          {order.paymentMethod} · {order.paymentStatus}
                        </td>
                        <td className="py-3 pr-4">
                          <span className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize ${statusBadgeStyle(order.orderStatus)}`}>
                            {order.orderStatus === 'shipped' ? 'Out for delivery' : order.orderStatus}
                          </span>
                        </td>
                        <td className="py-3 text-[#3f3930]">
                          {order.orderStatus === 'shipped' || order.orderStatus === 'delivered'
                            ? staffNameById(order.assignedDeliveryWorkerId)
                            : order.orderStatus === 'picking' || order.orderStatus === 'packed'
                            ? staffNameById(order.assignedPickerId)
                            : staffNameById(order.assignedOrderWorkerId)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
                <h3 className="font-bold text-[#1a1713] text-sm">Low stock</h3>
                <div className="space-y-2 text-xs">
                  {lowStockVariants.slice(0, 5).map(({ product, variant, available }) => (
                    <p key={variant.id} className="text-[#3f3930]">
                      {product.name} · {variant.title} —{' '}
                      <strong className={available <= 0 ? 'text-[#9e473f]' : 'text-[#1a1713]'}>
                        {available <= 0 ? 'out of stock' : `${available} left`}
                      </strong>
                    </p>
                  ))}
                  {lowStockVariants.length === 0 && <p className="text-[#6f675c]">All variants stocked above threshold.</p>}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
                <h3 className="font-bold text-[#1a1713] text-sm">Fulfilment flow</h3>
                <div className="flex flex-wrap gap-2 text-xs">
                  {flowStages.map((st) => {
                    const count = data.orders.filter((o) => o.orderStatus === st.status).length;
                    return (
                      <span
                        key={st.status}
                        className={`px-3.5 py-1.5 rounded-full font-semibold ${statusBadgeStyle(st.status)}`}
                      >
                        {st.label} ({count})
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ORDERS SECTION */}
        {section === 'orders' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-4 flex flex-wrap gap-3 text-xs">
              <input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search order #, customer, phone, area..."
                className="flex-1 min-w-[200px] rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-4 py-2"
              />
              <select value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2">
                <option value="all">All Statuses</option>
                {['new', 'confirmed', 'picking', 'packed', 'shipped', 'delivered', 'cancelled', 'failed', 'returned'].map((st) => (
                  <option key={st} value={st}>{st.toUpperCase()}</option>
                ))}
              </select>
              <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2">
                <option value="all">All Departments</option>
                {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>

            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div key={order.id} className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-base text-[#1a1713]">{order.orderNumber}</span>
                      <span className="ml-2 font-semibold text-[#3f3930]">{order.customerName} ({order.customerPhone})</span>
                      <p className="text-[#6f675c]">{order.deliveryAddress}, {order.area}, {order.city}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#1a1713]">{currency} {order.totalAmount.toLocaleString()}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#f1ebe0] font-semibold uppercase">
                        {order.paymentMethod} • {order.paymentStatus}
                      </span>
                      <select
                        value={order.orderStatus}
                        onChange={(e) => handleOrderStatusChange(order.id, e.target.value as OrderStatus)}
                        className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3 py-1 font-bold"
                      >
                        {['new', 'confirmed', 'picking', 'packed', 'shipped', 'delivered', 'cancelled', 'failed', 'returned'].map((st) => (
                          <option key={st} value={st}>{st.toUpperCase()}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <div>
                      <label className="text-[11px] text-[#6f675c] block mb-0.5">Order Worker</label>
                      <select
                        value={order.assignedOrderWorkerId || ''}
                        onChange={(e) => handleAssignWorker(order.id, 'assignedOrderWorkerId', e.target.value)}
                        className="w-full rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2.5 py-1.5"
                      >
                        <option value="">Unassigned</option>
                        {orderWorkers.map((w) => <option key={w.id} value={w.id}>{w.fullName} ({w.workerCode})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-[#6f675c] block mb-0.5">Picker / Packer</label>
                      <select
                        value={order.assignedPickerId || ''}
                        onChange={(e) => handleAssignWorker(order.id, 'assignedPickerId', e.target.value)}
                        className="w-full rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2.5 py-1.5"
                      >
                        <option value="">Unassigned</option>
                        {pickers.map((w) => <option key={w.id} value={w.id}>{w.fullName} ({w.workerCode})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-[#6f675c] block mb-0.5">Delivery Worker</label>
                      <select
                        value={order.assignedDeliveryWorkerId || ''}
                        onChange={(e) => handleAssignWorker(order.id, 'assignedDeliveryWorkerId', e.target.value)}
                        className="w-full rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2.5 py-1.5"
                      >
                        <option value="">Unassigned</option>
                        {drivers.map((w) => <option key={w.id} value={w.id}>{w.fullName} ({w.workerCode})</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="bg-[#faf7f1] rounded-xl p-3 space-y-1">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between">
                        <span>{item.productNameSnapshot} ({item.variantTitleSnapshot}) × {item.quantity} — <strong className="uppercase text-[#0b6658]">{item.pickingStatus}</strong></span>
                        <span>{currency} {item.lineTotal.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>

                  {order.codCollection && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#f5e7cd] border border-[#e3cca3] rounded-xl p-3 text-[#5b4319]">
                      <span>
                        COD: Expected <strong>{currency} {order.codCollection.expectedAmount}</strong> • Collected <strong>{order.codCollection.collectedAmount}</strong> • Handed Over <strong>{order.codCollection.handedOverAmount}</strong>
                      </span>
                      {order.codCollection.handedOverAmount < order.codCollection.expectedAmount && (
                        <button
                          type="button"
                          onClick={() => handleReconcileCod(order)}
                          className="bg-[#1a1713] text-white px-3.5 py-1 rounded-full font-bold"
                        >
                          Mark COD Reconciled
                        </button>
                      )}
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedOrderHistory((prev) => ({ ...prev, [order.id]: !prev[order.id] }))
                      }
                      className="inline-flex items-center gap-1 text-[#0b6658] font-semibold hover:underline"
                    >
                      <History className="w-3.5 h-3.5" />
                      {expandedOrderHistory[order.id] ? 'Hide Activity History' : `View Activity History (${order.statusHistory.length})`}
                    </button>
                    {expandedOrderHistory[order.id] && (
                      <div className="mt-2 bg-[#faf7f1] border border-[#e6dfd2] rounded-xl p-3 space-y-1.5">
                        {order.statusHistory.map((h) => (
                          <div key={h.id} className="flex flex-wrap justify-between gap-2 text-[11px]">
                            <span>
                              <strong className="uppercase text-[#1a1713]">{h.toStatus}</strong> by{' '}
                              <strong>{h.changedBy}</strong> ({h.changedByRole}) — {h.note}
                              {h.internalNote ? ` [Internal: ${h.internalNote}]` : ''}
                            </span>
                            <span className="text-[#9a9080]">{new Date(h.createdAt).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRODUCTS & CATEGORIES SECTION */}
        {section === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products by name, brand, or SKU..."
                className="w-full sm:w-80 rounded-full border border-[#dfd5c3] bg-white px-4 py-2 text-xs text-[#1a1713] focus:border-[#0b6658] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setVariantModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 bg-[#0b6658] hover:bg-[#085247] text-white text-xs font-bold px-5 py-2.5 rounded-full"
                >
                  <Plus className="w-4 h-4" />
                  Add Product with Variants
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddProduct((v) => !v)}
                  className="inline-flex items-center gap-1.5 border border-[#dfd5c3] bg-white hover:bg-[#f1ebe0] text-[#1a1713] text-xs font-semibold px-4 py-2.5 rounded-full"
                >
                  Quick Add
                </button>
              </div>
            </div>

            {showAddProduct && (
              <form onSubmit={handleCreateProduct} className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
                <h3 className="font-bold text-[#1a1713] text-sm">Create Product &amp; Initial Variant</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <input required placeholder="Product Name *" value={newProd.name} onChange={(e) => setNewProd({ ...newProd, name: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input required placeholder="Brand *" value={newProd.brand} onChange={(e) => setNewProd({ ...newProd, brand: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <select value={newProd.departmentId} onChange={(e) => setNewProd({ ...newProd, departmentId: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2">
                    {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <input required type="number" placeholder="Base Price *" value={newProd.basePrice} onChange={(e) => setNewProd({ ...newProd, basePrice: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input type="number" placeholder="Sale Price (Optional)" value={newProd.salePrice} onChange={(e) => setNewProd({ ...newProd, salePrice: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input required type="number" placeholder="Initial Stock *" value={newProd.initialStock} onChange={(e) => setNewProd({ ...newProd, initialStock: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input placeholder="Variant Title (e.g. 1 kg / M White)" value={newProd.variantTitle} onChange={(e) => setNewProd({ ...newProd, variantTitle: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input placeholder="Variant color (optional)" value={newProd.color} onChange={(e) => setNewProd({ ...newProd, color: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input placeholder="Color hex (required with image)" value={newProd.colorHex} onChange={(e) => setNewProd({ ...newProd, colorHex: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input type="url" placeholder="Variant image URL (optional)" value={newProd.imageUrl} onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input placeholder="Batch Number (Grocery)" value={newProd.batchNumber} onChange={(e) => setNewProd({ ...newProd, batchNumber: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                  <input type="date" placeholder="Expiry Date" value={newProd.expiryDate} onChange={(e) => setNewProd({ ...newProd, expiryDate: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                </div>
                <textarea placeholder="Description" value={newProd.description} onChange={(e) => setNewProd({ ...newProd, description: e.target.value })} className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2 text-xs" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddProduct(false)} className="px-4 py-2 rounded-full border border-[#dfd5c3] text-xs font-semibold">Cancel</button>
                  <button type="submit" className="px-5 py-2 rounded-full bg-[#0b6658] text-white text-xs font-bold">Save Product</button>
                </div>
              </form>
            )}

            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
              <h3 className="font-bold text-[#1a1713] text-sm">Discounts &amp; Coupons</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch('/api/admin/operations', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'manage_coupon', ...newCoupon }),
                  });
                  const json = await res.json();
                  if (res.ok) {
                    setNewCoupon({ code: '', discountType: 'percent', discountValue: '10', minOrderAmount: '1000', maxDiscount: '1000' });
                    notify('Coupon created.');
                    void loadData();
                  } else {
                    notify(json.error || 'Could not create coupon.');
                  }
                }}
                className="flex flex-wrap gap-2 text-xs"
              >
                <input required placeholder="Code (SAVE15)" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2 uppercase" />
                <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value as 'percent' | 'fixed' })} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2">
                  <option value="percent">Percent (%)</option>
                  <option value="fixed">Fixed ({currency})</option>
                </select>
                <input required type="number" placeholder="Value" value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })} className="w-24 rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                <input type="number" placeholder="Min order" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: e.target.value })} className="w-28 rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
                <button type="submit" className="bg-[#1a1713] text-white font-bold px-4 py-2 rounded-full">Add Coupon</button>
              </form>
              <div className="flex flex-wrap gap-2 text-xs">
                {data.coupons.map((cpn) => (
                  <div key={cpn.id} className="px-3.5 py-2 rounded-xl border border-[#e6dfd2] bg-[#faf7f1] flex items-center gap-3">
                    <div>
                      <span className="font-bold text-[#1a1713]">{cpn.code}</span>
                      <span className="text-[#6f675c] ml-2">
                        {cpn.discountType === 'percent' ? `${cpn.discountValue}%` : `${currency} ${cpn.discountValue}`} (Min {cpn.minOrderAmount})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/operations', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'manage_coupon', couponId: cpn.id, isActive: !cpn.isActive }),
                        });
                        void loadData();
                      }}
                      className={`px-2.5 py-0.5 rounded-full font-bold ${cpn.isActive ? 'bg-[#dceceb] text-[#0b6658]' : 'bg-[#f8e6e4] text-[#9e473f]'}`}
                    >
                      {cpn.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#e6dfd2] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#faf7f1] border-b border-[#e6dfd2] text-[#6f675c]">
                    <tr>
                      <th className="p-3.5">Product</th>
                      <th className="p-3.5">Department</th>
                      <th className="p-3.5">Variants &amp; Stock</th>
                      <th className="p-3.5">Price &amp; Discount ({currency})</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0eae0]">
                    {data.products
                      .filter((p) => {
                        const q = productSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          p.name.toLowerCase().includes(q) ||
                          p.brand.toLowerCase().includes(q) ||
                          p.skuCode.toLowerCase().includes(q)
                        );
                      })
                      .slice(0, 100)
                      .map((prod) => {
                      const dept = data.departments.find((d) => d.id === prod.departmentId);
                      const editing = priceEdit[prod.id];
                      return (
                        <tr key={prod.id}>
                          <td className="p-3.5">
                            <p className="font-bold text-[#1a1713]">{prod.name}</p>
                            <p className="text-[#6f675c]">{prod.brand} • {prod.skuCode}</p>
                          </td>
                          <td className="p-3.5">{dept?.name}</td>
                          <td className="p-3.5">
                            {prod.variants.map((v) => (
                              <div key={v.id} className="flex items-center justify-between gap-2 text-[11px]">
                                <span>{v.title}: <strong>{v.stockQty - v.reservedQty}</strong> avail ({v.reservedQty} res)</span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const imageUrl = window.prompt(`Image URL for ${prod.name} / ${v.title}`);
                                    if (!imageUrl?.trim()) return;
                                    const colorHex = v.colorHex || window.prompt(`Dominant color hex for ${v.color || v.title} (example: #ffffff)`) || undefined;
                                    const response = await fetch('/api/admin/catalog', {
                                      method: 'PATCH',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ action: 'set_variant_image', productId: prod.id, variantId: v.id, imageUrl, colorHex }),
                                    });
                                    const result = await response.json();
                                    notify(response.ok ? 'Image validated and saved.' : result.error || 'Image could not be saved.');
                                    if (response.ok) void loadData();
                                  }}
                                  className="text-[#0b6658] font-semibold hover:underline whitespace-nowrap"
                                >
                                  Set image
                                </button>
                              </div>
                            ))}
                          </td>
                          <td className="p-3.5">
                            {editing ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  value={editing.basePrice}
                                  onChange={(e) => setPriceEdit({ ...priceEdit, [prod.id]: { ...editing, basePrice: e.target.value } })}
                                  className="w-16 rounded border border-[#dfd5c3] px-1.5 py-1"
                                  placeholder="Base"
                                />
                                <input
                                  type="number"
                                  value={editing.salePrice}
                                  onChange={(e) => setPriceEdit({ ...priceEdit, [prod.id]: { ...editing, salePrice: e.target.value } })}
                                  className="w-16 rounded border border-[#dfd5c3] px-1.5 py-1"
                                  placeholder="Sale"
                                />
                                <button type="button" onClick={() => handleUpdateProductPrice(prod)} className="bg-[#0b6658] text-white px-2 py-1 rounded font-bold">
                                  Save
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span>
                                  <span className="font-bold">{(prod.salePrice ?? prod.basePrice).toLocaleString()}</span>
                                  {prod.salePrice && <span className="text-[#9b9080] line-through ml-1">{prod.basePrice}</span>}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPriceEdit({
                                      ...priceEdit,
                                      [prod.id]: {
                                        basePrice: String(prod.basePrice),
                                        salePrice: prod.salePrice ? String(prod.salePrice) : '',
                                      },
                                    })
                                  }
                                  className="text-[#0b6658] hover:underline"
                                  title="Edit price"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="p-3.5">
                            <select
                              value={prod.status}
                              onChange={async (e) => {
                                await fetch('/api/admin/catalog', {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({
                                    action: 'update_product_status',
                                    productId: prod.id,
                                    status: e.target.value as ProductStatus,
                                  }),
                                });
                                notify('Product status updated.');
                                void loadData();
                              }}
                              className="rounded-lg border border-[#dfd5c3] bg-[#faf7f1] px-2 py-1 text-xs"
                            >
                              <option value="active">Active</option>
                              <option value="hidden">Hidden</option>
                              <option value="unavailable">Unavailable</option>
                              <option value="archived">Archived</option>
                            </select>
                          </td>
                          <td className="p-3.5 text-right space-x-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(prod);
                                setVariantModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 text-[#0b6658] hover:underline font-semibold"
                            >
                              <Pencil className="w-3.5 h-3.5" /> Edit Variants
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod)}
                              className="inline-flex items-center gap-1 text-[#9e473f] hover:underline font-semibold"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete/Archive
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {data.products.length > 100 && (
                <p className="p-3 text-xs text-[#6f675c] bg-[#faf7f1] border-t border-[#e6dfd2]">
                  Showing first 100 matching products out of {data.products.length} total. Use the search bar above to find any product.
                </p>
              )}
            </div>

            {variantModalOpen && (
              <AdminProductVariantModal
                product={editingProduct}
                departments={data.departments}
                categories={data.categories}
                currency={currency}
                onClose={() => {
                  setVariantModalOpen(false);
                  setEditingProduct(null);
                }}
                onSaved={(msg) => {
                  setVariantModalOpen(false);
                  setEditingProduct(null);
                  notify(msg);
                  void loadData();
                }}
              />
            )}

            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
              <h3 className="font-bold text-[#1a1713] text-sm">Departments &amp; Categories</h3>
              <form onSubmit={handleCreateDepartment} className="flex flex-wrap gap-2 text-xs">
                <input
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="New Department Name"
                  className="flex-1 min-w-[200px] rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-4 py-2"
                />
                <select value={newDeptType} onChange={(e) => setNewDeptType(e.target.value as 'grocery' | 'standard' | 'special')} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2">
                  <option value="standard">Standard Parcel</option>
                  <option value="grocery">Express Grocery</option>
                  <option value="special">Special Handling</option>
                </select>
                <button type="submit" className="bg-[#1a1713] text-white font-bold px-5 py-2 rounded-full">
                  Add Department
                </button>
              </form>

              <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-2 text-xs">
                <input
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New Category Name"
                  className="flex-1 min-w-[200px] rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-4 py-2"
                />
                <select value={newCatDeptId} onChange={(e) => setNewCatDeptId(e.target.value)} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2">
                  {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <button type="submit" className="bg-[#0b6658] text-white font-bold px-5 py-2 rounded-full">
                  Add Category
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {data.departments.map((d) => (
                  <div key={d.id} className="p-3.5 rounded-xl border border-[#e6dfd2] bg-[#faf7f1] flex items-center justify-between">
                    <div>
                      <p className="font-bold text-[#1a1713]">{d.name}</p>
                      <p className="text-[#6f675c] capitalize">{d.deliveryType} delivery</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/catalog', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ action: 'toggle_department', departmentId: d.id, isActive: !d.isActive }),
                        });
                        void loadData();
                      }}
                      className={`px-3 py-1 rounded-full font-semibold ${d.isActive ? 'bg-[#dceceb] text-[#0b6658]' : 'bg-[#eadfcb] text-[#6f675c]'}`}
                    >
                      {d.isActive ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* INVENTORY SECTION */}
        {section === 'inventory' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
              <h3 className="font-bold text-[#1a1713] text-base">Manual Stock Adjustments (Reason Required)</h3>
              <div className="space-y-2 text-xs max-h-[540px] overflow-y-auto">
                {data.products.slice(0, 80).flatMap((p) =>
                  p.variants.map((v) => (
                    <div key={v.id} className="p-3.5 rounded-xl border border-[#e6dfd2] bg-[#faf7f1]/60 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-[200px]">
                        <p className="font-bold text-[#1a1713]">{p.name} — {v.title}</p>
                        <p className="text-[#6f675c]">
                          On Hand: <strong>{v.stockQty}</strong> • Reserved: <strong>{v.reservedQty}</strong> • Available: <strong>{v.stockQty - v.reservedQty}</strong>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          placeholder="+/- Qty"
                          value={adjDelta[v.id] || ''}
                          onChange={(e) => setAdjDelta({ ...adjDelta, [v.id]: e.target.value })}
                          className="w-24 rounded-full border border-[#dfd5c3] bg-white px-3 py-1.5"
                        />
                        <input
                          placeholder="Reason (e.g. Restock, Damaged)"
                          value={adjReason[v.id] || ''}
                          onChange={(e) => setAdjReason({ ...adjReason, [v.id]: e.target.value })}
                          className="w-56 rounded-full border border-[#dfd5c3] bg-white px-3.5 py-1.5"
                        />
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(p.id, v.id)}
                          className="bg-[#1a1713] text-white px-4 py-1.5 rounded-full font-bold"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-2">
              <h3 className="font-bold text-[#1a1713] text-sm">Adjustment History</h3>
              <div className="divide-y divide-[#f0eae0] text-xs">
                {data.inventoryAdjustments.map((adj) => (
                  <div key={adj.id} className="py-2 flex justify-between gap-2">
                    <span>
                      <strong>{adj.productName}</strong> ({adj.variantTitle}): {adj.previousQty} → {adj.newQty} ({adj.deltaQty > 0 ? `+${adj.deltaQty}` : adj.deltaQty}) — <em>{adj.reason}</em>
                    </span>
                    <span className="text-[#6f675c]">{adj.adjustedBy}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* RETURNS & REFUNDS SECTION */}
        {section === 'returns' && (
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
            <h3 className="font-bold text-[#1a1713] text-base">Return, Exchange &amp; Refund Requests ({data.returnRequests.length})</h3>
            <div className="space-y-2.5 text-xs">
              {data.returnRequests.map((ret) => (
                <div key={ret.id} className="p-4 rounded-xl bg-[#faf7f1] border border-[#e6dfd2] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#1a1713]">{ret.orderNumber} — {ret.requestType.toUpperCase()} ({ret.itemName})</p>
                    <p className="text-[#3f3930] mt-0.5">Customer: {ret.customerName} • Reason: {ret.reason}</p>
                    <p className="text-[#6f675c] mt-0.5">Decision: <strong className="uppercase">{ret.decision}</strong> {ret.refundAmount > 0 ? `• Refund: ${currency} ${ret.refundAmount}` : ''}</p>
                  </div>
                  {ret.decision === 'pending' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleReturnDecision(ret, 'approved')} className="bg-[#0b6658] text-white px-4 py-1.5 rounded-full font-bold">
                        Approve
                      </button>
                      <button type="button" onClick={() => handleReturnDecision(ret, 'rejected')} className="bg-[#9e473f] text-white px-4 py-1.5 rounded-full font-bold">
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUPPORT & TICKETS SECTION */}
        {section === 'support' && (
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
            <h3 className="font-bold text-[#1a1713] text-base">Customer Support Tickets &amp; Escalations ({data.supportTickets.length})</h3>
            <div className="space-y-3 text-xs">
              {data.supportTickets.map((tkt) => (
                <div key={tkt.id} className="p-4 rounded-xl bg-[#faf7f1] border border-[#e6dfd2] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-[#1a1713]">
                        {tkt.ticketNumber} {tkt.orderNumber ? `(${tkt.orderNumber})` : ''}
                      </span>
                      <span className="ml-2 text-[#6f675c]">
                        {tkt.customerName} ({tkt.customerContact})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {tkt.escalatedToAdmin && (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#f8e6e4] text-[#9e473f] font-bold">
                          ESCALATED TO ADMIN
                        </span>
                      )}
                      <select
                        value={tkt.assignedSupportWorkerId || ''}
                        onChange={async (e) => {
                          await fetch('/api/admin/operations', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'assign_ticket',
                              ticketId: tkt.id,
                              assignedSupportWorkerId: e.target.value || null,
                            }),
                          });
                          notify(`Assigned ${tkt.ticketNumber}.`);
                          void loadData();
                        }}
                        className="rounded-full border border-[#dfd5c3] bg-white px-3 py-1"
                      >
                        <option value="">Unassigned Support Worker</option>
                        {supportWorkers.map((w) => (
                          <option key={w.id} value={w.id}>{w.fullName} ({w.workerCode})</option>
                        ))}
                      </select>
                      <select
                        value={tkt.status}
                        onChange={async (e) => {
                          await fetch('/api/admin/operations', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: 'assign_ticket',
                              ticketId: tkt.id,
                              status: e.target.value,
                            }),
                          });
                          void loadData();
                        }}
                        className="rounded-full border border-[#dfd5c3] bg-white px-3 py-1 font-bold uppercase"
                      >
                        <option value="open">OPEN</option>
                        <option value="in_progress">IN PROGRESS</option>
                        <option value="routed">ROUTED</option>
                        <option value="resolved">RESOLVED</option>
                      </select>
                    </div>
                  </div>
                  <p className="font-semibold text-[#1a1713]">{tkt.subject}</p>
                  <p className="text-[#3f3930]">{tkt.message}</p>

                  {Array.isArray(tkt.replies) && tkt.replies.length > 0 && (
                    <div className="bg-white rounded-xl p-3 border border-[#e6dfd2] space-y-1">
                      {tkt.replies.map((r) => (
                        <p key={r.id}><strong>{r.senderName} ({r.senderRole}):</strong> {r.message}</p>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      value={ticketReplies[tkt.id] || ''}
                      onChange={(e) => setTicketReplies({ ...ticketReplies, [tkt.id]: e.target.value })}
                      placeholder="Reply as Admin..."
                      className="flex-1 rounded-full border border-[#dfd5c3] bg-white px-3.5 py-1.5"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const msg = (ticketReplies[tkt.id] || '').trim();
                        if (!msg) return;
                        await fetch('/api/support', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            ticketId: tkt.id,
                            replyMessage: msg,
                            sendCustomerUpdate: true,
                          }),
                        });
                        setTicketReplies({ ...ticketReplies, [tkt.id]: '' });
                        notify(`Reply sent on ${tkt.ticketNumber}.`);
                        void loadData();
                      }}
                      className="bg-[#1a1713] text-white px-4 py-1.5 rounded-full font-bold"
                    >
                      Send Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOMERS SECTION */}
        {section === 'customers' && (
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
            <h3 className="font-bold text-[#1a1713] text-base">
              All Customers ({data.customers.length})
            </h3>
            <p className="text-xs text-[#6f675c]">
              Passwords are securely hashed with scrypt and are never visible. Use Reset Password to issue a new password.
            </p>
            <div className="divide-y divide-[#f0eae0] text-xs">
              {data.customers.map((cust) => (
                <div key={cust.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm text-[#1a1713]">
                      {cust.fullName}{' '}
                      <span className="font-normal text-[#6f675c]">({cust.email})</span>
                    </p>
                    <p className="text-[#6f675c]">
                      Phone: {cust.phone || 'Not set'} • Orders: <strong>{cust.orderCount ?? 0}</strong> • Spent:{' '}
                      <strong>{currency} {(cust.totalSpent ?? 0).toLocaleString()}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setResetTarget({ type: 'customer', id: cust.id, name: cust.fullName })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#dfd5c3] bg-[#faf7f1] font-semibold hover:bg-[#eadfcb]"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Reset Password
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch('/api/admin/operations', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            action: 'update_customer',
                            customerId: cust.id,
                            isActive: cust.isActive === false,
                          }),
                        });
                        notify(`Customer ${cust.fullName} status updated.`);
                        void loadData();
                      }}
                      className={`px-3 py-1.5 rounded-full font-bold ${
                        cust.isActive !== false
                          ? 'bg-[#dceceb] text-[#0b6658]'
                          : 'bg-[#f8e6e4] text-[#9e473f]'
                      }`}
                    >
                      {cust.isActive !== false ? 'Active' : 'Deactivated'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STAFF & WORKERS SECTION */}
        {section === 'staff' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
              <h3 className="font-bold text-[#1a1713] text-base">Create Worker / Staff Account</h3>
              <form onSubmit={handleCreateStaff} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <input required placeholder="Full Name *" value={newStaff.fullName} onChange={(e) => setNewStaff({ ...newStaff, fullName: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
                <input required type="email" placeholder="Email *" value={newStaff.email} onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
                <input placeholder="Username (optional)" value={newStaff.username} onChange={(e) => setNewStaff({ ...newStaff, username: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
                <input required placeholder="Phone *" value={newStaff.phone} onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
                <select value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as UserRole })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2">
                  <option value="order_worker">Order Worker</option>
                  <option value="picker_packer">Picker / Packer</option>
                  <option value="delivery_worker">Delivery Worker</option>
                  <option value="support_worker">Support Worker</option>
                  <option value="admin">Administrator</option>
                </select>
                <input required minLength={8} type="password" placeholder="Initial Password (8+ chars) *" value={newStaff.password} onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })} className="rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
                <button type="submit" className="sm:col-span-3 bg-[#1a1713] text-white font-bold px-5 py-2.5 rounded-full">
                  Create Staff Account
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
              <h3 className="font-bold text-[#1a1713] text-base">Workers, Positions &amp; Performance</h3>
              <div className="divide-y divide-[#f0eae0] text-xs">
                {data.staffAccounts.map((st) => (
                  <div key={st.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-[#1a1713]">
                        {st.fullName}{' '}
                        <span className="text-[11px] font-semibold text-[#0b6658] bg-[#dceceb] px-2 py-0.5 rounded-full ml-1">
                          {st.workerCode || st.id}
                        </span>
                      </p>
                      <p className="text-[#6f675c] mt-0.5">
                        {st.email} · @{st.username || 'staff'} · {st.phone}
                      </p>
                      {st.role !== 'admin' && st.metrics && (
                        <p className="text-[#3f3930] mt-1">
                          Workload: <strong>{st.metrics.pendingTasks}</strong> pending ·{' '}
                          <strong>{st.metrics.completedTasks}</strong> completed ({st.metrics.totalAssigned} total)
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={st.role}
                        onChange={async (e) => {
                          await fetch('/api/admin/operations', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'update_staff', staffId: st.id, role: e.target.value }),
                          });
                          notify('Worker position updated.');
                          void loadData();
                        }}
                        className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3 py-1"
                      >
                        <option value="admin">Admin</option>
                        <option value="order_worker">Order Worker</option>
                        <option value="picker_packer">Picker / Packer</option>
                        <option value="delivery_worker">Delivery Worker</option>
                        <option value="support_worker">Support Worker</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setEditingStaff(st)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#faf7f1] font-semibold"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setResetTarget({ type: 'staff', id: st.id, name: st.fullName })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#dfd5c3] bg-white hover:bg-[#faf7f1] font-semibold"
                      >
                        <KeyRound className="w-3 h-3" /> Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch('/api/admin/operations', {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'update_staff', staffId: st.id, isActive: !st.isActive }),
                          });
                          const j = await res.json();
                          if (!res.ok) notify(j.error || 'Action failed.');
                          else void loadData();
                        }}
                        className={`px-3 py-1 rounded-full font-bold ${st.isActive ? 'bg-[#dceceb] text-[#0b6658]' : 'bg-[#f8e6e4] text-[#9e473f]'}`}
                      >
                        {st.isActive ? 'Active' : 'Deactivated'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {data.passwordResetRequests.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-2">
                <h3 className="font-bold text-[#1a1713] text-sm">Password Reset Requests</h3>
                <div className="divide-y divide-[#f0eae0] text-xs">
                  {data.passwordResetRequests.map((r) => (
                    <div key={r.id} className="py-2 flex justify-between">
                      <span>
                        <strong>{r.email}</strong> ({r.accountType}) — <span className="uppercase font-semibold">{r.status}</span>
                      </span>
                      <span className="text-[#9a9080]">{new Date(r.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-2">
              <h3 className="font-bold text-[#1a1713] text-sm">Audit Log (Sensitive Actions)</h3>
              <div className="divide-y divide-[#f0eae0] text-xs max-h-80 overflow-y-auto">
                {data.auditLogs.map((log) => (
                  <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                    <span>
                      <strong className="text-[#1a1713]">{log.actorName}</strong> ({log.actorRole}) — <span className="font-semibold text-[#0b6658]">{log.action}</span> [{log.entityType}:{log.entityId}] — {log.details}
                    </span>
                    <span className="text-[#9a9080]">{new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DELIVERY & AREAS SECTION */}
        {section === 'delivery' && (
          <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-4">
            <h3 className="font-bold text-[#1a1713] text-base">Service Areas &amp; Delivery Charges</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {data.deliveryZones.map((z) => (
                <div key={z.id} className="p-3.5 rounded-xl border border-[#e6dfd2] bg-[#faf7f1]">
                  <p className="font-bold text-[#1a1713]">{z.city} — {z.area}</p>
                  <p className="text-[#6f675c] mt-0.5">Fee: {currency} {z.deliveryCharge} • Free over {currency} {z.freeDeliveryThreshold}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newZone.area.trim()) return;
                await fetch('/api/admin/operations', {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'update_zone', ...newZone }),
                });
                setNewZone({ ...newZone, area: '' });
                notify('Service area added.');
                void loadData();
              }}
              className="flex flex-wrap gap-2 text-xs pt-2"
            >
              <input placeholder="City" value={newZone.city} onChange={(e) => setNewZone({ ...newZone, city: e.target.value })} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
              <input required placeholder="Area / Sector" value={newZone.area} onChange={(e) => setNewZone({ ...newZone, area: e.target.value })} className="rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
              <input type="number" placeholder="Fee" value={newZone.deliveryCharge} onChange={(e) => setNewZone({ ...newZone, deliveryCharge: e.target.value })} className="w-24 rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
              <input type="number" placeholder="Free threshold" value={newZone.freeDeliveryThreshold} onChange={(e) => setNewZone({ ...newZone, freeDeliveryThreshold: e.target.value })} className="w-32 rounded-full border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2" />
              <button type="submit" className="bg-[#0b6658] text-white font-bold px-5 py-2 rounded-full">Add Service Area</button>
            </form>
          </div>
        )}

        {/* REPORTS SECTION */}
        {section === 'reports' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5">
              <h3 className="font-bold text-[#1a1713] text-sm mb-3">Sales by Payment Method &amp; COD Reconciliation (Outstanding: {currency} {codPending.toLocaleString()})</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {(['cod', 'card', 'bank_transfer', 'mobile_wallet'] as const).map((method) => {
                  const methodOrders = data.orders.filter((o) => o.paymentMethod === method && o.orderStatus !== 'cancelled');
                  const sum = methodOrders.reduce((s, o) => s + o.totalAmount, 0);
                  return (
                    <div key={method} className="p-3.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2]">
                      <p className="uppercase font-bold text-[#6f675c]">{method.replace('_', ' ')}</p>
                      <p className="text-lg font-bold text-[#1a1713] mt-1">{currency} {sum.toLocaleString()}</p>
                      <p className="text-[#6f675c]">{methodOrders.length} orders</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
                <h3 className="font-bold text-[#1a1713] flex items-center gap-2 text-sm">
                  <AlertTriangle className="w-4 h-4 text-[#b88644]" />
                  Low-Stock &amp; Out-of-Stock ({lowStockVariants.length})
                </h3>
                <div className="divide-y divide-[#f0eae0] text-xs max-h-72 overflow-y-auto">
                  {lowStockVariants.map(({ product, variant, available }) => (
                    <div key={variant.id} className="py-2 flex justify-between">
                      <span>{product.name} ({variant.title})</span>
                      <span className="font-bold text-[#9e473f]">{available} left</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
                <h3 className="font-bold text-[#1a1713] flex items-center gap-2 text-sm">
                  <ShieldAlert className="w-4 h-4 text-[#9e473f]" />
                  Soon-to-Expire Grocery Batches ({expiringSoonVariants.length})
                </h3>
                <div className="divide-y divide-[#f0eae0] text-xs max-h-72 overflow-y-auto">
                  {expiringSoonVariants.map(({ product, variant }) => (
                    <div key={variant.id} className="py-2 flex justify-between">
                      <span>{product.name} (Batch {variant.batchNumber})</span>
                      <span className="font-bold text-[#9e473f]">{variant.expiryDate}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS SECTION */}
        {section === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3 text-xs">
              <h3 className="font-bold text-[#1a1713] text-base">Launch Configuration</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2]">
                  <p className="text-[#6f675c]">Store &amp; Currency</p>
                  <p className="font-bold text-[#1a1713] mt-0.5">{data.settings.storeName} · {data.settings.currency}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2]">
                  <p className="text-[#6f675c]">Enabled Payments</p>
                  <p className="font-bold text-[#1a1713] mt-0.5 uppercase">{data.settings.enabledPaymentMethods.join(', ')}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2]">
                  <p className="text-[#6f675c]">Notification Channels</p>
                  <p className="font-bold text-[#1a1713] mt-0.5 uppercase">{data.settings.enabledNotificationChannels.join(', ')}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#faf7f1] border border-[#e6dfd2]">
                  <p className="text-[#6f675c]">Support Contact</p>
                  <p className="font-bold text-[#1a1713] mt-0.5">{data.settings.supportPhone} · {data.settings.supportEmail}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#e6dfd2] p-5 space-y-3">
              <h3 className="font-bold text-[#1a1713] text-sm flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#0b6658]" />
                Notification Delivery &amp; Follow-up Log ({data.notifications.length})
              </h3>
              <div className="divide-y divide-[#f0eae0] text-xs max-h-72 overflow-y-auto">
                {data.notifications.map((n) => (
                  <div key={n.id} className="py-2.5 flex justify-between gap-2">
                    <div>
                      <span className="uppercase font-bold text-[#1a1713]">[{n.channel}]</span> {n.orderNumber} → {n.recipient}: {n.messageBody}
                      {n.errorMessage && <p className="text-[#9e473f]">Follow-up required: {n.errorMessage}</p>}
                    </div>
                    <span className={`font-bold uppercase ${n.status === 'sent' ? 'text-[#0b6658]' : 'text-[#9e473f]'}`}>{n.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Edit Worker Modal */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-[#1a1713]/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveStaffEdit} className="bg-white rounded-2xl border border-[#e6dfd2] max-w-md w-full p-6 space-y-3 text-xs shadow-xl">
            <h3 className="font-bold text-base text-[#1a1713]">Edit Staff Account ({editingStaff.workerCode})</h3>
            <input required placeholder="Full Name" value={editingStaff.fullName} onChange={(e) => setEditingStaff({ ...editingStaff, fullName: e.target.value })} className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
            <input required type="email" placeholder="Email" value={editingStaff.email} onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })} className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
            <input placeholder="Username" value={editingStaff.username || ''} onChange={(e) => setEditingStaff({ ...editingStaff, username: e.target.value })} className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
            <input required placeholder="Phone" value={editingStaff.phone} onChange={(e) => setEditingStaff({ ...editingStaff, phone: e.target.value })} className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2" />
            <select value={editingStaff.role} onChange={(e) => setEditingStaff({ ...editingStaff, role: e.target.value as UserRole })} className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3 py-2">
              <option value="order_worker">Order Worker</option>
              <option value="picker_packer">Picker / Packer</option>
              <option value="delivery_worker">Delivery Worker</option>
              <option value="support_worker">Support Worker</option>
              <option value="admin">Admin</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingStaff(null)} className="px-4 py-2 rounded-full border border-[#dfd5c3] font-semibold">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-full bg-[#0b6658] text-white font-bold">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* Secure Password Reset Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 bg-[#1a1713]/50 flex items-center justify-center p-4">
          <form onSubmit={handleResetPasswordSubmit} className="bg-white rounded-2xl border border-[#e6dfd2] max-w-md w-full p-6 space-y-3 text-xs shadow-xl">
            <h3 className="font-bold text-base text-[#1a1713]">
              Reset Password for {resetTarget.name}
            </h3>
            <p className="text-[#6f675c]">
              Existing passwords cannot be viewed. Enter a new secure password (8+ characters) to replace it.
            </p>
            <input
              type="password"
              required
              minLength={8}
              placeholder="New Password (8+ characters)"
              value={resetNewPassword}
              onChange={(e) => setResetNewPassword(e.target.value)}
              className="w-full rounded-xl border border-[#dfd5c3] bg-[#faf7f1] px-3.5 py-2.5 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setResetTarget(null);
                  setResetNewPassword('');
                }}
                className="px-4 py-2 rounded-full border border-[#dfd5c3] font-semibold"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full bg-[#1a1713] text-white font-bold">
                Set New Password
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
