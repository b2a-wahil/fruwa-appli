-- FRUWA · version d'essai : tables et règles de sécurité
-- À coller dans Supabase > SQL Editor > New query, puis « Run ».

-- 1. Profils clients (nom, téléphone…), un par compte
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. Équipe FRUWA : qui est administrateur ou livreur
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','livreur'))
);

-- 3. Commandes
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null default 'En attente',
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Rôle de la personne connectée (null si client)
create or replace function public.staff_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.staff where user_id = (select auth.uid())
$$;

-- Date de modification automatique
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- Sécurité : personne ne voit rien sans règle explicite
alter table public.profiles enable row level security;
alter table public.staff    enable row level security;
alter table public.orders   enable row level security;

drop policy if exists "profil : lire le sien ou équipe" on public.profiles;
create policy "profil : lire le sien ou équipe" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.staff_role() is not null);
drop policy if exists "profil : créer le sien" on public.profiles;
create policy "profil : créer le sien" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
drop policy if exists "profil : modifier le sien" on public.profiles;
create policy "profil : modifier le sien" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "équipe : voir son rôle" on public.staff;
create policy "équipe : voir son rôle" on public.staff for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "commandes : client voit les siennes, équipe voit tout" on public.orders;
create policy "commandes : client voit les siennes, équipe voit tout" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.staff_role() is not null);
drop policy if exists "commandes : client crée les siennes" on public.orders;
create policy "commandes : client crée les siennes" on public.orders for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'En attente');
drop policy if exists "commandes : seule l'équipe change le statut" on public.orders;
create policy "commandes : seule l'équipe change le statut" on public.orders for update to authenticated
  using (public.staff_role() is not null) with check (public.staff_role() is not null);

grant select, insert, update on public.profiles to authenticated;
grant select on public.staff to authenticated;
grant select, insert, update on public.orders to authenticated;
revoke all on public.profiles, public.staff, public.orders from anon;
grant execute on function public.staff_role() to authenticated;
