-- Needed for order emails (safe to run even if already done)
alter table orders add column if not exists confirmation_sent_at timestamptz;

-- Info pages and contact messages
create table if not exists pages (
  slug text primary key,
  title text not null,
  body text not null,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table pages enable row level security;
create policy "public read published pages" on pages for select using (is_published or is_admin());
create policy "admin write pages" on pages for all using (is_admin()) with check (is_admin());

create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_email_idx on contact_messages (email, created_at desc);
alter table contact_messages enable row level security;
create policy "admin read contact messages" on contact_messages for select using (is_admin());