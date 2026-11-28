-- =====================================================================
-- Sugar Cloud: live orders, slot capacity, guest tracking codes
-- Run AFTER migration_business.sql, once, in Supabase SQL Editor.
--   • Realtime: orders table published, so the kitchen and customers get live changes
--   • pickup slot capacity (per slot, enforced in place_order)
--   • tracking code (SC-XXXXXX) for guests, plus a public lookup that needs code AND phone
-- =====================================================================

-- ---------- 1. Slot capacity ----------
alter table public.shop_settings add column if not exists slot_capacity integer not null default 10;
alter table public.shop_settings drop constraint if exists shop_settings_slot_capacity_check;
alter table public.shop_settings add constraint shop_settings_slot_capacity_check check (slot_capacity between 1 and 500);

-- ---------- 2. Tracking codes ----------
-- No 0/O/1/I to avoid confusion when read aloud.
create or replace function public.generate_tracking_code()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := 'SC-' || (
      select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
      from generate_series(1, 6)
    );
    exit when not exists (select 1 from public.orders where tracking_code = code);
  end loop;
  return code;
end;
$$;

alter table public.orders add column if not exists tracking_code text;
update public.orders set tracking_code = public.generate_tracking_code() where tracking_code is null;
alter table public.orders alter column tracking_code set not null;
alter table public.orders alter column tracking_code set default public.generate_tracking_code();

create unique index if not exists orders_tracking_code_key on public.orders (tracking_code);

-- ---------- 3. Realtime ----------
-- RLS still applies: admin receives every change, a customer receives only their own orders.
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception
  when duplicate_object then null;  -- already published
  when undefined_object then null;  -- publication missing (local Postgres); Supabase always has it
end $$;

-- ---------- 4. place_order: returns the new order id and tracking code ----------
drop function if exists public.place_order(text, text, text, date, text, text, jsonb, text, text, text);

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
  v_total    integer := 0;
  v_items    jsonb   := '[]'::jsonb;
  v_booked   integer;
  v_row      record;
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

  -- custom cake: no stock, no slot; the baker sets the price later
  if p_type = 'custom' then
    if p_flavor = '' or p_size = '' then
      raise exception 'Choose a cake flavor and size.';
    end if;
    insert into public.orders (user_id, type, email, customer_name, phone, flavor, size, message,
                               pickup_date, pickup_time, items, total, status)
    values (auth.uid(), 'custom', coalesce(p_email, ''), btrim(p_customer_name), p_phone, p_flavor, p_size,
            coalesce(p_message, ''), p_pickup_date, '', '[]'::jsonb, 0, 'Pending')
    returning id, tracking_code into v_row;
    return jsonb_build_object('id', v_row.id, 'tracking_code', v_row.tracking_code);
  end if;

  -- regular cart order
  if p_pickup_time <> all (v_slots) then
    raise exception 'Choose a valid pickup time slot.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your cart is empty.';
  end if;

  -- slot capacity; the advisory lock makes two simultaneous orders for the last place wait for each other
  perform pg_advisory_xact_lock(hashtext('slot:' || p_pickup_date::text || '|' || p_pickup_time));
  select count(*) into v_booked from public.orders
    where type = 'cart' and pickup_date = p_pickup_date and pickup_time = p_pickup_time;
  if v_booked >= v_settings.slot_capacity then
    raise exception 'That pickup slot is full. Please choose another time.';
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
  returning id, tracking_code into v_row;

  return jsonb_build_object('id', v_row.id, 'tracking_code', v_row.tracking_code);
end;
$$;

revoke all on function public.place_order(text, text, text, date, text, text, jsonb, text, text, text) from public;
grant execute on function public.place_order(text, text, text, date, text, text, jsonb, text, text, text) to anon, authenticated;

-- ---------- 5. Slot availability (public, counts only, no customer data) ----------
create or replace function public.slot_availability(p_date date)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(s.slot, greatest(cap.capacity - coalesce(b.booked, 0), 0)), '{}'::jsonb)
  from unnest(array['10am – 12pm', '12pm – 2pm', '2pm – 4pm', '4pm – 6pm']) as s(slot)
  cross join (select slot_capacity as capacity from public.shop_settings where id = 1) cap
  left join (
    select pickup_time, count(*) as booked
    from public.orders
    where type = 'cart' and pickup_date = p_date
    group by pickup_time
  ) b on b.pickup_time = s.slot;
$$;

-- ---------- 6. Guest order tracking: needs the code AND the phone used for the order ----------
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
    'tracking_code', o.tracking_code,
    'status',        o.status,
    'type',          o.type,
    'customer_name', o.customer_name,
    'pickup_date',   o.pickup_date,
    'pickup_time',   o.pickup_time,
    'total',         o.total,
    'items',         o.items,
    'flavor',        o.flavor,
    'size',          o.size,
    'created_at',    o.created_at
  );
end;
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;
revoke all on function public.slot_availability(date) from public;
grant execute on function public.slot_availability(date) to anon, authenticated;

-- =====================================================================
-- Change slot capacity (orders per slot):
--   update public.shop_settings set slot_capacity = 10 where id = 1;
-- =====================================================================
