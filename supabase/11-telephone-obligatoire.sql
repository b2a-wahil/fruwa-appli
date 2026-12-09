-- FRUWA · téléphone obligatoire pour commander (le livreur doit pouvoir appeler le client)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 10-notifications-iphone.sql.
create or replace function public.orders_need_phone() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;            -- console Supabase ou fonction serveur
  if length(regexp_replace(coalesce(new.data->>'phone', ''), '\D', '', 'g')) < 10 then
    raise exception 'Ajoutez votre numéro de téléphone (Compte › Mes informations) : le livreur doit pouvoir vous appeler.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.orders_need_phone() from public, anon, authenticated;
drop trigger if exists orders_need_phone on public.orders;
create trigger orders_need_phone before insert on public.orders
  for each row execute function public.orders_need_phone();
