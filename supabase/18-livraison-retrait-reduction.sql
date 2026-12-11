-- FRUWA · à la livraison : retirer un produit, appliquer une réduction (étudiant…)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 17-tranches-50g.sql.
--
-- · Le livreur (ou l'administrateur) peut retirer un produit (abîmé, manquant, refusé) : il n'est pas payé.
--   Il peut le remettre tant que la commande n'est pas encaissée.
-- · L'administrateur crée ses réductions à la livraison dans Réglages (nom + pourcentage, ex. « Étudiant »).
--   Le livreur en applique une au moment de la remise (après avoir vu la carte étudiante, par exemple).
--   Elle s'applique sur le montant des produits après les autres réductions (bienvenue, code promo, Fruwies).
-- Tous les montants sont recalculés ici : le livreur ne peut pas écrire un prix.

-- Recalcule les réductions d'une commande à partir du total des produits (mêmes règles que l'appli)
create or replace function public._order_totals(d jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare sub int := 0; w int; pd int; fd int; dd int; b jsonb := coalesce(d->'base0', '{}'::jsonb); it jsonb;
begin
  for it in select * from jsonb_array_elements(coalesce(d->'items', '[]')) loop sub := sub + coalesce((it->>'c')::int, 0); end loop;
  for it in select * from jsonb_array_elements(coalesce(d->'lines', '[]')) with ordinality x(l, n)
    where n > jsonb_array_length(coalesce(d->'items', '[]')) loop sub := sub + coalesce((it->>'c')::int, 0); end loop;
  w := least(coalesce((b->>'welcome')::int, (d->>'welcome')::int, 0), sub);
  pd := case when coalesce((d->>'promoPct')::int, 0) > 0 then round(sub * (d->>'promoPct')::int / 100.0)
             else coalesce((b->>'promoDisc')::int, (d->>'promoDisc')::int, 0) end;
  pd := greatest(0, least(pd, sub - w));
  fd := greatest(0, least(coalesce((b->>'fwDisc')::int, (d->>'fwDisc')::int, 0), sub - w - pd));
  dd := case when d ? 'dd' then round(greatest(0, sub - w - pd - fd) * least(100, greatest(0, coalesce((d->'dd'->>'pct')::int, 0))) / 100.0) else 0 end;
  return jsonb_build_object('sub', sub, 'welcome', w, 'promoDisc', pd, 'fwDisc', fd, 'ddDisc', dd);
end $$;

-- Protection : « dd » (réduction choisie), « ddDisc » et « base0 » (réductions d'origine) ne s'écrivent que par les fonctions ci-dessous
create or replace function public.orders_code_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  new.data := coalesce(new.data, '{}'::jsonb) - 'dcode';
  if coalesce(current_setting('fruwa.code_set', true), '') <> '1' then
    foreach k in array array['codeOk', 'dd', 'ddDisc', 'base0'] loop
      new.data := new.data - k;
      if old.data ? k then new.data := new.data || jsonb_build_object(k, old.data->k); end if;
    end loop;
  end if;
  if auth.uid() is null then return new; end if;
  if new.status = 'Livrée' and old.status is distinct from 'Livrée' and not (old.data ? 'codeOk')
     and coalesce(public.staff_role(), '') <> 'admin'
     and exists (select 1 from public.delivery_codes where order_id = old.id) then
    raise exception 'Code de livraison requis : demandez le code au client, ou à l''administrateur de débloquer la commande.' using errcode = '42501';
  end if;
  return new;
end $$;

-- Après orders_guard (ordre alphabétique) : la réduction à la livraison suit le total (pesée, produit retiré)
create or replace function public.orders_zz_delivery_disc() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.data ? 'dd' then
    new.data := new.data || jsonb_build_object('ddDisc', (public._order_totals(new.data)->>'ddDisc')::int);
  elsif new.data ? 'ddDisc' then new.data := new.data - 'ddDisc'; end if;
  return new;
end $$;
drop trigger if exists orders_zz_delivery_disc on public.orders;
create trigger orders_zz_delivery_disc before update on public.orders
  for each row execute function public.orders_zz_delivery_disc();

-- Écrit la commande modifiée par une des fonctions ci-dessous, avec une ligne d'historique
create or replace function public._order_write(oid bigint, nd jsonb, txt text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare claims text := current_setting('request.jwt.claims', true); sub text := current_setting('request.jwt.claim.sub', true);
  stamp text := to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  who text := coalesce((select name from public.profiles where id = (select auth.uid())),
                       case when public.staff_role() = 'admin' then 'Administration' else 'Livreur' end);
begin
  nd := nd || public._order_totals(nd) || jsonb_build_object('log',
    coalesce(case when jsonb_typeof(nd->'log') = 'array' then nd->'log' end, '[]'::jsonb)
    || jsonb_build_array(jsonb_build_object('at', stamp, 'by', who, 'text', txt)));
  perform set_config('fruwa.code_set', '1', true);
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('request.jwt.claims', '', true);
  update public.orders set data = nd where id = oid returning data into nd;
  perform set_config('request.jwt.claim.sub', coalesce(sub, ''), true); perform set_config('request.jwt.claims', coalesce(claims, ''), true);
  perform set_config('fruwa.code_set', '', true);
  return nd;
end $$;
revoke all on function public._order_write(bigint, jsonb, text) from public, anon, authenticated;

create or replace function public._order_for_delivery(oid bigint) returns public.orders
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders%rowtype;
begin
  if public.staff_role() is null then raise exception 'Réservé à l''équipe FRUWA.' using errcode = '42501'; end if;
  select * into o from public.orders where id = oid for update;
  if not found then raise exception 'Commande introuvable.' using errcode = 'P0001'; end if;
  if o.status in ('Livrée', 'Annulée') then raise exception 'Cette commande est déjà %.', lower(o.status) using errcode = 'P0001'; end if;
  if o.data->>'payment' = 'Confirmé' then raise exception 'Paiement déjà encaissé : utilisez un remboursement.' using errcode = 'P0001'; end if;
  if not (o.data ? 'base0') then
    o.data := o.data || jsonb_build_object('base0', jsonb_build_object('welcome', coalesce((o.data->>'welcome')::int, 0),
      'promoDisc', coalesce((o.data->>'promoDisc')::int, 0), 'fwDisc', coalesce((o.data->>'fwDisc')::int, 0)));
  end if;
  return o;
end $$;
revoke all on function public._order_for_delivery(bigint) from public, anon, authenticated;

-- Retirer (ou remettre) un produit de la commande
create or replace function public.remove_item(oid bigint, i int, why text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders%rowtype; it jsonb; ln jsonb; n int;
begin
  o := public._order_for_delivery(oid);
  n := jsonb_array_length(coalesce(o.data->'items', '[]'));
  if i is null or i < 0 or i >= n then raise exception 'Produit introuvable dans la commande.' using errcode = 'P0001'; end if;
  it := o.data->'items'->i; ln := coalesce(o.data->'lines'->i, '{}'::jsonb);
  why := left(coalesce(nullif(trim(why), ''), ''), 60);
  if why <> '' then                                   -- retirer
    if it ? 'rm' then return o.data; end if;
    it := it || jsonb_build_object('rm', why, 'c0', it->'c', 'c', 0);
    ln := ln || jsonb_build_object('rm', why, 'c0', ln->'c', 'c', 0);
  else                                                -- remettre
    if not (it ? 'rm') then return o.data; end if;
    it := (it - 'rm' - 'c0') || jsonb_build_object('c', it->'c0');
    ln := (ln - 'rm' - 'c0') || jsonb_build_object('c', ln->'c0');
  end if;
  o.data := jsonb_set(jsonb_set(o.data, array['items', i::text], it), array['lines', i::text], ln);
  return public._order_write(oid, o.data,
    case when why <> '' then 'Produit retiré : ' || (it->>'name') || ' (' || why || ')' else 'Produit remis : ' || (it->>'name') end);
end $$;
revoke all on function public.remove_item(bigint, int, text) from public, anon;
grant execute on function public.remove_item(bigint, int, text) to authenticated;

-- Appliquer une réduction à la livraison créée par l'administrateur (did = '' pour l'enlever)
create or replace function public.apply_delivery_discount(oid bigint, did text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders%rowtype; x jsonb;
begin
  o := public._order_for_delivery(oid);
  if coalesce(did, '') = '' then
    if not (o.data ? 'dd') then return o.data; end if;
    return public._order_write(oid, o.data - 'dd' - 'ddDisc', 'Réduction à la livraison retirée : ' || (o.data->'dd'->>'name'));
  end if;
  select d into x from public.shop s, jsonb_array_elements(coalesce(s.data->'settings'->'deliveryDiscounts', '[]')) d
    where s.id = 1 and d->>'id' = did and coalesce((d->>'pct')::int, 0) between 1 and 100 limit 1;
  if x is null then raise exception 'Cette réduction n''existe plus. Rechargez la page.' using errcode = 'P0001'; end if;
  return public._order_write(oid, o.data || jsonb_build_object('dd', jsonb_build_object('id', x->>'id', 'name', x->>'name', 'pct', (x->>'pct')::int)),
    'Réduction à la livraison : ' || (x->>'name') || ' (−' || (x->>'pct') || ' %)');
end $$;
revoke all on function public.apply_delivery_discount(bigint, text) from public, anon;
grant execute on function public.apply_delivery_discount(bigint, text) to authenticated;

-- Fruwies : la réduction à la livraison ne rapporte pas de Fruwies (comme les autres réductions)
create or replace function public._fw_balance(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (
    coalesce((select sum(
        - coalesce((o.data->>'fwUse')::int, 0)
        + case when o.status = 'Annulée' then coalesce((o.data->>'fwUse')::int, 0) else 0 end
        + case when o.status = 'Livrée' and o.data->>'payment' = 'Confirmé' then
            ceil(greatest(0, coalesce((o.data->>'sub')::int, 0) - coalesce((o.data->>'welcome')::int, 0) - coalesce((o.data->>'promoDisc')::int, 0)
              - coalesce((o.data->>'fwDisc')::int, 0) - coalesce((o.data->>'ddDisc')::int, 0) - coalesce((o.data->>'refunded')::int, 0)) / 100.0)::int
          else 0 end)
      from public.orders o where o.user_id = uid), 0)
    + coalesce((select sum(delta) from public.fw_adjust where user_id = uid), 0)
    + 50 * (select count(*) from public.profiles p
            where p.data->>'referredBy' = uid::text and p.id <> uid
              and exists (select 1 from public.orders o where o.user_id = p.id and o.status = 'Livrée'
                          and o.data->>'payment' = 'Confirmé' and o.data->>'first' = 'true'))
  )::int
$$;
