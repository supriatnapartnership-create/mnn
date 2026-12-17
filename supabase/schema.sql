-- PT Mitra Niaga Nusantara (MNN): complete Supabase install.
-- Run this entire file in the Supabase SQL Editor as postgres.
-- Includes catalog, news, admins, product review, limits, RLS and storage.
-- Re-running preserves rows and refreshes the named policies/functions.
-- For an existing catalog install, migrations/002_product_submissions.sql
-- provides just the product-submission upgrade. See supabase/README.md.
begin;

create table if not exists public.mnn_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.mnn_products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,120}$'),
  title text not null check (length(title) between 3 and 80),
  title_en text not null default '' check (length(title_en) <= 80),
  brand text not null check (length(brand) between 2 and 100),
  category text not null check (category in ('F&B', 'Fashion', 'Kerajinan')),
  buyer_needs text[] not null default '{}',
  price integer not null default 0 check (price between 0 and 999999999),
  show_price boolean not null default true,
  show_producer boolean not null default false,
  description text not null default '' check (length(description) <= 1500),
  description_en text not null default '' check (length(description_en) <= 1500),
  packaging text not null default '' check (length(packaging) <= 160),
  dimensions text not null default '' check (length(dimensions) <= 160),
  moq text not null default '' check (length(moq) <= 120),
  whatsapp text not null default '' check (whatsapp = '' or whatsapp ~ '^628[0-9]{7,11}$'),
  location text not null default '' check (length(location) <= 120),
  images text[] not null default '{}' check (cardinality(images) <= 4 and array_position(images, null) is null),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  check (status <> 'published' or (cardinality(images) > 0 and length(description) >= 10))
);

create index if not exists mnn_products_published_created on public.mnn_products(created_at desc) where status = 'published';

create table if not exists public.mnn_news (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,140}$'),
  title text not null check (length(title) between 4 and 120),
  title_en text not null default '' check (length(title_en) <= 120),
  category text not null check (category in ('Aktivitas', 'Cerita Mitra', 'Wawasan')),
  excerpt text not null default '' check (length(excerpt) <= 280),
  excerpt_en text not null default '' check (length(excerpt_en) <= 280),
  content text not null default '' check (length(content) <= 8000),
  content_en text not null default '' check (length(content_en) <= 8000),
  cover_image text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (status <> 'published' or (length(excerpt) >= 10 and length(content) >= 30))
);

create index if not exists mnn_news_published on public.mnn_news(published_at desc) where status = 'published';

alter table public.mnn_admins enable row level security;
alter table public.mnn_products enable row level security;
alter table public.mnn_news enable row level security;

revoke all on public.mnn_admins from public, anon, authenticated;
revoke all on public.mnn_products from public, anon, authenticated;
revoke all on public.mnn_news from public, anon, authenticated;

grant select on public.mnn_admins to authenticated;
grant select on public.mnn_products to anon;
grant select, insert, update on public.mnn_products to authenticated;
grant select on public.mnn_news to anon;
grant select, insert, update on public.mnn_news to authenticated;

drop policy if exists mnn_admin_reads_own_membership on public.mnn_admins;
create policy mnn_admin_reads_own_membership on public.mnn_admins
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists mnn_public_reads_published_products on public.mnn_products;
create policy mnn_public_reads_published_products on public.mnn_products
for select to anon, authenticated using (status = 'published');

drop policy if exists mnn_admin_manages_products on public.mnn_products;
create policy mnn_admin_manages_products on public.mnn_products
for all to authenticated
using (exists (select 1 from public.mnn_admins where user_id = (select auth.uid())))
with check (exists (select 1 from public.mnn_admins where user_id = (select auth.uid())));

drop policy if exists mnn_public_reads_published_news on public.mnn_news;
create policy mnn_public_reads_published_news on public.mnn_news
for select to anon, authenticated using (status = 'published');

drop policy if exists mnn_admin_manages_news on public.mnn_news;
create policy mnn_admin_manages_news on public.mnn_news
for all to authenticated
using (exists (select 1 from public.mnn_admins where user_id = (select auth.uid())))
with check (exists (select 1 from public.mnn_admins where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mnn-products', 'mnn-products', true, 3145728, array['image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists mnn_admin_manages_images on storage.objects;
create policy mnn_admin_manages_images on storage.objects
for all to authenticated
using (bucket_id = 'mnn-products' and exists (select 1 from public.mnn_admins where user_id = (select auth.uid())))
with check (bucket_id = 'mnn-products' and exists (select 1 from public.mnn_admins where user_id = (select auth.uid())));

drop policy if exists mnn_storage_anon_guard on storage.objects;
create policy mnn_storage_anon_guard on storage.objects
as restrictive for all to anon
using (bucket_id <> 'mnn-products')
with check (bucket_id <> 'mnn-products');

drop policy if exists mnn_storage_authenticated_guard on storage.objects;
create policy mnn_storage_authenticated_guard on storage.objects
as restrictive for all to authenticated
using (bucket_id <> 'mnn-products' or exists (select 1 from public.mnn_admins where user_id = (select auth.uid())))
with check (bucket_id <> 'mnn-products' or exists (select 1 from public.mnn_admins where user_id = (select auth.uid())));


-- BEGIN PRODUCT SUBMISSIONS (same definitions as migration 002)
create table if not exists public.mnn_product_submissions (
  id uuid primary key,
  contact_name text not null check (length(contact_name) between 2 and 100),
  contact_email text not null default '' check (length(contact_email) <= 254),
  contact_phone text not null check (contact_phone ~ '^628[0-9]{7,11}$'),
  product_data jsonb not null check (jsonb_typeof(product_data) = 'object' and product_data ? 'status' and product_data->>'status' = 'draft'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text not null default '' check (length(review_note) <= 600),
  product_id uuid unique references public.mnn_products(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check ((status = 'pending' and product_id is null and reviewed_at is null)
    or (status = 'approved' and product_id is not null and product_id = id and reviewed_at is not null)
    or (status = 'rejected' and product_id is null and reviewed_at is not null and length(review_note) >= 10))
);
create index if not exists mnn_submissions_pending on public.mnn_product_submissions(created_at desc) where status = 'pending';
alter table public.mnn_product_submissions enable row level security;
revoke all on public.mnn_product_submissions from public, anon, authenticated;
grant select on public.mnn_product_submissions to authenticated;
grant all on public.mnn_product_submissions to service_role;
drop policy if exists mnn_admin_reads_submissions on public.mnn_product_submissions;
create policy mnn_admin_reads_submissions on public.mnn_product_submissions for select to authenticated
using (exists (select 1 from public.mnn_admins where user_id = (select auth.uid())));

create table if not exists public.mnn_submission_limits (key text primary key, window_number bigint not null, hits integer not null);
alter table public.mnn_submission_limits enable row level security;
revoke all on public.mnn_submission_limits from public, anon, authenticated;
grant all on public.mnn_submission_limits to service_role;

create or replace function public.mnn_consume_submission_limit(p_key text, p_maximum integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare current_window bigint := floor(extract(epoch from now()) / 3600); current_hits integer;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or p_maximum is null or p_maximum not between 1 and 10 then raise exception 'Invalid limit'; end if;
  delete from public.mnn_submission_limits where window_number < current_window - 1;
  insert into public.mnn_submission_limits as limits(key, window_number, hits) values (p_key, current_window, 1)
  on conflict(key) do update set window_number = excluded.window_number, hits = case when limits.window_number = excluded.window_number then limits.hits + 1 else 1 end
  returning hits into current_hits;
  return current_hits <= p_maximum;
end;
$$;
revoke all on function public.mnn_consume_submission_limit(text, integer) from public, anon, authenticated;
grant execute on function public.mnn_consume_submission_limit(text, integer) to service_role;

create or replace function public.mnn_review_submission(p_id uuid, p_decision text, p_note text, p_images text[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare entry public.mnn_product_submissions%rowtype; draft jsonb; base text; image_index integer;
begin
  if not exists (select 1 from public.mnn_admins where user_id = (select auth.uid())) then raise exception 'Admin access required'; end if;
  if p_decision is null or p_decision not in ('approved','rejected') or p_note is null or length(p_note) > 600 then raise exception 'Invalid review'; end if;
  select * into entry from public.mnn_product_submissions where id = p_id for update;
  if not found then raise exception 'Submission not found'; end if;
  if entry.status = 'approved' and p_decision = 'approved' then return entry.product_id; end if;
  if entry.status <> 'pending' then raise exception 'Submission already reviewed'; end if;
  if p_decision = 'rejected' then
    if length(trim(p_note)) < 10 then raise exception 'Rejection reason required'; end if;
    update public.mnn_product_submissions set status = 'rejected', review_note = trim(p_note), reviewed_at = now() where id = p_id;
    return null;
  end if;
  if coalesce(cardinality(p_images),0) not between 1 and 4 or cardinality(p_images) <> jsonb_array_length(entry.product_data->'images') then raise exception 'Invalid photos'; end if;
  for image_index in 1..cardinality(p_images) loop
    if p_images[image_index] is null or p_images[image_index] !~ '^https://[^/]+/storage/v1/object/public/mnn-products/[a-f0-9-]{36}\.webp$'
      or regexp_replace(p_images[image_index], '^.*/', '') <> regexp_replace(entry.product_data->'images'->>(image_index-1), '^.*/', '') then raise exception 'Invalid photo reference'; end if;
  end loop;
  base := trim(both '-' from regexp_replace(lower(entry.product_data->>'title'), '[^a-z0-9]+', '-', 'g'));
  if base = '' then base := 'produk'; end if;
  draft := entry.product_data || jsonb_build_object('id', entry.id, 'slug', left(base,90) || '-' || left(entry.id::text,8), 'status','draft', 'images',to_jsonb(p_images),'whatsapp','6285111363051','created_at',entry.created_at);
  insert into public.mnn_products select (jsonb_populate_record(null::public.mnn_products, draft)).*;
  update public.mnn_product_submissions set status = 'approved', review_note = trim(p_note), product_id = entry.id, reviewed_at = now() where id = p_id;
  return entry.id;
end;
$$;
revoke all on function public.mnn_review_submission(uuid,text,text,text[]) from public, anon;
grant execute on function public.mnn_review_submission(uuid,text,text,text[]) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('mnn-submissions','mnn-submissions',false,3145728,array['image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
-- No anon or authenticated object access. The app checks admin access before serving photos.
drop policy if exists mnn_submission_storage_private on storage.objects;
create policy mnn_submission_storage_private on storage.objects as restrictive for all to anon,authenticated
using (bucket_id <> 'mnn-submissions') with check (bucket_id <> 'mnn-submissions');
-- END PRODUCT SUBMISSIONS

commit;
