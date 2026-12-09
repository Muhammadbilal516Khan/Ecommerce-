-- Migration 003: Role-Based Authentication, Worker Positions, Customer Cart, Ticket Assignment & Sessions
-- Aligns Supabase Postgres schema with the 3-role RBAC system (ADMIN, CUSTOMER, WORKER).

-- 1. Extend profiles with worker metadata, active status, and persisted cart
alter table public.profiles
  add column if not exists main_role text not null default 'CUSTOMER' check (main_role in ('ADMIN', 'CUSTOMER', 'WORKER')),
  add column if not exists worker_code text unique,
  add column if not exists username text unique,
  add column if not exists cart jsonb not null default '[]'::jsonb;

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_main_role on public.profiles(main_role);

-- 2. Extend support_tickets with escalation and replies
alter table public.support_tickets
  add column if not exists escalated_to_admin boolean not null default false,
  add column if not exists replies jsonb not null default '[]'::jsonb;

create index if not exists idx_support_tickets_assigned_to on public.support_tickets(assigned_to);
create index if not exists idx_support_tickets_customer_id on public.support_tickets(customer_id);

-- 3. Extend orders with indexes for worker assignment queries
create index if not exists idx_orders_customer_id on public.orders(customer_id);
create index if not exists idx_orders_assigned_order_worker on public.orders(assigned_order_worker_id);
create index if not exists idx_orders_assigned_picker on public.orders(assigned_picker_id);
create index if not exists idx_orders_assigned_delivery on public.orders(assigned_delivery_worker_id);

-- 4. Server-managed session tracking (for active admin session tracking & revocation)
create table if not exists public.user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  main_role text not null check (main_role in ('ADMIN', 'CUSTOMER', 'WORKER')),
  role user_role not null,
  remember_me boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_user_sessions_user_id on public.user_sessions(user_id);
create index if not exists idx_user_sessions_main_role_expires on public.user_sessions(main_role, expires_at);

alter table public.user_sessions enable row level security;

-- Least-privilege RLS policies (using TO authenticated + (select auth.uid()))
drop policy if exists "Users view own sessions or admin" on public.user_sessions;
create policy "Users view own sessions or admin" on public.user_sessions
  for select to authenticated
  using (user_id = (select auth.uid()) or public.current_user_role() = 'admin');

drop policy if exists "Users delete own sessions or admin" on public.user_sessions;
create policy "Users delete own sessions or admin" on public.user_sessions
  for delete to authenticated
  using (user_id = (select auth.uid()) or public.current_user_role() = 'admin');

-- Strengthen profiles update policy so users cannot escalate their own role
drop policy if exists "Users update own profile safely" on public.profiles;
create policy "Users update own profile safely" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or public.current_user_role() = 'admin')
  with check (
    public.current_user_role() = 'admin'
    or (id = (select auth.uid()) and role = (select p.role from public.profiles p where p.id = (select auth.uid())))
  );

-- Customer own return requests and support tickets
drop policy if exists "Customers read own returns or admin" on public.return_requests;
create policy "Customers read own returns or admin" on public.return_requests
  for select to authenticated
  using (customer_id = (select auth.uid()) or public.current_user_role() = 'admin');

drop policy if exists "Support tickets scoped read" on public.support_tickets;
create policy "Support tickets scoped read" on public.support_tickets
  for select to authenticated
  using (
    customer_id = (select auth.uid())
    or public.current_user_role() = 'admin'
    or (public.current_user_role() = 'support_worker' and assigned_to = (select auth.uid()))
  );
