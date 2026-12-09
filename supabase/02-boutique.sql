-- FRUWA · produits, prix, codes promo et réglages partagés entre tous les téléphones
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».

-- Catalogue visible par tout le monde (même sans compte)
create table if not exists public.shop (
  id int primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- Prix d'achat : seulement l'administrateur
create table if not exists public.shop_private (
  id int primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists shop_touch on public.shop;
create trigger shop_touch before update on public.shop
  for each row execute function public.touch_updated_at();
drop trigger if exists shop_private_touch on public.shop_private;
create trigger shop_private_touch before update on public.shop_private
  for each row execute function public.touch_updated_at();

alter table public.shop         enable row level security;
alter table public.shop_private enable row level security;

drop policy if exists "boutique : tout le monde lit" on public.shop;
create policy "boutique : tout le monde lit" on public.shop for select to anon, authenticated
  using (true);
drop policy if exists "boutique : admin crée" on public.shop;
create policy "boutique : admin crée" on public.shop for insert to authenticated
  with check (public.staff_role() = 'admin');
drop policy if exists "boutique : admin modifie" on public.shop;
create policy "boutique : admin modifie" on public.shop for update to authenticated
  using (public.staff_role() = 'admin') with check (public.staff_role() = 'admin');

drop policy if exists "prix d'achat : admin seulement" on public.shop_private;
create policy "prix d'achat : admin seulement" on public.shop_private for all to authenticated
  using (public.staff_role() = 'admin') with check (public.staff_role() = 'admin');

revoke all on public.shop, public.shop_private from anon;
grant select on public.shop to anon;
grant select, insert, update on public.shop to authenticated;
grant select, insert, update on public.shop_private to authenticated;
