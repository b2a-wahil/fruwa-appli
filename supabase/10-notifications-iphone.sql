-- FRUWA · notifications de l'appli iPhone (jetons Apple)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 09-suppression-compte.sql.
-- Chaque iPhone qui accepte les notifications enregistre ici son jeton. Chacun ne voit et ne gère que les siens ;
-- la fonction d'envoi (dynamic-task) les lit avec la clé serveur. Les jetons partent avec le compte s'il est supprimé.
create table if not exists public.push_native (
  token text primary key check (token ~ '^[0-9a-f]{64,200}$'),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  platform text not null default 'ios' check (platform in ('ios')),
  created_at timestamptz not null default now()
);
alter table public.push_native enable row level security;
drop policy if exists "notif appli : gérer les siennes" on public.push_native;
create policy "notif appli : gérer les siennes" on public.push_native for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.push_native to authenticated;
revoke all on public.push_native from anon;

-- Un iPhone qui change de compte : son jeton passe au nouveau compte (l'ancien ne le voit plus)
create or replace function public.claim_push_token(t text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Connectez-vous d''abord.' using errcode = 'P0001'; end if;
  if t !~ '^[0-9a-f]{64,200}$' then raise exception 'Jeton invalide.' using errcode = 'P0001'; end if;
  insert into public.push_native(token, user_id) values (t, auth.uid())
    on conflict (token) do update set user_id = excluded.user_id, created_at = now();
end $$;
revoke all on function public.claim_push_token(text) from public, anon;
grant execute on function public.claim_push_token(text) to authenticated;
