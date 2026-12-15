-- =====================================================================
-- Sugar Cloud v13b: NayaPay (Fatima Qureshi) manual payment, replacing JazzCash
-- Run AFTER migration_v12.sql, once, in Supabase SQL Editor. Safe to re-run.
-- =====================================================================

-- Allow the new method. Old JazzCash rows (if any) stay valid.
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('cod', 'easypaisa', 'nayapay', 'jazzcash'));

-- place_order now accepts NayaPay (same function as v11, only the accepted list changed).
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
  if p_payment_method not in ('cod', 'easypaisa', 'nayapay') then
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

grant execute on function public.place_order(text, text, text, date, text, text, jsonb, text, text, text, text, text, text, text) to anon, authenticated;
