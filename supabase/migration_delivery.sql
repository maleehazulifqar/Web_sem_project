-- =====================================================================
-- Sugar Cloud: delivery, payment methods and rider portal
-- Run AFTER migration_live.sql, once, in Supabase SQL Editor. Safe to re-run.
--   • new role: rider (delivery person)
--   • orders: pickup OR delivery, address, area, delivery fee, payment method/status, rider
--   • status "Out for Delivery"
--   • payment: Cash on delivery works now. Easypaisa / JazzCash are accepted as a choice but NO
--     money is taken (not integrated yet): the order is placed and goes to the baker as "awaiting online payment".
--   • riders only see and change the orders assigned to them (RLS + server functions)
--   • admin functions: assign a rider, add/remove riders by email, set the price of custom cakes
-- =====================================================================

-- ---------- 1. Roles ----------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('customer', 'admin', 'rider'));

create or replace function public.is_rider()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'rider') $$;

-- ---------- 2. Delivery settings ----------
alter table public.shop_settings add column if not exists delivery_enabled boolean not null default true;
alter table public.shop_settings add column if not exists delivery_fee integer not null default 150;
alter table public.shop_settings drop constraint if exists shop_settings_delivery_fee_check;
alter table public.shop_settings add constraint shop_settings_delivery_fee_check check (delivery_fee between 0 and 5000);

-- ---------- 3. Order columns ----------
alter table public.orders add column if not exists fulfilment       text not null default 'pickup';
alter table public.orders add column if not exists delivery_address text not null default '';
alter table public.orders add column if not exists delivery_area    text not null default '';
alter table public.orders add column if not exists delivery_fee     integer not null default 0;
alter table public.orders add column if not exists payment_method   text not null default 'cod';
alter table public.orders add column if not exists payment_status   text not null default 'unpaid';
alter table public.orders add column if not exists rider_id         uuid references auth.users (id) on delete set null;
alter table public.orders add column if not exists assigned_at      timestamptz;
alter table public.orders add column if not exists delivered_at     timestamptz;

alter table public.orders drop constraint if exists orders_fulfilment_check;
alter table public.orders add constraint orders_fulfilment_check check (fulfilment in ('pickup', 'delivery'));
alter table public.orders drop constraint if exists orders_delivery_address_check;
alter table public.orders add constraint orders_delivery_address_check check (char_length(delivery_address) <= 250 and char_length(delivery_area) <= 60);
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('cod', 'easypaisa', 'jazzcash'));
alter table public.orders drop constraint if exists orders_payment_status_check;
alter table public.orders add constraint orders_payment_status_check check (payment_status in ('unpaid', 'awaiting_online', 'paid'));
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in ('Pending', 'Baking', 'Ready', 'Out for Delivery', 'Delivered'));
create index if not exists orders_rider_idx on public.orders (rider_id);

-- Delivered: stamp the time; cash on delivery counts as paid once handed over. Assigning a rider stamps assigned_at.
create or replace function public.orders_delivery_fields()
returns trigger language plpgsql as $$
begin
  if new.status = 'Delivered' and old.status <> 'Delivered' then
    new.delivered_at := now();
    if new.payment_method = 'cod' then new.payment_status := 'paid'; end if;
  end if;
  if new.rider_id is distinct from old.rider_id then
    new.assigned_at := case when new.rider_id is null then null else now() end;
  end if;
  return new;
end;
$$;
drop trigger if exists orders_delivery_fields_trg on public.orders;
create trigger orders_delivery_fields_trg before update on public.orders
  for each row execute function public.orders_delivery_fields();

-- A rider can read ONLY the orders assigned to them. Riders cannot update orders directly.
drop policy if exists "orders: rider reads assigned" on public.orders;
create policy "orders: rider reads assigned" on public.orders
  for select to authenticated using (rider_id = auth.uid() and public.is_rider());

-- ---------- 4. place_order with delivery + payment ----------
drop function if exists public.place_order(text, text, text, date, text, text, jsonb, text, text, text);

create or replace function public.place_order(
  p_customer_name  text,
  p_phone          text,
  p_email          text    default '',
  p_pickup_date    date    default null,
  p_pickup_time    text    default '',
  p_message        text    default '',
  p_items          jsonb   default '[]'::jsonb,
  p_type           text    default 'cart',
  p_flavor         text    default '',
  p_size           text    default '',
  p_fulfilment     text    default 'pickup',
  p_address        text    default '',
  p_area           text    default '',
  p_payment_method text    default 'cod'
)
returns jsonb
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
  v_subtotal integer := 0;
  v_fee      integer := 0;
  v_items    jsonb   := '[]'::jsonb;
  v_booked   integer;
  v_row      record;
  v_pay      text;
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
  if p_fulfilment not in ('pickup', 'delivery') then
    raise exception 'Choose pickup or delivery.';
  end if;
  if p_payment_method not in ('cod', 'easypaisa', 'jazzcash') then
    raise exception 'Choose a payment method.';
  end if;
  if p_pickup_date is null or p_pickup_date < v_now::date then
    raise exception 'The date must be today or later.';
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
    raise exception 'We are closed on the selected day. Please choose another date.';
  end if;

  -- delivery rules
  if p_fulfilment = 'delivery' then
    if not v_settings.delivery_enabled then
      raise exception 'Home delivery is not available right now. Please choose pickup.';
    end if;
    if char_length(btrim(coalesce(p_address, ''))) not between 10 and 250 then
      raise exception 'Enter the full delivery address (house, street, landmark).';
    end if;
    if char_length(btrim(coalesce(p_area, ''))) not between 3 and 60 then
      raise exception 'Enter your area or locality.';
    end if;
    v_fee := v_settings.delivery_fee;
  end if;

  -- Easypaisa / JazzCash are not integrated yet: the order is placed, no money is taken.
  v_pay := case when p_payment_method = 'cod' then 'unpaid' else 'awaiting_online' end;

  -- custom cake: no stock, no slot; the baker sets the price later
  if p_type = 'custom' then
    if p_flavor = '' or p_size = '' then
      raise exception 'Choose a cake flavor and size.';
    end if;
    insert into public.orders (user_id, type, email, customer_name, phone, flavor, size, message,
                               pickup_date, pickup_time, items, total, status,
                               fulfilment, delivery_address, delivery_area, delivery_fee, payment_method, payment_status)
    values (auth.uid(), 'custom', coalesce(p_email, ''), btrim(p_customer_name), p_phone, p_flavor, p_size,
            coalesce(p_message, ''), p_pickup_date, '', '[]'::jsonb, 0, 'Pending',
            p_fulfilment, btrim(coalesce(p_address, '')), btrim(coalesce(p_area, '')), v_fee, p_payment_method, v_pay)
    returning id, tracking_code into v_row;
    return jsonb_build_object('id', v_row.id, 'tracking_code', v_row.tracking_code, 'total', 0, 'delivery_fee', v_fee);
  end if;

  -- regular cart order
  if p_pickup_time <> all (v_slots) then
    raise exception 'Choose a valid time slot.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  perform pg_advisory_xact_lock(hashtext('slot:' || p_pickup_date::text || '|' || p_pickup_time));
  select count(*) into v_booked from public.orders
    where type = 'cart' and pickup_date = p_pickup_date and pickup_time = p_pickup_time;
  if v_booked >= v_settings.slot_capacity then
    raise exception 'That time slot is full. Please choose another time.';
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

    v_subtotal := v_subtotal + v_pastry.price * v_qty;
    v_items := v_items || jsonb_build_object(
      'pastry_id', v_pastry.id, 'name', v_pastry.name, 'price', v_pastry.price, 'qty', v_qty);
  end loop;

  insert into public.orders (user_id, type, email, customer_name, phone, flavor, size, message,
                             pickup_date, pickup_time, items, total, status,
                             fulfilment, delivery_address, delivery_area, delivery_fee, payment_method, payment_status)
  values (auth.uid(), 'cart', coalesce(p_email, ''), btrim(p_customer_name), p_phone, '', '',
          coalesce(p_message, ''), p_pickup_date, p_pickup_time, v_items, v_subtotal + v_fee, 'Pending',
          p_fulfilment, btrim(coalesce(p_address, '')), btrim(coalesce(p_area, '')), v_fee, p_payment_method, v_pay)
  returning id, tracking_code into v_row;

  return jsonb_build_object('id', v_row.id, 'tracking_code', v_row.tracking_code,
                            'total', v_subtotal + v_fee, 'delivery_fee', v_fee);
end;
$$;

revoke all on function public.place_order(text, text, text, date, text, text, jsonb, text, text, text, text, text, text, text) from public;
grant execute on function public.place_order(text, text, text, date, text, text, jsonb, text, text, text, text, text, text, text) to anon, authenticated;

-- ---------- 5. Tracking lookup (code AND phone) now includes delivery + payment ----------
create or replace function public.track_order(p_code text, p_phone text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders
   where tracking_code = upper(btrim(coalesce(p_code, '')))
     and phone = btrim(coalesce(p_phone, ''));
  if not found then
    raise exception 'No order matches that tracking code and phone number.';
  end if;

  return jsonb_build_object(
    'tracking_code',    o.tracking_code,
    'status',           o.status,
    'type',             o.type,
    'customer_name',    o.customer_name,
    'pickup_date',      o.pickup_date,
    'pickup_time',      o.pickup_time,
    'total',            o.total,
    'items',            o.items,
    'flavor',           o.flavor,
    'size',             o.size,
    'created_at',       o.created_at,
    'fulfilment',       o.fulfilment,
    'delivery_address', o.delivery_address,
    'delivery_area',    o.delivery_area,
    'delivery_fee',     o.delivery_fee,
    'payment_method',   o.payment_method,
    'payment_status',   o.payment_status,
    'rider_name',       (select nullif(full_name, '') from public.profiles where id = o.rider_id)
  );
end;
$$;

-- ---------- 6. Rider actions (the ONLY way a rider changes an order) ----------
create or replace function public.rider_update_status(p_order_id bigint, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  if not public.is_rider() then
    raise exception 'Riders only.';
  end if;
  select * into o from public.orders where id = p_order_id and rider_id = auth.uid() for update;
  if not found then
    raise exception 'This order is not assigned to you.';
  end if;
  if o.fulfilment <> 'delivery' then
    raise exception 'This is not a delivery order.';
  end if;
  if not ((o.status = 'Ready' and p_status = 'Out for Delivery')
       or (o.status = 'Out for Delivery' and p_status = 'Delivered')) then
    raise exception 'The order is % and cannot move to %.', o.status, p_status;
  end if;
  update public.orders set status = p_status where id = p_order_id;
end;
$$;
revoke all on function public.rider_update_status(bigint, text) from public;
grant execute on function public.rider_update_status(bigint, text) to authenticated;

-- ---------- 7. Admin actions ----------
create or replace function public.assign_rider(p_order_id bigint, p_rider_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if o.fulfilment <> 'delivery' then raise exception 'Only delivery orders need a rider.'; end if;
  if o.status = 'Delivered' then raise exception 'This order is already delivered.'; end if;
  if p_rider_id is not null and not exists (select 1 from public.profiles where id = p_rider_id and role = 'rider') then
    raise exception 'That person is not a rider.';
  end if;
  update public.orders set rider_id = p_rider_id where id = p_order_id;
end;
$$;
revoke all on function public.assign_rider(bigint, uuid) from public;
grant execute on function public.assign_rider(bigint, uuid) to authenticated;

create or replace function public.list_riders()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', p.id,
             'name', coalesce(nullif(p.full_name, ''), u.email),
             'email', u.email,
             'active', (select count(*) from public.orders o where o.rider_id = p.id and o.status <> 'Delivered')
           ) order by coalesce(nullif(p.full_name, ''), u.email)), '[]'::jsonb)
    from public.profiles p join auth.users u on u.id = p.id
    where p.role = 'rider'
  );
end;
$$;
revoke all on function public.list_riders() from public;
grant execute on function public.list_riders() to authenticated;

create or replace function public.set_rider_role(p_email text, p_make_rider boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id   uuid;
  v_role text;
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  select id into v_id from auth.users where lower(email) = lower(btrim(coalesce(p_email, '')));
  if v_id is null then raise exception 'No account with that email. Ask them to sign up first.'; end if;
  select role into v_role from public.profiles where id = v_id;
  if v_role = 'admin' then raise exception 'That account is an admin.'; end if;
  update public.profiles set role = case when p_make_rider then 'rider' else 'customer' end where id = v_id;
  if not p_make_rider then
    update public.orders set rider_id = null where rider_id = v_id and status <> 'Delivered';
  end if;
end;
$$;
revoke all on function public.set_rider_role(text, boolean) from public;
grant execute on function public.set_rider_role(text, boolean) to authenticated;

-- Custom cakes: the baker sets the cake price; the delivery fee is added automatically.
create or replace function public.set_custom_price(p_order_id bigint, p_price integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Admins only.'; end if;
  if p_price is null or p_price < 1 or p_price > 900000 then raise exception 'Enter a valid price.'; end if;
  update public.orders set total = p_price + delivery_fee where id = p_order_id and type = 'custom' and status <> 'Delivered';
  if not found then raise exception 'Only open custom cake orders can be priced.'; end if;
end;
$$;
revoke all on function public.set_custom_price(bigint, integer) from public;
grant execute on function public.set_custom_price(bigint, integer) to authenticated;

-- =====================================================================
-- Make someone a rider: they sign up in the app first, then in the Baker Dashboard → Riders tab
-- enter their email. Or in SQL:
--   update public.profiles set role = 'rider'
--   where id = (select id from auth.users where email = 'rider@example.com');
-- Delivery fee:  update public.shop_settings set delivery_fee = 150, delivery_enabled = true where id = 1;
-- =====================================================================
