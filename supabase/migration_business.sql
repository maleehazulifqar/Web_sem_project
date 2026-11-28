-- =====================================================================
-- Sugar Cloud: business features migration
-- Run AFTER schema.sql, once, in Supabase SQL Editor. Safe to re-run.
--   • shop hours, closed days, accepting-orders switch
--   • stock quantity that drops automatically when an order is placed
--   • all orders go through place_order(): server-side prices and stock
--   • audit log of every status change and cancellation
--   • admin report function (today / range, best sellers)
--   • menu image storage bucket with admin-only uploads
-- =====================================================================

-- ---------- 1. Shop settings (single row) ----------
create table if not exists public.shop_settings (
  id               smallint primary key default 1 check (id = 1),
  accepting_orders boolean  not null default true,
  open_time        time     not null default '10:00',
  close_time       time     not null default '20:00',
  closed_days      smallint[] not null default '{}' check (closed_days <@ array[0,1,2,3,4,5,6]::smallint[]), -- 0 = Sunday
  updated_at       timestamptz not null default now(),
  check (close_time > open_time)
);
insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

alter table public.shop_settings enable row level security;
drop policy if exists "shop_settings: public read" on public.shop_settings;
create policy "shop_settings: public read" on public.shop_settings
  for select to anon, authenticated using (true);
drop policy if exists "shop_settings: admin update" on public.shop_settings;
create policy "shop_settings: admin update" on public.shop_settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- 2. Stock quantity on pastries ----------
alter table public.pastries add column if not exists stock_qty integer not null default 50;
alter table public.pastries drop constraint if exists pastries_stock_qty_check;
alter table public.pastries add constraint pastries_stock_qty_check check (stock_qty >= 0);

-- ---------- 3. Audit log ----------
-- order_id is deliberately NOT a foreign key, so history survives after an order is deleted.
create table if not exists public.order_events (
  id          bigint generated always as identity primary key,
  order_id    bigint not null,
  actor_id    uuid,
  from_status text,
  to_status   text not null,
  created_at  timestamptz not null default now()
);
create index if not exists order_events_order_idx on public.order_events (order_id);
create index if not exists order_events_created_idx on public.order_events (created_at desc);

alter table public.order_events enable row level security;
drop policy if exists "order_events: admin read" on public.order_events;
create policy "order_events: admin read" on public.order_events
  for select to authenticated using (public.is_admin());

create or replace function public.log_order_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_events (order_id, actor_id, from_status, to_status)
    values (new.id, auth.uid(), null, new.status);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into public.order_events (order_id, actor_id, from_status, to_status)
    values (new.id, auth.uid(), old.status, new.status);
  elsif tg_op = 'DELETE' then
    insert into public.order_events (order_id, actor_id, from_status, to_status)
    values (old.id, auth.uid(), old.status, 'Cancelled');
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists orders_audit on public.orders;
create trigger orders_audit
  after insert or update or delete on public.orders
  for each row execute function public.log_order_event();

-- ---------- 4. Give stock back when an order is cancelled (not when delivered) ----------
create or replace function public.restore_stock_on_cancel()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.type = 'cart' and old.status <> 'Delivered' then
    update public.pastries p
       set stock_qty = p.stock_qty + x.qty,
           in_stock  = true
      from (
        select (i ->> 'pastry_id')::bigint as pastry_id, (i ->> 'qty')::int as qty
        from jsonb_array_elements(old.items) i
      ) x
     where p.id = x.pastry_id;
  end if;
  return old;
end;
$$;

drop trigger if exists orders_restore_stock on public.orders;
create trigger orders_restore_stock
  after delete on public.orders
  for each row execute function public.restore_stock_on_cancel();

-- ---------- 5. place_order: the ONLY way to create an order ----------
-- Prices and totals are read from the database, never from the browser.
-- Stock is checked and reduced in the same transaction; any failure rolls everything back.
create or replace function public.place_order(
  p_customer_name text,
  p_phone         text,
  p_email         text    default '',
  p_pickup_date   date    default null,
  p_pickup_time   text    default '',
  p_message       text    default '',
  p_items         jsonb   default '[]'::jsonb,
  p_type          text    default 'cart',
  p_flavor        text    default '',
  p_size          text    default ''
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now      timestamp := now() at time zone 'Asia/Karachi';
  v_settings public.shop_settings%rowtype;
  v_pastry   public.pastries%rowtype;
  v_line     jsonb;
  v_qty      integer;
  v_total    integer := 0;
  v_items    jsonb   := '[]'::jsonb;
  v_id       bigint;
  v_slots    text[]  := array['10am – 12pm', '12pm – 2pm', '2pm – 4pm', '4pm – 6pm'];
begin
  -- input checks
  if char_length(btrim(coalesce(p_customer_name, ''))) not between 3 and 80 then
    raise exception 'Enter a valid name (3 to 80 characters).';
  end if;
  if coalesce(p_phone, '') !~ '^[0-9]{11}$' then
    raise exception 'Phone must be exactly 11 digits.';
  end if;
  if char_length(coalesce(p_message, '')) > 200 then
    raise exception 'Message is too long.';
  end if;
  if p_type not in ('cart', 'custom') then
    raise exception 'Unknown order type.';
  end if;
  if p_pickup_date is null or p_pickup_date < v_now::date then
    raise exception 'Pickup date must be today or later.';
  end if;

  -- shop status
  select * into v_settings from public.shop_settings where id = 1;
  if not v_settings.accepting_orders then
    raise exception 'The shop is not accepting orders right now.';
  end if;
  if extract(dow from v_now)::int = any (v_settings.closed_days) then
    raise exception 'The shop is closed today.';
  end if;
  if v_now::time < v_settings.open_time or v_now::time >= v_settings.close_time then
    raise exception 'The shop is closed right now. Orders are taken between % and %.',
      to_char(v_settings.open_time, 'HH12:MI AM'), to_char(v_settings.close_time, 'HH12:MI AM');
  end if;
  if extract(dow from p_pickup_date)::int = any (v_settings.closed_days) then
    raise exception 'We are closed on the selected pickup day. Please choose another date.';
  end if;

  -- custom cake order: no stock involved, price is set by the baker later
  if p_type = 'custom' then
    if p_flavor = '' or p_size = '' then
      raise exception 'Choose a cake flavor and size.';
    end if;
    insert into public.orders (user_id, type, email, customer_name, phone, flavor, size, message,
                               pickup_date, pickup_time, items, total, status)
    values (auth.uid(), 'custom', coalesce(p_email, ''), btrim(p_customer_name), p_phone, p_flavor, p_size,
            coalesce(p_message, ''), p_pickup_date, '', '[]'::jsonb, 0, 'Pending')
    returning id into v_id;
    return v_id;
  end if;

  -- regular cart order
  if p_pickup_time <> all (v_slots) then
    raise exception 'Choose a valid pickup time slot.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  for v_line in select * from jsonb_array_elements(p_items) loop
    begin
      v_qty := (v_line ->> 'qty')::integer;
    exception when others then
      raise exception 'Invalid quantity in your cart.';
    end;
    if v_qty is null or v_qty < 1 or v_qty > 50 then
      raise exception 'Quantity must be between 1 and 50.';
    end if;

    select * into v_pastry from public.pastries
      where id = (v_line ->> 'pastry_id')::bigint
      for update;
    if not found then
      raise exception 'An item in your cart is no longer on the menu.';
    end if;
    if not v_pastry.in_stock or v_pastry.stock_qty < v_qty then
      raise exception '% is sold out or has only % left.', v_pastry.name, greatest(v_pastry.stock_qty, 0);
    end if;

    update public.pastries
       set stock_qty = stock_qty - v_qty,
           in_stock  = (stock_qty - v_qty) > 0
     where id = v_pastry.id;

    v_total := v_total + v_pastry.price * v_qty;
    v_items := v_items || jsonb_build_object(
      'pastry_id', v_pastry.id, 'name', v_pastry.name, 'price', v_pastry.price, 'qty', v_qty);
  end loop;

  insert into public.orders (user_id, type, email, customer_name, phone, flavor, size, message,
                             pickup_date, pickup_time, items, total, status)
  values (auth.uid(), 'cart', coalesce(p_email, ''), btrim(p_customer_name), p_phone, '', '',
          coalesce(p_message, ''), p_pickup_date, p_pickup_time, v_items, v_total, 'Pending')
  returning id into v_id;

  return v_id;
end;
$$;

-- Direct inserts are no longer allowed; only place_order can create orders.
revoke insert on public.orders from anon, authenticated;
revoke all on function public.place_order(text, text, text, date, text, text, jsonb, text, text, text) from public;
grant execute on function public.place_order(text, text, text, date, text, text, jsonb, text, text, text) to anon, authenticated;

-- ---------- 6. Admin report ----------
create or replace function public.admin_report(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only.';
  end if;

  return (
    with o as (
      select * from public.orders
      where (created_at at time zone 'Asia/Karachi')::date between p_from and p_to
    ),
    lines as (
      select i ->> 'name' as name,
             (i ->> 'qty')::int as qty,
             (i ->> 'price')::int as price
      from o, jsonb_array_elements(o.items) i
      where o.type = 'cart'
    )
    select jsonb_build_object(
      'orders',        (select count(*) from o),
      'cart_orders',   (select count(*) from o where type = 'cart'),
      'custom_orders', (select count(*) from o where type = 'custom'),
      'revenue',       coalesce((select sum(total) from o where type = 'cart'), 0),
      'by_status',     (select coalesce(jsonb_object_agg(status, c), '{}'::jsonb)
                          from (select status, count(*) c from o group by status) s),
      'best_sellers',  (select coalesce(jsonb_agg(to_jsonb(b) order by b.qty desc), '[]'::jsonb)
                          from (select name, sum(qty) as qty, sum(qty * price) as revenue
                                from lines group by name order by sum(qty) desc limit 5) b)
    )
  );
end;
$$;

revoke all on function public.admin_report(date, date) from public;
grant execute on function public.admin_report(date, date) to authenticated;

-- ---------- 7. Table privileges for the new objects ----------
grant select, update on public.shop_settings to authenticated;
grant select on public.shop_settings to anon;
grant select on public.order_events to authenticated;

-- ---------- 8. Menu image storage (public read, admin upload/delete) ----------
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do update set public = true;

drop policy if exists "menu images: public read" on storage.objects;
create policy "menu images: public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'menu-images');

drop policy if exists "menu images: admin upload" on storage.objects;
create policy "menu images: admin upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "menu images: admin delete" on storage.objects;
create policy "menu images: admin delete" on storage.objects
  for delete to authenticated using (bucket_id = 'menu-images' and public.is_admin());

-- =====================================================================
-- Set your shop hours and closed days (Pakistan time, 0 = Sunday):
--   update public.shop_settings set open_time = '10:00', close_time = '20:00', closed_days = '{0}';
-- =====================================================================
