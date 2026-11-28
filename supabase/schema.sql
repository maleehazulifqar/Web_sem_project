-- =====================================================================
-- Sugar Cloud: database schema + Row Level Security (RLS)
-- Run once in: Supabase Dashboard → SQL Editor → New query → Run
-- Safe to re-run: uses IF NOT EXISTS / DROP POLICY IF EXISTS.
-- =====================================================================

-- ---------- Tables ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 80),
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now()
);

create table if not exists public.pastries (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 2 and 80),
  category    text not null check (category in ('Cakes', 'Cupcakes', 'Cookies', 'Donuts', 'Brownies', 'Pastries')),
  price       integer not null check (price > 0 and price <= 100000),
  image       text not null check (image ~ '^https://'),
  in_stock    boolean not null default true,
  best_seller boolean not null default false,
  description text not null default '' check (char_length(description) <= 300),
  created_at  timestamptz not null default now()
);

create table if not exists public.orders (
  id            bigint generated always as identity primary key,
  user_id       uuid references auth.users (id) on delete set null,
  type          text not null check (type in ('cart', 'custom')),
  email         text not null default '' check (char_length(email) <= 254),
  customer_name text not null check (char_length(customer_name) between 3 and 80),
  phone         text not null check (phone ~ '^[0-9]{11}$'),
  flavor        text not null default '' check (char_length(flavor) <= 40),
  size          text not null default '' check (char_length(size) <= 20),
  message       text not null default '' check (char_length(message) <= 200),
  pickup_date   date not null,
  pickup_time   text not null default '' check (char_length(pickup_time) <= 20),
  items         jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  total         integer not null default 0 check (total >= 0 and total <= 1000000),
  status        text not null default 'Pending' check (status in ('Pending', 'Baking', 'Ready', 'Delivered')),
  created_at    timestamptz not null default now()
);

create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists orders_status_idx on public.orders (status);

-- ---------- Helper: is the current user an admin? ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  )
$$;

-- ---------- New sign-ups get a profile automatically (always as customer) ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.pastries enable row level security;
alter table public.orders   enable row level security;

-- profiles: users read their own row; admins read all. Nobody can edit roles from the client.
drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "profiles: admin reads all" on public.profiles;
create policy "profiles: admin reads all" on public.profiles
  for select to authenticated using (public.is_admin());

-- pastries: everyone reads; only admins write.
drop policy if exists "pastries: public read" on public.pastries;
create policy "pastries: public read" on public.pastries
  for select to anon, authenticated using (true);

drop policy if exists "pastries: admin insert" on public.pastries;
create policy "pastries: admin insert" on public.pastries
  for insert to authenticated with check (public.is_admin());

drop policy if exists "pastries: admin update" on public.pastries;
create policy "pastries: admin update" on public.pastries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "pastries: admin delete" on public.pastries;
create policy "pastries: admin delete" on public.pastries
  for delete to authenticated using (public.is_admin());

-- orders: guests can place orders without an account (user_id must stay null);
-- logged-in users can only attach orders to themselves.
drop policy if exists "orders: guest or own insert" on public.orders;
create policy "orders: guest or own insert" on public.orders
  for insert to anon, authenticated
  with check (
    (auth.uid() is null and user_id is null)
    or user_id = auth.uid()
  );

drop policy if exists "orders: read own or admin" on public.orders;
create policy "orders: read own or admin" on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "orders: admin updates status" on public.orders;
create policy "orders: admin updates status" on public.orders
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders: cancel own pending or admin" on public.orders;
create policy "orders: cancel own pending or admin" on public.orders
  for delete to authenticated
  using (public.is_admin() or (user_id = auth.uid() and status = 'Pending'));

-- ---------- Table privileges (explicit, so security does not depend on Supabase defaults) ----------
-- Privileges are the first gate; RLS policies above are the second. Both must allow an action.
revoke all on public.profiles, public.pastries, public.orders from anon, authenticated;

grant select on public.pastries to anon;                              -- guests read the menu
grant insert on public.orders   to anon;                              -- guests place orders

grant select, insert, update, delete on public.pastries to authenticated;  -- policies limit writes to admin
grant select, insert, update, delete on public.orders   to authenticated;  -- policies limit who sees/changes what
grant select on public.profiles to authenticated;                     -- no insert/update: roles cannot be self-assigned

grant usage on all sequences in schema public to anon, authenticated;

-- =====================================================================
-- Make yourself the baker/admin AFTER you have signed up once in the app:
--   update public.profiles
--   set role = 'admin'
--   where id = (select id from auth.users where email = 'your-email@example.com');
-- =====================================================================
