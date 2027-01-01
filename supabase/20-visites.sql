-- FRUWA · Compteur de visiteurs anonyme (aucun nom, aucune adresse IP, aucun cookie)
-- À coller une fois dans Supabase › SQL Editor › Run.
-- Chaque téléphone ou ordinateur compte 1 visite par jour maximum (le site se souvient seulement de la date du jour).
create table if not exists public.visits(
  day date primary key,
  web int not null default 0,   -- site fruwa.fr
  app int not null default 0    -- applis iPhone / Android
);
alter table public.visits enable row level security;   -- aucune lecture directe : seulement via les fonctions ci-dessous
revoke all on public.visits from anon, authenticated;

create or replace function public.count_visit(p_app boolean default false) returns void
language sql security definer set search_path = '' as $$
  insert into public.visits(day, web, app)
  values ((now() at time zone 'Europe/Paris')::date, case when p_app then 0 else 1 end, case when p_app then 1 else 0 end)
  on conflict (day) do update set
    web = least(public.visits.web + case when p_app then 0 else 1 end, 1000000),
    app = least(public.visits.app + case when p_app then 1 else 0 end, 1000000);
$$;
revoke all on function public.count_visit(boolean) from public;
grant execute on function public.count_visit(boolean) to anon, authenticated;

create or replace function public.admin_visits(p_days int default 30)
returns table(day date, web int, app int)
language plpgsql security definer set search_path = '' as $$
begin
  if public.staff_role() is distinct from 'admin' then raise exception 'Réservé à l''administrateur.' using errcode = 'P0001'; end if;
  return query select v.day, v.web, v.app from public.visits v
    where v.day > (now() at time zone 'Europe/Paris')::date - least(greatest(coalesce(p_days, 30), 1), 400)
    order by v.day;
end $$;
revoke all on function public.admin_visits(int) from public, anon;
grant execute on function public.admin_visits(int) to authenticated;
