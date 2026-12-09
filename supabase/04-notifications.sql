-- FRUWA · notifications
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sub jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "notif : gérer les siennes" on public.push_subs;
create policy "notif : gérer les siennes" on public.push_subs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.push_subs to authenticated;
revoke all on public.push_subs from anon;
-- Clés d'envoi : aucune règle = personne ne peut les lire depuis l'appli
create table if not exists public.push_keys (
  id int primary key check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;
