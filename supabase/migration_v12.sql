-- =====================================================================
-- Sugar Cloud v12: accounts, security, payment screenshots, cake references, ownership transfer
-- Run AFTER migration_delivery.sql (v11), once, in Supabase SQL Editor. Safe to re-run.
-- =====================================================================

-- ---------- 1. Profiles: email, self-service name, locked roles ----------
alter table public.profiles add column if not exists email text not null default '';

update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email = '';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80), coalesce(new.email, ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

-- keep profiles.email in step when the user changes their login email
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.sync_profile_email();

-- the caller's own role (security definer so the policy below can read it without recursion)
create or replace function public.my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

-- users may change only their own display name; the role must stay exactly as it is
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;
drop policy if exists "profiles: self update name" on public.profiles;
create policy "profiles: self update name" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());

-- ---------- 2. Order media: payment screenshot and custom cake references ----------
alter table public.orders add column if not exists payment_proof text;
alter table public.orders add column if not exists reference_images text[] not null default '{}';
alter table public.orders drop constraint if exists orders_reference_images_check;
alter table public.orders add constraint orders_reference_images_check check (cardinality(reference_images) <= 3);

-- Owner attaches a payment screenshot and/or cake references, only while the order is still Pending.
-- Paths must sit in the owner's own folder (<user id>/...), so nobody can attach someone else's file.
create or replace function public.attach_order_media(
  p_order_id bigint,
  p_payment_proof text default null,
  p_references text[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
  prefix text := auth.uid()::text || '/';
  ref text;
begin
  select * into o from public.orders where id = p_order_id and user_id = auth.uid();
  if not found then
    raise exception 'Order not found.';
  end if;
  if o.status <> 'Pending' then
    raise exception 'Files can only be added while the order is pending.';
  end if;
  if p_payment_proof is not null and left(p_payment_proof, char_length(prefix)) <> prefix then
    raise exception 'Invalid payment file.';
  end if;
  if p_references is not null then
    foreach ref in array p_references loop
      if left(ref, char_length(prefix)) <> prefix then
        raise exception 'Invalid reference file.';
      end if;
    end loop;
  end if;

  update public.orders
     set payment_proof     = coalesce(p_payment_proof, payment_proof),
         reference_images  = coalesce(p_references, reference_images)
   where id = p_order_id;

  return jsonb_build_object('id', p_order_id, 'ok', true);
end;
$$;

revoke all on function public.attach_order_media(bigint, text, text[]) from public;
grant execute on function public.attach_order_media(bigint, text, text[]) to authenticated;

-- ---------- 3. Private storage buckets ----------
insert into storage.buckets (id, name, public)
values ('payment-proofs', 'payment-proofs', false), ('cake-references', 'cake-references', false)
on conflict (id) do update set public = false;

-- images only, 5 MB each
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id in ('payment-proofs', 'cake-references');

drop policy if exists "private media: owner uploads" on storage.objects;
create policy "private media: owner uploads" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('payment-proofs', 'cake-references') and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "private media: owner or admin reads" on storage.objects;
create policy "private media: owner or admin reads" on storage.objects
  for select to authenticated
  using (bucket_id in ('payment-proofs', 'cake-references')
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists "private media: admin deletes" on storage.objects;
create policy "private media: admin deletes" on storage.objects
  for delete to authenticated
  using (bucket_id in ('payment-proofs', 'cake-references') and public.is_admin());

-- ---------- 4. Tracking: by tracking code only (phone number no longer asked) ----------
drop function if exists public.track_order(text, text);
drop function if exists public.track_order(text);

create or replace function public.track_order(p_code text)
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
   where tracking_code = upper(btrim(coalesce(p_code, '')));
  if not found then
    raise exception 'No order found for that tracking code.';
  end if;

  -- only what a tracker needs: no name, phone or address
  return jsonb_build_object(
    'tracking_code', o.tracking_code,
    'status',        o.status,
    'type',          o.type,
    'fulfilment',    o.fulfilment,
    'pickup_date',   o.pickup_date,
    'pickup_time',   o.pickup_time,
    'total',         o.total,
    'delivery_fee',  o.delivery_fee,
    'items',         o.items,
    'flavor',        o.flavor,
    'size',          o.size,
    'payment_method', o.payment_method,
    'payment_status', o.payment_status,
    'created_at',    o.created_at
  );
end;
$$;

revoke all on function public.track_order(text) from public;
grant execute on function public.track_order(text) to anon, authenticated;

-- ---------- 5. Ownership transfer: the current admin hands the admin role to another account ----------
create or replace function public.transfer_admin(p_target_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
begin
  if not public.is_admin() then
    raise exception 'Only the current owner can transfer ownership.';
  end if;

  select u.id into v_target from auth.users u where lower(u.email) = lower(btrim(coalesce(p_target_email, '')));
  if v_target is null then
    raise exception 'No account exists with that email. Ask them to sign up first.';
  end if;
  if v_target = auth.uid() then
    raise exception 'That is your own account.';
  end if;

  update public.profiles set role = 'admin' where id = v_target;
  update public.profiles set role = 'customer' where id = auth.uid();

  return jsonb_build_object('new_owner', btrim(p_target_email));
end;
$$;

revoke all on function public.transfer_admin(text) from public;
grant execute on function public.transfer_admin(text) to authenticated;

-- ---------- 6. Payment methods: Cash, and Easypaisa by manual screenshot ----------
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check check (payment_method in ('cod', 'easypaisa', 'jazzcash'));

-- =====================================================================
-- Owner account: Admin → Account → "Transfer ownership" uses transfer_admin().
-- Storefront reads Easypaisa details from the app config (see src/config/payment.js).
-- =====================================================================
