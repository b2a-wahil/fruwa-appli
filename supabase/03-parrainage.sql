-- FRUWA · parrainage en ligne
-- Trouver le parrain à partir de son code (sans montrer les profils des autres)
create or replace function public.referrer_of(c text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.profiles where upper(data->>'code') = upper(trim(c)) limit 1
$$;
-- Filleuls dont la première commande est livrée et payée : 50 Fruwies pour le parrain
create or replace function public.my_referral_rewards() returns table(filleul uuid, name text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name from public.profiles p
  where p.data->>'referredBy' = (select auth.uid())::text
    and p.id <> (select auth.uid())
    and exists (select 1 from public.orders o where o.user_id = p.id and o.status = 'Livrée'
                and o.data->>'payment' = 'Confirmé' and o.data->>'first' = 'true')
$$;
revoke all on function public.referrer_of(text), public.my_referral_rewards() from public;
grant execute on function public.referrer_of(text) to anon, authenticated;
grant execute on function public.my_referral_rewards() to authenticated;
