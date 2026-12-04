-- Update for databases created before December 2026.
-- Run it once: Supabase dashboard → SQL Editor → New query → paste → Run.
-- It only adds columns. It deletes nothing and is safe to run again.

-- Your own HTML page for a product (empty = use the normal product page).
alter table public.products add column if not exists custom_html text not null default '';

-- "Key details" lines such as "Material: Solid oak".
alter table public.products add column if not exists specs text[] not null default '{}';

-- Ticked products appear in "Featured picks" on the homepage.
alter table public.products add column if not exists featured boolean not null default false;
