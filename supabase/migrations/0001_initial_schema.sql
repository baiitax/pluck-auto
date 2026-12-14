-- Pluck Automobile — schema migration 0001
-- Initial entities for the Phase 01 storefront.
-- UUID primary keys, timestamps, slugs, publication status, source provenance,
-- image permission status and fitment verification status are all included.

create extension if not exists "pgcrypto";

-- ── Reference data ──────────────────────────────────────────────────────────

create table if not exists product_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists product_brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vehicle_makes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  priority boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists vehicle_models (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  make_id uuid not null references vehicle_makes(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (make_id, slug)
);

create table if not exists vehicle_variants (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  model_id uuid not null references vehicle_models(id) on delete cascade,
  model_year text,
  engine text,
  engine_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (model_id, slug)
);

-- ── Canonical catalogue ─────────────────────────────────────────────────────

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  supplier_name text not null,
  part_number text,
  brand_id uuid references product_brands(id) on delete set null,
  category_id uuid references product_categories(id) on delete set null,
  description text not null default '',
  specs jsonb not null default '[]'::jsonb,
  price_ngn numeric(12,2),
  price_status text not null default 'unavailable'
    check (price_status in ('verified','unverified','unavailable')),
  availability text not null default 'unknown'
    check (availability in ('in_stock','low_stock','on_request','out_of_stock','unknown')),
  fulfilment_estimate text,
  quality_classification text,
  warranty text,
  publication_status text not null default 'awaiting_verification'
    check (publication_status in ('draft','published','awaiting_verification')),
  verification_note text,
  image_permission_status text not null default 'pending'
    check (image_permission_status in ('cleared','licensed','placeholder','pending')),
  source_provenance text not null default '',
  source_supplier_id uuid references suppliers(id) on delete set null,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_slug_idx on products(slug);
create index if not exists products_part_number_idx on products(part_number);
create index if not exists products_publication_idx on products(publication_status);

create table if not exists product_identifiers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  type text not null check (type in ('part_number','supplier_sku','manufacturer_id','oem_number')),
  value text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists product_identifiers_value_idx on product_identifiers(value);

create table if not exists product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete cascade,
  kind text not null default 'product' check (kind in ('product','vehicle','placeholder')),
  src text not null,
  original_src text,
  alt text not null,
  width int,
  height int,
  permission_status text not null default 'pending'
    check (permission_status in ('cleared','licensed','placeholder','pending')),
  source text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists product_fitments (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  make_id uuid not null references vehicle_makes(id) on delete cascade,
  model_id uuid references vehicle_models(id) on delete set null,
  years text[] not null default '{}',
  engines text[] not null default '{}',
  verification text not null default 'unverified'
    check (verification in ('verified','approximate','unverified')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists product_fitments_product_idx on product_fitments(product_id);

-- Supplier-side records stay separate from Pluck's canonical catalogue.

create table if not exists supplier_products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id) on delete cascade,
  supplier_sku text not null,
  supplier_product_name text not null,
  supplier_part_number text,
  raw_payload jsonb not null default '{}'::jsonb,
  canonical_product_id uuid references products(id) on delete set null,
  review_status text not null default 'pending'
    check (review_status in ('pending','mapped','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (supplier_id, supplier_sku)
);

create table if not exists supplier_price_history (
  id uuid primary key default gen_random_uuid(),
  supplier_product_id uuid not null references supplier_products(id) on delete cascade,
  price_ngn numeric(12,2) not null,
  currency text not null default 'NGN',
  observed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists inventory_balances (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  quantity int,
  status text not null default 'unknown'
    check (status in ('in_stock','low_stock','on_request','out_of_stock','unknown')),
  observed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Customers ───────────────────────────────────────────────────────────────

create table if not exists customer_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  full_name text,
  phone text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists customer_vehicles (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customer_profiles(id) on delete cascade,
  make text not null,
  model text not null,
  year text,
  engine text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Commerce ────────────────────────────────────────────────────────────────

create table if not exists carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references customer_profiles(id) on delete set null,
  session_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  unit_price_ngn numeric(12,2),
  price_status text not null default 'unavailable',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, product_id)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references customer_profiles(id) on delete set null,
  full_name text not null,
  phone text not null,
  email text not null,
  address text,
  state text,
  city text,
  delivery_option text not null check (delivery_option in ('pickup','delivery')),
  payment_method text not null
    check (payment_method in ('paystack','bank_transfer','confirm_first')),
  status text not null default 'pending_confirmation'
    check (status in ('pending_confirmation','awaiting_availability','confirmed','paid','shipped','delivered','cancelled')),
  subtotal_ngn numeric(12,2) not null default 0,
  total_ngn numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  part_number text,
  quantity int not null check (quantity > 0),
  unit_price_ngn numeric(12,2),
  price_status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists quotes (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  full_name text not null,
  phone text not null,
  email text,
  notes text,
  status text not null default 'open' check (status in ('open','responded','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  part_number text,
  quantity int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Compatibility / part-verification requests submitted by customers.

create table if not exists compatibility_requests (
  id uuid primary key default gen_random_uuid(),
  make text not null,
  model text not null,
  year text,
  engine text,
  part_required text not null,
  existing_part_number text,
  contact_name text not null,
  phone text not null,
  email text,
  notes text,
  photo_url text,
  status text not null default 'new' check (status in ('new','in_review','responded','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Row level security ──────────────────────────────────────────────────────

alter table products enable row level security;
alter table product_categories enable row level security;
alter table product_brands enable row level security;
alter table suppliers enable row level security;
alter table vehicle_makes enable row level security;
alter table vehicle_models enable row level security;
alter table vehicle_variants enable row level security;
alter table product_identifiers enable row level security;
alter table product_media enable row level security;
alter table product_fitments enable row level security;
alter table supplier_products enable row level security;
alter table supplier_price_history enable row level security;
alter table inventory_balances enable row level security;
alter table customer_profiles enable row level security;
alter table customer_vehicles enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table quotes enable row level security;
alter table quote_items enable row level security;
alter table compatibility_requests enable row level security;

-- Public catalogue reads
create policy "catalogue_read" on products for select using (true);
create policy "categories_read" on product_categories for select using (true);
create policy "brands_read" on product_brands for select using (true);
create policy "suppliers_read" on suppliers for select using (true);
create policy "makes_read" on vehicle_makes for select using (true);
create policy "models_read" on vehicle_models for select using (true);
create policy "variants_read" on vehicle_variants for select using (true);
create policy "identifiers_read" on product_identifiers for select using (true);
create policy "media_read" on product_media for select using (true);
create policy "fitments_read" on product_fitments for select using (true);
create policy "inventory_read" on inventory_balances for select using (true);

-- Anyone may submit a compatibility request; only staff (authenticated) read them.
create policy "requests_insert" on compatibility_requests for insert with check (true);
create policy "requests_read_auth" on compatibility_requests for select using (auth.role() = 'authenticated');

-- Orders: insert by anyone at confirmation time, read restricted.
create policy "orders_insert" on orders for insert with check (true);
create policy "orders_read_auth" on orders for select using (auth.role() = 'authenticated');
create policy "order_items_insert" on order_items for insert with check (true);
create policy "order_items_read_auth" on order_items for select using (auth.role() = 'authenticated');

create policy "quotes_insert" on quotes for insert with check (true);
create policy "quotes_read_auth" on quotes for select using (auth.role() = 'authenticated');
create policy "quote_items_insert" on quote_items for insert with check (true);
create policy "quote_items_read_auth" on quote_items for select using (auth.role() = 'authenticated');

create policy "customer_profiles_self_read" on customer_profiles for select
  using (auth.uid() = auth_user_id);
create policy "customer_profiles_self_write" on customer_profiles for insert
  with check (auth.uid() = auth_user_id);
create policy "customer_profiles_self_update" on customer_profiles for update
  using (auth.uid() = auth_user_id);

create policy "customer_vehicles_self" on customer_vehicles for all
  using (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()))
  with check (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()));

create policy "carts_self" on carts for all
  using (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()) or customer_id is null)
  with check (customer_id in (select id from customer_profiles where auth_user_id = auth.uid()) or customer_id is null);

create policy "cart_items_self" on cart_items for all
  using (cart_id in (select id from carts where customer_id in
    (select id from customer_profiles where auth_user_id = auth.uid()) or customer_id is null))
  with check (cart_id in (select id from carts where customer_id in
    (select id from customer_profiles where auth_user_id = auth.uid()) or customer_id is null));

-- Supplier-side tables: no public read/write
create policy "no_public_supplier_products" on supplier_products for select using (false);
create policy "no_public_price_history" on supplier_price_history for select using (false);
