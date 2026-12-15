-- =====================================================================
-- Sugar Cloud v15: customer delivery pin (map location) saved on the order
-- Run AFTER migration_v13b.sql, once, in Supabase SQL Editor. Safe to re-run.
-- =====================================================================

alter table public.orders add column if not exists delivery_lat numeric(9,6);
alter table public.orders add column if not exists delivery_lng numeric(9,6);
alter table public.orders drop constraint if exists orders_delivery_coords_check;
alter table public.orders add constraint orders_delivery_coords_check check (
  (delivery_lat is null and delivery_lng is null)
  or (delivery_lat between -90 and 90 and delivery_lng between -180 and 180)
);

-- The owner pins their delivery location. Only for delivery orders, only while Pending,
-- and only inside Pakistan (a rough box), so the pin is a real delivery point.
create or replace function public.set_delivery_location(p_order_id bigint, p_lat numeric, p_lng numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders where id = p_order_id and user_id = auth.uid();
  if not found then
    raise exception 'Order not found.';
  end if;
  if o.fulfilment <> 'delivery' then
    raise exception 'A location pin is only for delivery orders.';
  end if;
  if o.status <> 'Pending' then
    raise exception 'The location can only be changed while the order is pending.';
  end if;
  if p_lat is null or p_lng is null or p_lat not between 23 and 37 or p_lng not between 60 and 78 then
    raise exception 'The pin must be inside Pakistan.';
  end if;

  update public.orders set delivery_lat = round(p_lat, 6), delivery_lng = round(p_lng, 6) where id = p_order_id;
  return jsonb_build_object('id', p_order_id, 'lat', p_lat, 'lng', p_lng);
end;
$$;

revoke all on function public.set_delivery_location(bigint, numeric, numeric) from public;
grant execute on function public.set_delivery_location(bigint, numeric, numeric) to authenticated;
