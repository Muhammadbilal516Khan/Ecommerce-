-- Multi-Category Ecommerce Website: Initial Postgres + Supabase Schema
-- Covers Sections 1-11 of the System Requirements

create extension if not exists "pgcrypto";

-- ==========================================
-- 1. ENUMS
-- ==========================================
create type user_role as enum (
  'customer',
  'admin',
  'order_worker',
  'picker_packer',
  'delivery_worker',
  'support_worker',
  'seller'
);

create type product_status as enum ('active', 'hidden', 'unavailable', 'archived');
create type department_delivery_type as enum ('grocery', 'standard', 'special');
create type order_status as enum (
  'new',
  'confirmed',
  'picking',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'failed',
  'returned'
);
create type payment_status as enum ('pending', 'paid', 'failed', 'partially_refunded', 'refunded');
create type payment_method as enum ('cod', 'card', 'bank_transfer', 'mobile_wallet');
create type picking_item_status as enum ('pending', 'collected', 'unavailable', 'damaged', 'substituted');

-- ==========================================
-- 2. PROFILES & ADDRESSES
-- ==========================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  role user_role not null default 'customer',
  is_active boolean not null default true,
  communication_prefs jsonb not null default '{"sms": true, "email": true, "whatsapp": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  city text not null,
  area text not null,
  delivery_notes text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- ==========================================
-- 3. DEPARTMENTS, CATEGORIES & CATALOG
-- ==========================================
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  icon text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  delivery_type department_delivery_type not null default 'standard',
  return_policy text not null default '7 days standard return',
  exchange_policy text not null default '7 days size/variant exchange',
  custom_field_schema jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  parent_id uuid references public.categories(id) on delete set null,
  slug text unique not null,
  name text not null,
  sort_order int not null default 0,
  is_hidden boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku_code text unique not null,
  department_id uuid not null references public.departments(id),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text unique not null,
  brand text,
  description text not null default '',
  base_price numeric(12,2) not null check (base_price >= 0),
  sale_price numeric(12,2) check (sale_price is null or sale_price >= 0),
  status product_status not null default 'active',
  is_featured boolean not null default false,
  promo_eligible boolean not null default true,
  tags text[] not null default '{}',
  search_terms text not null default '',
  photos text[] not null default '{}',
  custom_attributes jsonb not null default '{}'::jsonb,
  allow_substitution boolean not null default false,
  weight_estimated boolean not null default false,
  rating_avg numeric(3,2) not null default 0,
  rating_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  variant_code text unique not null,
  title text not null,
  size text,
  color text,
  unit text not null default 'piece',
  pack_size text,
  price numeric(12,2) not null check (price >= 0),
  sale_price numeric(12,2) check (sale_price is null or sale_price >= 0),
  stock_qty int not null default 0 check (stock_qty >= 0),
  reserved_qty int not null default 0 check (reserved_qty >= 0),
  low_stock_threshold int not null default 5,
  status product_status not null default 'active',
  batch_number text,
  expiry_date date,
  created_at timestamptz not null default now()
);

create table public.inventory_adjustments (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  delta_qty int not null,
  previous_qty int not null,
  new_qty int not null,
  reason text not null,
  adjusted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ==========================================
-- 4. DELIVERY, COUPONS & STORE SETTINGS
-- ==========================================
create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  area text not null,
  delivery_charge numeric(12,2) not null default 0,
  free_delivery_threshold numeric(12,2) not null default 0,
  estimated_minutes_min int not null default 45,
  estimated_minutes_max int not null default 120,
  supports_grocery_same_day boolean not null default true,
  is_active boolean not null default true,
  unique (city, area)
);

create table public.delivery_slots (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  department_type department_delivery_type not null default 'grocery',
  start_time text not null,
  end_time text not null,
  max_orders int not null default 50,
  is_active boolean not null default true
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  min_order_amount numeric(12,2) not null default 0,
  max_discount numeric(12,2),
  is_active boolean not null default true,
  expires_at timestamptz
);

create table public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'OmniMart',
  currency text not null default 'PKR',
  default_language text not null default 'en',
  enabled_languages text[] not null default '{en}',
  enabled_payment_methods payment_method[] not null default '{cod,card,bank_transfer,mobile_wallet}',
  enabled_notification_channels text[] not null default '{email,sms,whatsapp}',
  support_phone text not null default '+92-300-0000000',
  support_email text not null default 'support@omnimart.local',
  whatsapp_number text not null default '+92-300-0000000',
  cancellation_allowed_until_stage order_status not null default 'confirmed',
  policies jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ==========================================
-- 5. ORDERS, SPLIT SHIPMENTS & SNAPSHOTS
-- ==========================================
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  customer_id uuid references public.profiles(id) on delete set null,
  guest_name text not null,
  guest_phone text not null,
  guest_email text,
  delivery_address text not null,
  city text not null,
  area text not null,
  delivery_instructions text,
  delivery_slot_id uuid references public.delivery_slots(id) on delete set null,
  subtotal numeric(12,2) not null,
  discount_amount numeric(12,2) not null default 0,
  delivery_fee numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null,
  promo_code text,
  payment_method payment_method not null,
  payment_status payment_status not null default 'pending',
  order_status order_status not null default 'new',
  grocery_substitution_pref text not null default 'contact' check (grocery_substitution_pref in ('substitute', 'remove', 'contact')),
  assigned_order_worker_id uuid references public.profiles(id) on delete set null,
  assigned_picker_id uuid references public.profiles(id) on delete set null,
  assigned_delivery_worker_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  shipment_number text not null,
  department_group text not null,
  delivery_type department_delivery_type not null,
  estimated_arrival text not null,
  courier_name text,
  tracking_ref text,
  parcel_count int not null default 1,
  special_handling_notes text,
  shipment_status order_status not null default 'new',
  delivery_sequence int,
  failed_reason text,
  follow_up_note text
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  shipment_id uuid references public.order_shipments(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name_snapshot text not null,
  variant_title_snapshot text not null,
  sku_snapshot text not null,
  unit_snapshot text not null,
  size_snapshot text,
  color_snapshot text,
  unit_price_snapshot numeric(12,2) not null,
  quantity int not null check (quantity > 0),
  line_total numeric(12,2) not null,
  picking_status picking_item_status not null default 'pending',
  picking_note text,
  substituted_variant_id uuid references public.product_variants(id) on delete set null,
  actual_weight_qty numeric(10,3)
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status order_status,
  to_status order_status not null,
  note text,
  internal_note text,
  changed_by uuid references public.profiles(id) on delete set null,
  changed_by_role user_role,
  created_at timestamptz not null default now()
);

create table public.cod_collections (
  id uuid primary key default gen_random_uuid(),
  order_id uuid unique not null references public.orders(id) on delete cascade,
  delivery_worker_id uuid references public.profiles(id) on delete set null,
  expected_amount numeric(12,2) not null,
  collected_amount numeric(12,2) not null default 0,
  handed_over_amount numeric(12,2) not null default 0,
  handed_over_at timestamptz,
  reconciled_by uuid references public.profiles(id) on delete set null,
  notes text,
  updated_at timestamptz not null default now()
);

-- ==========================================
-- 6. RETURNS, SUPPORT, NOTIFICATIONS, AUDIT
-- ==========================================
create table public.return_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete set null,
  customer_id uuid references public.profiles(id) on delete set null,
  request_type text not null check (request_type in ('return', 'exchange', 'refund', 'cancellation')),
  reason text not null,
  decision text not null default 'pending' check (decision in ('pending', 'approved', 'rejected')),
  decision_reason text,
  return_to_sellable_inventory boolean not null default false,
  refund_amount numeric(12,2) not null default 0,
  refund_method text,
  refund_date timestamptz,
  handled_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique not null,
  order_id uuid references public.orders(id) on delete set null,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_contact text not null,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'routed', 'resolved')),
  assigned_to uuid references public.profiles(id) on delete set null,
  internal_notes text,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  customer_id uuid references public.profiles(id) on delete set null,
  channel text not null check (channel in ('sms', 'email', 'whatsapp')),
  event_type text not null,
  recipient text not null,
  message_body text not null,
  status text not null default 'sent' check (status in ('sent', 'failed', 'pending')),
  error_message text,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  actor_role user_role not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ==========================================
-- 7. ROW LEVEL SECURITY (LEAST PRIVILEGE)
-- ==========================================
alter table public.profiles enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.departments enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_shipments enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.cod_collections enable row level security;
alter table public.return_requests enable row level security;
alter table public.support_tickets enable row level security;
alter table public.audit_logs enable row level security;

create or replace function public.current_user_role()
returns user_role language sql stable security definer as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Public read access for active catalog
create policy "Public read active departments" on public.departments
  for select using (is_active = true or public.current_user_role() = 'admin');

create policy "Public read visible categories" on public.categories
  for select using ((is_hidden = false and is_archived = false) or public.current_user_role() = 'admin');

create policy "Public read active products" on public.products
  for select using (status = 'active' or public.current_user_role() in ('admin', 'order_worker', 'picker_packer', 'support_worker'));

create policy "Public read active variants" on public.product_variants
  for select using (status = 'active' or public.current_user_role() in ('admin', 'order_worker', 'picker_packer', 'support_worker'));

-- Profiles & Addresses
create policy "Users view own profile or admin" on public.profiles
  for select using (id = auth.uid() or public.current_user_role() = 'admin');

create policy "Users manage own addresses" on public.customer_addresses
  for all using (customer_id = auth.uid() or public.current_user_role() = 'admin');

-- Orders: Customer owns theirs; Workers see only assigned; Admin sees all
create policy "Orders scoped read" on public.orders
  for select using (
    customer_id = auth.uid()
    or public.current_user_role() = 'admin'
    or (public.current_user_role() = 'order_worker' and assigned_order_worker_id = auth.uid())
    or (public.current_user_role() = 'picker_packer' and assigned_picker_id = auth.uid())
    or (public.current_user_role() = 'delivery_worker' and assigned_delivery_worker_id = auth.uid())
    or public.current_user_role() = 'support_worker'
  );

-- Audit logs: Admin only
create policy "Admin only audit logs" on public.audit_logs
  for select using (public.current_user_role() = 'admin');
