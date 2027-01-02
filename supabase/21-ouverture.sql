-- FRUWA · date d'ouverture de la boutique (écran d'attente)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 20-visites.sql.
-- Avant la date « openAt » des réglages (Réglages > Ouverture du site), le serveur refuse toute nouvelle
-- commande, même si quelqu'un contourne l'écran d'attente. L'administrateur peut passer des commandes de test.
-- Ce fichier enregistre la date du lundi 11 janvier 2027 à 0 h (heure de Paris), si aucune date n'est déjà enregistrée.

create or replace function public._check_open_at() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s jsonb := coalesce((select data->'settings' from public.shop where id = 1), '{}'::jsonb);
  t timestamptz;
begin
  if coalesce(public.staff_role(), '') = 'admin' then return new; end if;
  if jsonb_typeof(s->'openAt') is distinct from 'string' then return new; end if;   -- pas de date : boutique ouverte
  begin t := (s->>'openAt')::timestamptz; exception when others then return new; end;
  if now() < t then
    raise exception 'La prise de commande ouvre le %.', to_char(t at time zone 'Europe/Paris', 'DD/MM/YYYY à HH24"h"MI') using errcode = 'P0001';
  end if;
  return new;
end $$;

revoke all on function public._check_open_at() from public, anon, authenticated;

drop trigger if exists check_open_at on public.orders;
create trigger check_open_at before insert on public.orders
  for each row execute function public._check_open_at();

-- date d'ouverture : lundi 11 janvier 2027, 0 h à Paris (= 10 janvier 23 h UTC)
update public.shop set data = jsonb_set(data, '{settings,openAt}', '"2027-01-10T23:00:00.000Z"')
  where id = 1 and data ? 'settings' and not (data->'settings' ? 'openAt');
