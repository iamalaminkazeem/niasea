-- NIASEA schema. One central catalogue; market-specific prices and availability.
-- Money is stored in minor units (kobo, cents, pence) as integers.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------- Enums ----------
create type app_role as enum ('customer', 'staff', 'admin');
create type product_status as enum ('draft', 'scheduled', 'published', 'archived');
create type stock_status as enum ('in_stock', 'out_of_stock', 'preorder');
create type payment_status as enum
  ('pending','processing','paid','failed','cancelled','partially_refunded','refunded');
-- Deliberately no cash/pay-on-delivery provider.
create type payment_provider as enum ('paystack','flutterwave','stripe','paypal');
create type order_status as enum
  ('awaiting_payment','paid','processing','supplier_processing','shipped',
   'out_for_delivery','delivered','cancelled','return_requested','refunded');
create type return_status as enum ('requested','approved','rejected','received','refunded');

-- ---------- Helpers ----------
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- Markets & currencies ----------
create table currencies (
  code text primary key check (code ~ '^[A-Z]{3}$'),
  symbol text not null,
  minor_unit_digits int not null default 2
);

create table markets (
  code text primary key check (code in ('NG','US','GB')),
  name text not null,
  currency_code text not null references currencies(code),
  is_active boolean not null default true,
  tax_rate_bps int not null default 0 check (tax_rate_bps >= 0),
  tax_inclusive boolean not null default true
);

insert into currencies (code, symbol) values ('NGN','₦'),('USD','$'),('GBP','£');
insert into markets (code, name, currency_code) values
  ('NG','Nigeria','NGN'),('US','United States','USD'),('GB','United Kingdom','GBP');

-- ---------- Profiles & roles ----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role app_role not null default 'customer',
  preferred_market text references markets(code),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated before update on profiles
  for each row execute function set_updated_at();

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('admin','staff'));
$$;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Block users from promoting themselves.
create or replace function protect_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not is_admin() then
    raise exception 'role change not permitted';
  end if;
  return new;
end $$;
create trigger trg_protect_role before update on profiles
  for each row execute function protect_role();

-- ---------- Categories ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  image_url text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on categories(parent_id);

insert into categories (name, slug, sort_order) values
 ('Women''s Clothing','womens-clothing',1),('Men''s Clothing','mens-clothing',2),
 ('Children''s Clothing','childrens-clothing',3),('Men''s Shoes','mens-shoes',4),
 ('Women''s Shoes','womens-shoes',5),('Children''s Shoes','childrens-shoes',6),
 ('Bags and Accessories','bags-and-accessories',7),('Watches and Jewellery','watches-and-jewellery',8),
 ('Sportswear and Sneakers','sportswear-and-sneakers',9),('Formal and Office Wear','formal-and-office-wear',10),
 ('Luxury Fashion','luxury-fashion',11),('Affordable Everyday Fashion','affordable-everyday-fashion',12),
 ('Baby Clothing and Accessories','baby-clothing-and-accessories',13),
 ('Intimates and Sleepwear','intimates-and-sleepwear',14),('Outerwear','outerwear',15);

-- ---------- Suppliers ----------
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text,
  contact_name text,
  email text,
  phone text,
  website text,
  platform text,
  product_categories text[] not null default '{}',
  wholesale_notes text,
  moq int,
  dropshipping_available boolean not null default false,
  warehouse_location text,
  shipping_destinations text[] not null default '{}',  -- market codes it can actually serve
  delivery_estimate text,
  returns_policy text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending','verified','rejected')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_suppliers_updated before update on suppliers
  for each row execute function set_updated_at();

-- ---------- Products ----------
create table products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  slug text not null unique,
  name text not null,
  short_description text,
  description text,
  category_id uuid references categories(id) on delete set null,
  subcategory_id uuid references categories(id) on delete set null,
  gender text check (gender in ('women','men','unisex','girls','boys','baby')),
  age_group text check (age_group in ('adult','teen','child','baby')),
  brand text,
  tags text[] not null default '{}',
  status product_status not null default 'draft',
  published_at timestamptz,
  scheduled_publish_at timestamptz,
  weight_grams int check (weight_grams >= 0),
  length_mm int, width_mm int, height_mm int,
  shipping_origin text,
  shipping_restrictions text,
  processing_days int check (processing_days >= 0),
  preferred_supplier_id uuid references suppliers(id) on delete set null,
  featured boolean not null default false,
  search tsvector,  -- kept up to date by trigger below
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on products using gin (search);
create index on products using gin (name gin_trgm_ops);
create index on products (status, published_at desc);
create index on products (category_id);
create trigger trg_products_updated before update on products
  for each row execute function set_updated_at();

create or replace function products_search_update() returns trigger language plpgsql as $$
begin
  new.search :=
    setweight(to_tsvector('simple', coalesce(new.name,'')), 'A') ||
    setweight(to_tsvector('simple', coalesce(array_to_string(new.tags,' '),'')), 'B') ||
    setweight(to_tsvector('simple', coalesce(new.short_description,'') || ' ' || coalesce(new.description,'')), 'C');
  return new;
end $$;
create trigger trg_products_search before insert or update on products
  for each row execute function products_search_update();

create table product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  sku text not null unique,
  size text,
  colour text,
  style text,
  material text,
  attributes jsonb not null default '{}',
  track_inventory boolean not null default true,
  stock_qty int not null default 0 check (stock_qty >= 0),
  low_stock_threshold int not null default 3 check (low_stock_threshold >= 0),
  stock_status stock_status not null default 'in_stock',
  preorder_enabled boolean not null default false,   -- preorder only when explicitly enabled
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (stock_status <> 'preorder' or preorder_enabled)
);
create index on product_variants(product_id);
create trigger trg_variants_updated before update on product_variants
  for each row execute function set_updated_at();

create table product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  storage_path text not null,        -- private original path; never exposed publicly
  display_url text,                  -- optimised/watermarked delivery URL
  alt_text text,
  sort_order int not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);
create index on product_images(product_id, sort_order);
create unique index one_featured_image on product_images(product_id) where is_featured;

-- Prices: product-level (variant_id null) or variant override. Entered manually per market.
create table market_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  variant_id uuid references product_variants(id) on delete cascade,
  market_code text not null references markets(code),
  price_minor bigint not null check (price_minor >= 0),
  compare_at_minor bigint check (compare_at_minor is null or compare_at_minor >= price_minor),
  updated_at timestamptz not null default now()
);
create unique index market_prices_uq on market_prices
  (product_id, coalesce(variant_id,'00000000-0000-0000-0000-000000000000'), market_code);

create table market_availability (
  product_id uuid not null references products(id) on delete cascade,
  market_code text not null references markets(code),
  is_available boolean not null default false,  -- must be enabled explicitly per market
  primary key (product_id, market_code)
);

create table supplier_products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  supplier_sku text,
  cost_minor bigint,
  cost_currency text references currencies(code),
  is_preferred boolean not null default false,
  unique (supplier_id, product_id)
);
create unique index one_preferred_supplier on supplier_products(product_id) where is_preferred;

-- ---------- Collections ----------
create table collections (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  banner_url text,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table collection_products (
  collection_id uuid references collections(id) on delete cascade,
  product_id uuid references products(id) on delete cascade,
  sort_order int not null default 0,
  primary key (collection_id, product_id)
);

-- ---------- Addresses ----------
create table addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text,
  full_name text not null,
  phone text,
  line1 text not null,
  line2 text,
  city text not null,
  region text,
  postal_code text,
  country_code text not null check (country_code in ('NG','US','GB')),
  is_default boolean not null default false
);
create index on addresses(user_id);

-- ---------- Coupons ----------
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  percent_off int check (percent_off between 1 and 100),
  amount_off_minor bigint check (amount_off_minor > 0),
  currency_code text references currencies(code),
  market_code text references markets(code),
  min_subtotal_minor bigint,
  starts_at timestamptz,
  expires_at timestamptz,
  max_redemptions int,
  redemption_count int not null default 0,
  is_active boolean not null default true,
  check ((percent_off is not null) <> (amount_off_minor is not null)),
  check (amount_off_minor is null or currency_code is not null)
);

-- ---------- Carts ----------
create table carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  session_token_hash text unique,       -- guest carts
  market_code text not null references markets(code),
  coupon_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or session_token_hash is not null)
);
create unique index one_cart_per_user on carts(user_id) where user_id is not null;
create table cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references carts(id) on delete cascade,
  variant_id uuid not null references product_variants(id) on delete cascade,
  quantity int not null check (quantity > 0 and quantity <= 99),
  unique (cart_id, variant_id)
);

-- ---------- Orders ----------
create sequence order_number_seq start 10001;

create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('NIA-' || nextval('order_number_seq')),
  user_id uuid references auth.users(id) on delete set null,
  guest_email text,
  guest_access_token_hash text,         -- secure order-status link for guests
  email text not null,
  phone text,
  market_code text not null references markets(code),
  currency_code text not null references currencies(code),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  shipping_minor bigint not null default 0 check (shipping_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  coupon_code text,
  shipping_address jsonb not null,
  shipping_method text,
  payment_status payment_status not null default 'pending',
  status order_status not null default 'awaiting_payment',
  assigned_supplier_id uuid references suppliers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Core rule: nothing enters fulfilment unless payment is verified.
  constraint fulfilment_requires_payment check (
    status not in ('paid','processing','supplier_processing','shipped','out_for_delivery','delivered')
    or payment_status in ('paid','partially_refunded')
  ),
  constraint user_or_guest check (user_id is not null or guest_email is not null)
);
create index on orders(user_id);
create index on orders(status, created_at desc);
create trigger trg_orders_updated before update on orders
  for each row execute function set_updated_at();

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  variant_id uuid references product_variants(id) on delete set null,
  -- snapshots so history survives catalogue edits
  product_name text not null,
  variant_label text,
  sku text not null,
  image_url text,
  quantity int not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  supplier_id uuid references suppliers(id) on delete set null
);
create index on order_items(order_id);

-- ---------- Payments ----------
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete restrict,
  provider payment_provider not null,
  reference text not null unique,           -- generated server-side
  provider_transaction_id text,
  amount_minor bigint not null check (amount_minor > 0),
  currency_code text not null references currencies(code),
  status payment_status not null default 'pending',
  refunded_minor bigint not null default 0 check (refunded_minor >= 0),
  verified_at timestamptz,
  failure_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (refunded_minor <= amount_minor)
);
create index on payments(order_id);
-- Duplicate-payment prevention: only one successful payment per order.
create unique index one_paid_payment_per_order on payments(order_id) where status = 'paid';
create unique index provider_txn_uq on payments(provider, provider_transaction_id)
  where provider_transaction_id is not null;
create trigger trg_payments_updated before update on payments
  for each row execute function set_updated_at();

-- Webhook idempotency: each provider event processed once.
create table payment_events (
  id uuid primary key default gen_random_uuid(),
  provider payment_provider not null,
  event_id text not null,
  reference text,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- Atomically mark an order paid after server-side verification (service role only).
create or replace function mark_payment_paid(
  p_reference text, p_provider_txn text, p_amount_minor bigint, p_currency text
) returns void language plpgsql security definer set search_path = public as $$
declare pay payments%rowtype; ord orders%rowtype;
begin
  select * into pay from payments where reference = p_reference for update;
  if not found then raise exception 'unknown payment reference'; end if;
  if pay.status = 'paid' then return; end if;                 -- idempotent
  select * into ord from orders where id = pay.order_id for update;
  if pay.amount_minor <> p_amount_minor or pay.currency_code <> p_currency
     or ord.total_minor <> p_amount_minor or ord.currency_code <> p_currency then
    update payments set status = 'failed', failure_reason = 'amount or currency mismatch'
      where id = pay.id;
    raise exception 'payment amount mismatch';
  end if;
  update payments set status = 'paid', provider_transaction_id = p_provider_txn,
    verified_at = now() where id = pay.id;
  update orders set payment_status = 'paid', status = 'paid' where id = ord.id;
end $$;
revoke all on function mark_payment_paid(text,text,bigint,text) from public, anon, authenticated;

-- ---------- Shipments, returns ----------
create table shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete set null,
  carrier text,
  tracking_number text,
  tracking_url text,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);
create index on shipments(order_id);

create table returns (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  order_item_id uuid references order_items(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  reason text not null,
  status return_status not null default 'requested',
  admin_notes text,
  created_at timestamptz not null default now()
);

-- ---------- Wishlists ----------
create table wishlists (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- ---------- Site content (hero, announcement, banners) ----------
create table site_content (
  key text primary key,               -- e.g. 'hero', 'announcement_bar'
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table newsletter_subscribers (
  email text primary key,
  market_code text references markets(code),
  created_at timestamptz not null default now()
);

-- ---------- Audit log ----------
create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create or replace function audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs (actor_id, action, table_name, record_id, old_data, new_data)
  values (auth.uid(), tg_op, tg_table_name,
    coalesce((case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'id',''),
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return null;
end $$;

create trigger audit_products after insert or update or delete on products
  for each row execute function audit_row();
create trigger audit_market_prices after insert or update or delete on market_prices
  for each row execute function audit_row();
create trigger audit_orders after update or delete on orders
  for each row execute function audit_row();
create trigger audit_payments after insert or update or delete on payments
  for each row execute function audit_row();
create trigger audit_suppliers after insert or update or delete on suppliers
  for each row execute function audit_row();