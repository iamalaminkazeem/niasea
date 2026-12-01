-- NIASEA row-level security. Service role (server-side only) bypasses RLS.

alter table profiles enable row level security;
alter table categories enable row level security;
alter table suppliers enable row level security;
alter table products enable row level security;
alter table product_variants enable row level security;
alter table product_images enable row level security;
alter table market_prices enable row level security;
alter table market_availability enable row level security;
alter table supplier_products enable row level security;
alter table collections enable row level security;
alter table collection_products enable row level security;
alter table addresses enable row level security;
alter table coupons enable row level security;
alter table carts enable row level security;
alter table cart_items enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table payments enable row level security;
alter table payment_events enable row level security;
alter table shipments enable row level security;
alter table returns enable row level security;
alter table wishlists enable row level security;
alter table site_content enable row level security;
alter table newsletter_subscribers enable row level security;
alter table audit_logs enable row level security;
alter table currencies enable row level security;
alter table markets enable row level security;

-- Reference data: public read, admin write
create policy "public read currencies" on currencies for select using (true);
create policy "public read markets" on markets for select using (true);
create policy "admin write markets" on markets for all using (is_admin()) with check (is_admin());

-- Profiles
create policy "own profile read" on profiles for select using (id = auth.uid() or is_admin());
create policy "own profile update" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin manage profiles" on profiles for all using (is_admin()) with check (is_admin());

-- Categories
create policy "public read active categories" on categories for select using (is_active or is_admin());
create policy "admin write categories" on categories for all using (is_admin()) with check (is_admin());

-- Suppliers & supplier_products: private to admins
create policy "admin only suppliers" on suppliers for all using (is_admin()) with check (is_admin());
create policy "admin only supplier_products" on supplier_products for all using (is_admin()) with check (is_admin());

-- Products: public sees published only
create policy "public read published products" on products for select
  using ((status = 'published' and (published_at is null or published_at <= now())) or is_admin());
create policy "admin write products" on products for all using (is_admin()) with check (is_admin());

create policy "public read variants of published" on product_variants for select
  using (is_admin() or exists (select 1 from products p where p.id = product_id
    and p.status = 'published' and (p.published_at is null or p.published_at <= now())));
create policy "admin write variants" on product_variants for all using (is_admin()) with check (is_admin());

create policy "public read images of published" on product_images for select
  using (is_admin() or exists (select 1 from products p where p.id = product_id
    and p.status = 'published' and (p.published_at is null or p.published_at <= now())));
create policy "admin write images" on product_images for all using (is_admin()) with check (is_admin());

create policy "public read prices of published" on market_prices for select
  using (is_admin() or exists (select 1 from products p where p.id = product_id
    and p.status = 'published' and (p.published_at is null or p.published_at <= now())));
create policy "admin write prices" on market_prices for all using (is_admin()) with check (is_admin());

create policy "public read availability" on market_availability for select
  using (is_admin() or exists (select 1 from products p where p.id = product_id and p.status = 'published'));
create policy "admin write availability" on market_availability for all using (is_admin()) with check (is_admin());

-- Collections
create policy "public read published collections" on collections for select using (is_published or is_admin());
create policy "admin write collections" on collections for all using (is_admin()) with check (is_admin());
create policy "public read collection products" on collection_products for select
  using (is_admin() or exists (select 1 from collections c where c.id = collection_id and c.is_published));
create policy "admin write collection products" on collection_products for all using (is_admin()) with check (is_admin());

-- Addresses, wishlists: owner only
create policy "own addresses" on addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin read addresses" on addresses for select using (is_admin());
create policy "own wishlist" on wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Coupons: admin only (validated server-side)
create policy "admin only coupons" on coupons for all using (is_admin()) with check (is_admin());

-- Carts: signed-in owner; guest carts are handled server-side via service role
create policy "own cart" on carts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own cart items" on cart_items for all
  using (exists (select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from carts c where c.id = cart_id and c.user_id = auth.uid()));

-- Orders: customers read their own; all writes happen server-side (service role) or by admins
create policy "own orders read" on orders for select using (user_id = auth.uid() or is_admin());
create policy "admin update orders" on orders for update using (is_admin()) with check (is_admin());
create policy "own order items read" on order_items for select
  using (is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));

-- Payments: customers read their own; no client writes. Only mark_payment_paid() sets 'paid'.
create policy "own payments read" on payments for select
  using (is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "admin only payment events" on payment_events for select using (is_admin());

-- Shipments, returns
create policy "own shipments read" on shipments for select
  using (is_admin() or exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "admin write shipments" on shipments for all using (is_admin()) with check (is_admin());
create policy "own returns read" on returns for select using (user_id = auth.uid() or is_admin());
create policy "own returns create" on returns for insert
  with check (user_id = auth.uid() and exists (select 1 from orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "admin write returns" on returns for update using (is_admin()) with check (is_admin());

-- Site content: public read, admin write
create policy "public read site content" on site_content for select using (true);
create policy "admin write site content" on site_content for all using (is_admin()) with check (is_admin());

-- Newsletter: anyone can subscribe; only admins read
create policy "anyone subscribe" on newsletter_subscribers for insert with check (true);
create policy "admin read subscribers" on newsletter_subscribers for select using (is_admin());

-- Audit logs: admin read only; written by triggers
create policy "admin read audit" on audit_logs for select using (is_admin());

-- Storage: originals bucket is private; admins only.
insert into storage.buckets (id, name, public) values ('product-originals','product-originals', false)
  on conflict (id) do nothing;
create policy "admin manage originals" on storage.objects for all
  using (bucket_id = 'product-originals' and is_admin())
  with check (bucket_id = 'product-originals' and is_admin());
