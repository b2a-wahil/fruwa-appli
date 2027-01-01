-- FRUWA · Remise à zéro des commandes AVANT le lancement (commandes de test)
-- À coller une fois dans Supabase › SQL Editor › Run.
-- Efface toutes les commandes, leurs avis et leurs codes de livraison, et repart à la commande F-1001.
-- Réservé à l'administrateur, et seulement s'il tape « EFFACER » dans l'appli.
-- Attention : après le lancement, les vraies ventes doivent être gardées 10 ans (comptabilité).
create or replace function public.admin_reset_orders(confirm text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if public.staff_role() is distinct from 'admin' then raise exception 'Réservé à l''administrateur.' using errcode = 'P0001'; end if;
  if coalesce(confirm, '') <> 'EFFACER' then raise exception 'Tapez EFFACER pour confirmer.' using errcode = 'P0001'; end if;
  select count(*) into n from public.orders;
  truncate public.reviews, public.delivery_codes, public.orders restart identity;
  return n;
end $$;
revoke all on function public.admin_reset_orders(text) from public, anon;
grant execute on function public.admin_reset_orders(text) to authenticated;
