-- Creates the products table.
-- Run it once: Supabase dashboard → SQL Editor → New query → paste → Run.
-- It is safe to run again; it will not delete any products.

create table if not exists public.products (
  id                uuid        primary key default gen_random_uuid(),
  title             text        not null check (char_length(title) between 1 and 150),
  slug              text        not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  short_description text        not null,
  full_description  text        not null,
  pros              text[]      not null default '{}',
  cons              text[]      not null default '{}',
  category          text        not null,
  -- The URL-friendly form of the category ("Home Office" -> "home-office").
  -- The server fills this in for you.
  category_slug     text        not null check (category_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  image_urls        text[]      not null default '{}',
  amazon_url        text        not null check (amazon_url like 'https://%'),
  pinterest_board   text        not null default '',
  created_at        timestamptz not null default now(),
  published         boolean     not null default false
);

-- Your own HTML page for a product (empty = use the normal product page).
alter table public.products add column if not exists custom_html text not null default '';

-- "Key details" lines such as "Material: Solid oak".
alter table public.products add column if not exists specs text[] not null default '{}';

-- Ticked products appear in "Featured picks" on the homepage.
alter table public.products add column if not exists featured boolean not null default false;

-- Indexes keep the homepage and category pages fast.
create index if not exists products_latest_idx
  on public.products (created_at desc) where published;

create index if not exists products_category_idx
  on public.products (category_slug, created_at desc) where published;

-- Security: only your server (using the secret key) may touch this table.
-- Row Level Security is on with no public rules, and the public roles
-- have no permissions at all.
alter table public.products enable row level security;
revoke all on table public.products from anon, authenticated;
grant select, insert, update, delete on table public.products to service_role;
