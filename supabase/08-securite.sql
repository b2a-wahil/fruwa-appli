-- FRUWA · 08 · Sécurité : le serveur vérifie tout
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS les fichiers 01 à 07.
-- Le relancer ne casse rien (chaque bloc remplace l'ancien).
--
-- Ce que ça change :
--  1. Une commande ne peut plus être écrite directement par le téléphone du client.
--     Elle passe par la fonction place_order, qui recalcule TOUT avec les prix de la base :
--     produits, paniers, frais de livraison, code promo, réduction de bienvenue, Fruwies, jour de livraison.
--  2. Les codes promo ne sont plus lisibles par tout le monde (seulement l'administrateur).
--     Les clients vérifient un code avec la fonction promo_check.
--  3. Un client ne peut plus changer son code de parrainage, ni se déclarer parrainé après coup,
--     ni mettre n'importe quoi dans son profil.
--  4. Un livreur ne peut changer d'une commande que le statut, le paiement, l'encaissement et la pesée.
--  5. Limites : 5 commandes en attente maximum par client, textes limités en longueur.

-- ===================== Réglages et paniers par défaut (les mêmes que dans l'appli) =====================
create or replace function public._default_settings() returns jsonb
language sql immutable set search_path = '' as $$
  select '{"open":true,"minOrder":0,"freeFrom":0,"cutoff":21,"capacity":10,"baseFee":300,"perKm":50,"maxFee":0,
    "origin":"Hyères","feeMode":"flat","flatFee":399,"baskets":[],
    "zones":[{"name":"Toulon","cps":["83000","83100","83200"]},{"name":"La Garde","cps":["83130"]},
      {"name":"La Valette-du-Var","cps":["83160"]},{"name":"La Crau","cps":["83260"]},
      {"name":"Solliès-Pont","cps":["83210"]},{"name":"La Farlède","cps":["83210"]},{"name":"Hyères","cps":["83400"]},
      {"name":"La Seyne-sur-Mer","cps":["83500"]},{"name":"Cuers","cps":["83390"]},{"name":"Le Pradet","cps":["83220"]},
      {"name":"Six-Fours-les-Plages","cps":["83140"]}]}'::jsonb
$$;
create or replace function public._default_baskets() returns jsonb
language sql immutable set search_path = '' as $$
  select '[{"id":"f1","cat":"fruits","size":"Petit","kg":3,"pc":1200},{"id":"f2","cat":"fruits","size":"Moyen","kg":5,"pc":1800},
    {"id":"f3","cat":"fruits","size":"Grand","kg":7,"pc":2500},{"id":"f4","cat":"fruits","size":"Famille","kg":10,"pc":3400},
    {"id":"m1","cat":"mixte","size":"Petit","kg":4,"pc":1400},{"id":"m2","cat":"mixte","size":"Moyen","kg":6,"pc":2000},
    {"id":"m3","cat":"mixte","size":"Grand","kg":8,"pc":2800},{"id":"m4","cat":"mixte","size":"Famille","kg":12,"pc":3800}]'::jsonb
$$;
create or replace function public._settings() returns jsonb
language sql stable security definer set search_path = '' as $$
  select public._default_settings() || coalesce((select data->'settings' from public.shop where id = 1), '{}'::jsonb)
$$;
-- Écriture « 1,5 kg » / « 500 g », comme dans l'appli
create or replace function public._kg(g int) returns text
language sql immutable set search_path = '' as $$
  select case when g < 1000 then g || ' g'
    else replace(trim(trailing '.' from trim(trailing '0' from to_char(round(g / 1000.0, 1), 'FM999990.0'))), '.', ',') || ' kg' end
$$;
create or replace function public._is_set(v jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select v is not null and jsonb_typeof(v) <> 'null' and v <> '""'::jsonb
$$;

-- ===================== Codes promo : seulement l'administrateur les lit =====================
create table if not exists public.promos (
  code text primary key,
  data jsonb not null
);
alter table public.promos enable row level security;
drop policy if exists "codes promo : admin seulement" on public.promos;
create policy "codes promo : admin seulement" on public.promos for all to authenticated
  using (public.staff_role() = 'admin') with check (public.staff_role() = 'admin');
revoke all on public.promos from anon, authenticated;
grant select on public.promos to authenticated;

-- Quand l'administrateur enregistre la boutique, les codes promo partent dans la table protégée
-- et sont retirés de la fiche publique.
create or replace function public.shop_split_promos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.data ? 'promos' then
    if jsonb_typeof(new.data->'promos') = 'array' then
      delete from public.promos where true;
      insert into public.promos(code, data)
        select upper(x->>'code'), x from jsonb_array_elements(new.data->'promos') x
        where coalesce(x->>'code', '') ~ '^[A-Za-z0-9_-]{3,20}$'
        on conflict (code) do update set data = excluded.data;
    end if;
    new.data = new.data - 'promos';
  end if;
  return new;
end $$;
drop trigger if exists shop_split_promos on public.shop;
create trigger shop_split_promos before insert or update on public.shop
  for each row execute function public.shop_split_promos();
-- Déplace les codes déjà enregistrés
update public.shop set data = data where id = 1 and data ? 'promos';

-- Nombre d'utilisations d'un code (toutes les commandes, ou celles d'un client)
create or replace function public._promo_uses(c text, uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.orders
  where data->>'promo' = c and status <> 'Annulée' and (uid is null or user_id = uid)
$$;

-- Vérifie un code promo pour le client connecté. Renvoie le code (sans ses notes internes) ou une erreur.
create or replace function public._promo_eval(c text, uid uuid, sub int, welcome int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p jsonb; today date := (now() at time zone 'Europe/Paris')::date; disc int := 0;
begin
  select data into p from public.promos where code = upper(trim(coalesce(c, '')));
  if p is null then return jsonb_build_object('ok', false, 'err', 'Ce code promo n''existe pas.'); end if;
  if not coalesce((p->>'active')::boolean, false) then return jsonb_build_object('ok', false, 'err', 'Ce code promo n''est pas actif.'); end if;
  if coalesce(p->>'start', '') <> '' and today < (p->>'start')::date then
    return jsonb_build_object('ok', false, 'err', 'Ce code est valable à partir du ' || to_char((p->>'start')::date, 'DD/MM/YYYY') || '.'); end if;
  if coalesce(p->>'end', '') <> '' and today > (p->>'end')::date then return jsonb_build_object('ok', false, 'err', 'Ce code promo a expiré.'); end if;
  if coalesce((p->>'min')::int, 0) > 0 and sub < (p->>'min')::int then
    return jsonb_build_object('ok', false, 'err', 'Ce code demande au moins ' || to_char((p->>'min')::int / 100.0, 'FM999990.00') || ' € de produits.'); end if;
  if coalesce((p->>'maxUses')::int, 0) > 0 and public._promo_uses(p->>'code', null) >= (p->>'maxUses')::int then
    return jsonb_build_object('ok', false, 'err', 'Ce code a atteint son nombre maximum d''utilisations.'); end if;
  if uid is not null and coalesce((p->>'perClient')::int, 0) > 0 and public._promo_uses(p->>'code', uid) >= (p->>'perClient')::int then
    return jsonb_build_object('ok', false, 'err', 'Vous avez déjà utilisé ce code.'); end if;
  if coalesce((p->>'firstOrder')::boolean, false) and uid is not null
     and exists (select 1 from public.orders where user_id = uid and status <> 'Annulée') then
    return jsonb_build_object('ok', false, 'err', 'Ce code est réservé à la première commande.'); end if;
  if not coalesce((p->>'cumul')::boolean, false) and welcome > 0 then
    return jsonb_build_object('ok', false, 'err', 'Ce code n''est pas cumulable avec la réduction de bienvenue.'); end if;
  if p->>'type' = 'percent' then disc := round(sub * (p->>'value')::numeric / 100);
  elsif p->>'type' = 'amount' then disc := (p->>'value')::int; end if;
  disc := greatest(0, least(disc, sub - welcome));
  return jsonb_build_object('ok', true, 'disc', disc, 'freeShip', p->>'type' = 'freeship',
    'promo', jsonb_build_object('code', p->>'code', 'type', p->>'type', 'value', (p->>'value')::int, 'min', coalesce((p->>'min')::int, 0),
      'start', coalesce(p->>'start', ''), 'end', coalesce(p->>'end', ''), 'cumul', coalesce((p->>'cumul')::boolean, false),
      'firstOrder', coalesce((p->>'firstOrder')::boolean, false), 'perClient', coalesce((p->>'perClient')::int, 0), 'active', true));
end $$;
create or replace function public.promo_check(c text, sub int default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return jsonb_build_object('ok', false, 'err', 'Connectez-vous pour utiliser un code promo.'); end if;
  return public._promo_eval(c, uid, greatest(0, coalesce(sub, 0)), public._welcome_for(uid, greatest(0, coalesce(sub, 0))));
end $$;

-- ===================== Fruwies : le solde est calculé par le serveur =====================
-- Mêmes règles que l'appli : 1 € de produits payés = 1 Fruwie (arrondi à l'euro supérieur) après livraison et paiement,
-- Fruwies utilisés retirés à la commande et rendus si elle est annulée, corrections de l'administrateur,
-- 50 Fruwies par filleul dont la première commande est livrée et payée.
create or replace function public._fw_balance(uid uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (
    coalesce((select sum(
        - coalesce((o.data->>'fwUse')::int, 0)
        + case when o.status = 'Annulée' then coalesce((o.data->>'fwUse')::int, 0) else 0 end
        + case when o.status = 'Livrée' and o.data->>'payment' = 'Confirmé' then
            ceil(greatest(0, coalesce((o.data->>'sub')::int, 0) - coalesce((o.data->>'welcome')::int, 0) - coalesce((o.data->>'promoDisc')::int, 0)
              - coalesce((o.data->>'fwDisc')::int, 0) - coalesce((o.data->>'refunded')::int, 0)) / 100.0)::int
          else 0 end)
      from public.orders o where o.user_id = uid), 0)
    + coalesce((select sum(delta) from public.fw_adjust where user_id = uid), 0)
    + 50 * (select count(*) from public.profiles p
            where p.data->>'referredBy' = uid::text and p.id <> uid
              and exists (select 1 from public.orders o where o.user_id = p.id and o.status = 'Livrée'
                          and o.data->>'payment' = 'Confirmé' and o.data->>'first' = 'true'))
  )::int
$$;
create or replace function public.my_fruwies() returns int
language sql stable security definer set search_path = '' as $$ select public._fw_balance(auth.uid()) $$;

-- Réduction de bienvenue (5 €) : client parrainé, aucune commande en cours ou livrée
create or replace function public._welcome_for(uid uuid, sub int) returns int
language sql stable security definer set search_path = '' as $$
  select case when exists (
      select 1 from public.profiles p
      where p.id = uid and coalesce(p.data->>'referredBy', '') ~ '^[0-9a-f-]{36}$' and p.data->>'referredBy' <> uid::text
        and exists (select 1 from public.profiles r where r.id::text = p.data->>'referredBy'))
    and not exists (select 1 from public.orders where user_id = uid and status <> 'Annulée')
  then least(500, sub) else 0 end
$$;

-- ===================== Passer une commande : tout est recalculé ici =====================
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  s jsonb := public._settings();
  prods jsonb := coalesce((select data->'products' from public.shop where id = 1), '[]'::jsonb);
  baskets jsonb;
  it jsonb; pr jsonb; bk jsonb; z jsonb; pe jsonb;
  items jsonb := '[]'::jsonb; lines jsonb := '[]'::jsonb; bout jsonb := '[]'::jsonb;
  seen text[] := '{}'; k text; unit text; q int; c int; upc int;
  sub int := 0; grams int := 0; n int := 0;
  d date; d0 date; nowp timestamp := now() at time zone 'Europe/Paris';
  city text := trim(coalesce(p->>'city', '')); cp text := trim(coalesce(p->>'cp', ''));
  address text := trim(coalesce(p->>'address', ''));
  pay text := coalesce(p->>'pay', ''); repl text := coalesce(p->>'repl', '');
  welcome int; promo_code text := upper(trim(coalesce(p->>'promo', '')));
  promo_disc int := 0; free_ship boolean := false; promo_pct int := 0; promo_cumul boolean := true;
  fw_use int; fw_disc int; fee int; first boolean; phone text; email text;
  o jsonb; new_id bigint;
begin
  if uid is null then raise exception 'Connectez-vous pour commander.' using errcode = 'P0001'; end if;
  if not coalesce((s->>'open')::boolean, true) then raise exception 'Les commandes sont fermées pour le moment.' using errcode = 'P0001'; end if;
  if (select count(*) from public.orders where user_id = uid and status = 'En attente') >= 5 then
    raise exception 'Vous avez déjà 5 commandes en attente. Attendez leur préparation avant d''en passer une autre.' using errcode = 'P0001'; end if;

  -- Paniers : valeurs par défaut, remplacées par celles de l'administrateur
  select coalesce(jsonb_agg(db || coalesce((select x from jsonb_array_elements(coalesce(s->'baskets', '[]'::jsonb)) x where x->>'id' = db->>'id' limit 1), '{}'::jsonb)), '[]'::jsonb)
    into baskets from jsonb_array_elements(public._default_baskets()) db;

  -- Produits
  if jsonb_typeof(coalesce(p->'items', '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p->'items', '[]'::jsonb)) > 80 then
    raise exception 'Panier invalide.' using errcode = 'P0001'; end if;
  for it in select * from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) loop
    unit := case when it->>'unit' = 'piece' then 'piece' else 'kg' end;
    k := coalesce(it->>'id', '') || '@' || unit;
    if k = any(seen) then raise exception 'Panier invalide (produit en double).' using errcode = 'P0001'; end if;
    seen := seen || k;
    select x into pr from jsonb_array_elements(prods) x where x->>'id' = it->>'id' limit 1;
    if pr is null or coalesce((pr->>'visible')::boolean, true) = false then
      raise exception 'Un produit de votre panier n''est plus disponible. Retirez-le pour commander.' using errcode = 'P0001'; end if;
    if coalesce((pr->>'out')::boolean, false) then
      raise exception '% : épuisé pour le moment. Retirez-le du panier pour commander.', pr->>'name' using errcode = 'P0001'; end if;
    begin q := (it->>'q')::int; exception when others then q := null; end;
    if unit = 'kg' then
      if coalesce((pr->>'pk')::int, 0) <= 0 then raise exception '% ne se vend plus au poids.', pr->>'name' using errcode = 'P0001'; end if;
      if q is null or q < 100 or q > 50000 or q % 100 <> 0 then raise exception 'Quantité invalide pour %.', pr->>'name' using errcode = 'P0001'; end if;
      c := round((pr->>'pk')::int * q / 1000.0);
      grams := grams + q;
      items := items || jsonb_build_object('id', pr->>'id', 'name', pr->>'name', 'unit', 'kg', 'q', q, 'c', c);
      lines := lines || jsonb_build_object('label', (pr->>'name') || ' · ' || public._kg(q), 'c', c);
    else
      if q is null or q < 1 or q > 99 then raise exception 'Quantité invalide pour %.', pr->>'name' using errcode = 'P0001'; end if;
      if coalesce((pr->>'pp')::int, 0) > 0 then
        c := (pr->>'pp')::int * q;
        items := items || jsonb_build_object('id', pr->>'id', 'name', pr->>'name', 'unit', 'piece', 'q', q, 'c', c);
        lines := lines || jsonb_build_object('label', (pr->>'name') || ' · ' || q || ' pièce' || case when q > 1 then 's' else '' end, 'c', c);
      elsif coalesce((pr->>'pk')::int, 0) > 0 and coalesce((pr->>'pw')::int, 0) > 0 then
        -- pièce pesée à la livraison : prix estimé = prix au kilo x poids moyen
        upc := greatest(1, round((pr->>'pk')::int * (pr->>'pw')::int / 1000.0));
        c := upc * q;
        items := items || jsonb_build_object('id', pr->>'id', 'name', pr->>'name', 'unit', 'piece', 'q', q, 'c', c,
                                             'est', true, 'pkg', (pr->>'pk')::int, 'pw', (pr->>'pw')::int);
        lines := lines || jsonb_build_object('label', (pr->>'name') || ' · ' || q || ' pièce' || case when q > 1 then 's' else '' end
          || ' (≈ ' || public._kg((pr->>'pw')::int * q) || '), pesé à la livraison', 'c', c);
      else raise exception '% ne se vend plus à la pièce.', pr->>'name' using errcode = 'P0001'; end if;
    end if;
    sub := sub + c; n := n + 1;
  end loop;

  -- Paniers
  for it in select * from jsonb_array_elements(coalesce(p->'baskets', '[]'::jsonb)) loop
    select x into bk from jsonb_array_elements(baskets) x where x->>'id' = it->>'id' limit 1;
    if bk is null or coalesce((bk->>'visible')::boolean, true) = false then
      raise exception 'Un panier de votre commande n''est plus proposé. Retirez-le pour commander.' using errcode = 'P0001'; end if;
    if (it->>'id') = any(seen) then raise exception 'Panier invalide.' using errcode = 'P0001'; end if;
    seen := seen || (it->>'id');
    begin q := (it->>'q')::int; exception when others then q := null; end;
    if q is null or q < 1 or q > 20 then raise exception 'Quantité de paniers invalide.' using errcode = 'P0001'; end if;
    c := (bk->>'pc')::int * q;
    sub := sub + c; n := n + q;
    grams := grams + round((bk->>'kg')::numeric * 1000 * q)::int;
    bout := bout || jsonb_build_object('id', bk->>'id', 'q', q);
    lines := lines || jsonb_build_object('label', q || ' × ' || (bk->>'size') || ' panier '
      || case when bk->>'cat' = 'fruits' then '100 % fruits' else 'fruits et légumes' end, 'c', c);
  end loop;
  if n = 0 then raise exception 'Panier vide.' using errcode = 'P0001'; end if;
  if sub < coalesce((s->>'minOrder')::int, 0) then raise exception 'Montant minimum de produits non atteint.' using errcode = 'P0001'; end if;

  -- Jour de livraison : demain si commande avant l'heure limite, sinon après-demain ; 6 jours au choix
  begin d := (p->>'date')::date; exception when others then d := null; end;
  d0 := nowp::date + case when extract(hour from nowp) < coalesce((s->>'cutoff')::int, 21) then 1 else 2 end;
  if d is null or d < d0 or d > d0 + 5 then raise exception 'Ce jour de livraison n''est plus disponible. Choisissez-en un autre.' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('fruwa-jour-' || d::text));
  if (select count(*) from public.orders where data->>'date' = d::text and status <> 'Annulée') >= coalesce((s->>'capacity')::int, 10) then
    raise exception 'Ce jour est complet. Choisissez un autre jour.' using errcode = 'P0001'; end if;

  -- Adresse et zone
  if cp !~ '^\d{5}$' then raise exception 'Code postal invalide.' using errcode = 'P0001'; end if;
  select x into z from jsonb_array_elements(s->'zones') x where x->>'name' = city and (x->'cps') ? cp limit 1;
  if z is null then raise exception 'Ce code postal n''est pas dans notre zone de livraison.' using errcode = 'P0001'; end if;
  if address = '' or length(address) > 200 then raise exception 'Adresse invalide.' using errcode = 'P0001'; end if;
  if pay not in ('Espèces', 'Carte (terminal)') then raise exception 'Moyen de paiement invalide.' using errcode = 'P0001'; end if;
  if repl not in ('Remplacer par un produit proche', 'Ne pas remplacer', 'M''appeler avant de remplacer') then
    repl := 'M''appeler avant de remplacer'; end if;

  -- Réductions
  first := not exists (select 1 from public.orders where user_id = uid and status <> 'Annulée');
  welcome := public._welcome_for(uid, sub);
  if promo_code <> '' then
    pe := public._promo_eval(promo_code, uid, sub, welcome);
    if not (pe->>'ok')::boolean then raise exception '%', pe->>'err' using errcode = 'P0001'; end if;
    promo_disc := (pe->>'disc')::int; free_ship := (pe->>'freeShip')::boolean;
    promo_pct := case when pe->'promo'->>'type' = 'percent' then (pe->'promo'->>'value')::int else 0 end;
    promo_cumul := (pe->'promo'->>'cumul')::boolean;
    promo_code := pe->'promo'->>'code';
  else promo_code := ''; end if;
  begin fw_use := coalesce((p->>'fwUse')::int, 0); exception when others then fw_use := -1; end;
  if fw_use < 0 or fw_use % 100 <> 0 then raise exception 'Les Fruwies s''utilisent par tranches de 100.' using errcode = 'P0001'; end if;
  if fw_use > 0 and not promo_cumul then raise exception 'Ce code promo n''est pas cumulable avec les Fruwies.' using errcode = 'P0001'; end if;
  if fw_use > 0 then
    perform pg_advisory_xact_lock(hashtext('fruwa-fw-' || uid::text));
    if fw_use > public._fw_balance(uid) then raise exception 'Solde de Fruwies insuffisant.' using errcode = 'P0001'; end if;
  end if;
  fw_disc := fw_use / 100 * 500;
  if fw_disc > sub - welcome - promo_disc then raise exception 'La réduction ne peut pas dépasser le montant des produits.' using errcode = 'P0001'; end if;

  -- Frais de livraison
  if (coalesce((s->>'freeFrom')::int, 0) > 0 and sub >= (s->>'freeFrom')::int) or free_ship then fee := 0;
  elsif public._is_set(z->'fee') then fee := (z->>'fee')::numeric;
  elsif s->>'feeMode' = 'flat' then fee := case when public._is_set(s->'flatFee') then (s->>'flatFee')::numeric end;
  elsif public._is_set(z->'km') then fee := round((s->>'baseFee')::numeric + (s->>'perKm')::numeric * (z->>'km')::numeric);
  else fee := null; end if;
  if fee is not null and coalesce((s->>'maxFee')::int, 0) > 0 then fee := least(fee, (s->>'maxFee')::int); end if;

  select coalesce(nullif(pf.phone, ''), left(coalesce(p->>'phone', ''), 30)) into phone from public.profiles pf where pf.id = uid;
  select u.email into email from auth.users u where u.id = uid;

  o := jsonb_build_object(
    'created', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), 'date', d::text,
    'address', address, 'city', city, 'cp', cp, 'phone', coalesce(phone, ''), 'pay', pay,
    'source', case when p->>'source' = 'app' then 'app' else 'site' end,
    'lines', lines, 'sub', sub, 'grams', grams, 'welcome', welcome, 'promo', promo_code, 'promoPct', promo_pct,
    'promoDisc', promo_disc, 'freeShip', free_ship, 'fwUse', fw_use, 'fwDisc', fw_disc, 'fee', fee,
    'refunded', 0, 'status', 'En attente', 'payment', 'En attente', 'first', first,
    'items', items, 'baskets', bout, 'notes', left(trim(coalesce(p->>'notes', '')), 200), 'repl', repl, 'email', coalesce(email, ''));
  insert into public.orders(user_id, status, data) values (uid, 'En attente', o) returning id into new_id;
  return jsonb_build_object('id', new_id, 'data', o);
end $$;

-- Les commandes ne s'écrivent plus directement : seulement par place_order
drop policy if exists "commandes : client crée les siennes" on public.orders;
revoke insert on public.orders from authenticated;
revoke all on function public.place_order(jsonb), public.promo_check(text, int), public.my_fruwies() from public, anon;
grant execute on function public.place_order(jsonb), public.promo_check(text, int), public.my_fruwies() to authenticated;
revoke all on function public._settings(), public._promo_uses(text, uuid), public._promo_eval(text, uuid, int, int),
  public._fw_balance(uuid), public._welcome_for(uuid, int), public.shop_split_promos() from public, anon, authenticated;

-- ===================== Modifications de commande par l'équipe =====================
create or replace function public.orders_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare role text := public.staff_role();
  keep text[] := array['status','payment','pay','collected','log','items','lines','sub','welcome','promoDisc','fwDisc'];
  i int; oi jsonb; ni jsonb; delta int := 0; sub int; w int; pd int; fd int;
begin
  if auth.uid() is null then return new; end if;            -- console Supabase ou fonction serveur
  if role is null then raise exception 'Réservé à l''équipe FRUWA.' using errcode = '42501'; end if;
  new.id := old.id; new.user_id := old.user_id; new.created_at := old.created_at;
  if new.status not in ('En attente', 'À préparer', 'En livraison', 'Livrée', 'Annulée') then
    raise exception 'Statut inconnu.' using errcode = 'P0001'; end if;
  -- champs ajoutés par l'appli pour l'affichage : jamais enregistrés
  new.data := (new.data - array['rid','id','acc','review','cloudPending']) || jsonb_build_object('status', new.status);
  if old.status = 'Annulée' and (new.data is distinct from ((old.data - array['rid','id','acc','review','cloudPending']) || jsonb_build_object('status', old.status))
                                 or new.status <> old.status) then
    raise exception 'Commande annulée : modification impossible.' using errcode = 'P0001'; end if;
  if old.status = 'Livrée' and new.status <> 'Livrée' then
    raise exception 'Commande déjà livrée : utilisez un remboursement.' using errcode = 'P0001'; end if;
  if role = 'admin' then return new; end if;

  -- Livreur : seulement statut, paiement, encaissement, historique et pesée
  if (new.data - keep) is distinct from (old.data - keep - array['rid','id','acc','review','cloudPending']) then
    raise exception 'Un livreur ne peut changer que le statut, le paiement et la pesée.' using errcode = '42501'; end if;
  if new.status = 'Annulée' then raise exception 'Seul l''administrateur peut annuler une commande.' using errcode = '42501'; end if;
  if old.data->>'payment' = 'Confirmé' and new.data->>'payment' is distinct from 'Confirmé' then
    raise exception 'Paiement déjà confirmé.' using errcode = '42501'; end if;
  if jsonb_typeof(new.data->'log') = 'array' and jsonb_typeof(old.data->'log') = 'array'
     and jsonb_array_length(new.data->'log') < jsonb_array_length(old.data->'log') then
    raise exception 'L''historique ne peut pas être effacé.' using errcode = '42501'; end if;
  if jsonb_array_length(coalesce(new.data->'items', '[]')) <> jsonb_array_length(coalesce(old.data->'items', '[]')) then
    raise exception 'Les produits de la commande ne peuvent pas être changés.' using errcode = '42501'; end if;
  for i in 0 .. jsonb_array_length(coalesce(old.data->'items', '[]')) - 1 loop
    oi := old.data->'items'->i; ni := new.data->'items'->i;
    if (ni - array['c','wr']) is distinct from (oi - array['c','wr']) then
      raise exception 'Les produits de la commande ne peuvent pas être changés.' using errcode = '42501'; end if;
    if ni is distinct from oi then
      if not coalesce((oi->>'est')::boolean, false) or coalesce((ni->>'wr')::int, 0) not between 1 and 100000
         or (ni->>'c')::int <> round((oi->>'pkg')::int * (ni->>'wr')::int / 1000.0) then
        raise exception 'Pesée invalide.' using errcode = '42501'; end if;
      delta := delta + (ni->>'c')::int - (oi->>'c')::int;
    end if;
  end loop;
  -- Totaux recalculés ici (mêmes règles que l'appli)
  sub := (old.data->>'sub')::int + delta;
  w := least(coalesce((old.data->>'welcome')::int, 0), sub);
  pd := case when coalesce((old.data->>'promoPct')::int, 0) > 0 then round(sub * (old.data->>'promoPct')::int / 100.0)
             else coalesce((old.data->>'promoDisc')::int, 0) end;
  pd := greatest(0, least(pd, sub - w));
  fd := greatest(0, least(coalesce((old.data->>'fwDisc')::int, 0), sub - w - pd));
  new.data := new.data || jsonb_build_object('sub', sub, 'welcome', w, 'promoDisc', pd, 'fwDisc', fd);
  return new;
end $$;
drop trigger if exists orders_guard on public.orders;
create trigger orders_guard before update on public.orders
  for each row execute function public.orders_guard();

-- ===================== Profils : code de parrainage et parrain protégés =====================
create or replace function public._new_code() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare ch text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text;
begin
  loop
    c := 'FRUWA-' || (select string_agg(substr(ch, 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 4));
    exit when not exists (select 1 from public.profiles where upper(data->>'code') = c);
  end loop;
  return c;
end $$;
revoke all on function public._new_code() from public, anon, authenticated;

create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare d jsonb := coalesce(new.data, '{}'::jsonb); od jsonb := case when tg_op = 'UPDATE' then coalesce(old.data, '{}'::jsonb) else '{}'::jsonb end;
  out jsonb := '{}'::jsonb; ad jsonb; addrs jsonb := '[]'::jsonb; ref uuid;
begin
  if auth.uid() is null then return new; end if;            -- console Supabase ou fonction serveur
  if tg_op = 'UPDATE' then new.id := old.id; new.created_at := old.created_at; end if;
  new.name := left(trim(coalesce(new.name, '')), 80);
  new.phone := left(regexp_replace(coalesce(new.phone, ''), '[^0-9 +().-]', '', 'g'), 30);
  -- Adresses : 10 maximum, champs texte limités
  if jsonb_typeof(d->'addresses') = 'array' then
    for ad in select * from jsonb_array_elements(d->'addresses') limit 10 loop
      if jsonb_typeof(ad) = 'object' then
        addrs := addrs || jsonb_build_object('id', left(coalesce(ad->>'id', ''), 40), 'address', left(coalesce(ad->>'address', ''), 200),
          'cp', left(coalesce(ad->>'cp', ''), 5), 'city', left(coalesce(ad->>'city', ''), 80), 'notes', left(coalesce(ad->>'notes', ''), 200));
      end if;
    end loop;
  end if;
  out := jsonb_build_object('addresses', addrs);
  -- Code de parrainage : choisi une fois, au format FRUWA-XXXX, jamais modifié ensuite
  if coalesce(od->>'code', '') <> '' then out := out || jsonb_build_object('code', od->>'code');
  elsif coalesce(d->>'code', '') ~ '^FRUWA-[A-HJ-NP-Z2-9]{4}$'
        and not exists (select 1 from public.profiles where upper(data->>'code') = d->>'code' and id <> new.id) then
    out := out || jsonb_build_object('code', d->>'code');
  else out := out || jsonb_build_object('code', public._new_code()); end if;
  -- Parrain : une seule fois, avant la première commande, avec un vrai code
  if coalesce(od->>'referredBy', '') <> '' then
    out := out || jsonb_build_object('referredBy', od->>'referredBy', 'ref', coalesce(od->>'ref', ''));
  elsif coalesce(d->>'referredBy', '') <> '' then
    ref := public.referrer_of(coalesce(d->>'ref', ''));
    if ref is null or ref::text <> d->>'referredBy' or ref = new.id then
      raise exception 'Code de parrainage invalide.' using errcode = 'P0001'; end if;
    if exists (select 1 from public.orders where user_id = new.id and status <> 'Annulée') then
      raise exception 'Le code de parrainage s''utilise uniquement à la première commande.' using errcode = 'P0001'; end if;
    out := out || jsonb_build_object('referredBy', ref::text, 'ref', upper(trim(d->>'ref')));
  end if;
  -- Seul le serveur marque l'inscription comme signalée
  if od ? 'signupNotified' then out := out || jsonb_build_object('signupNotified', od->'signupNotified'); end if;
  new.data := out;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- Codes de parrainage en double : on garde le plus ancien, les autres reçoivent un nouveau code
do $$ declare r record; begin
  for r in select id from (select id, row_number() over (partition by upper(data->>'code') order by created_at, id) rn
                           from public.profiles where coalesce(data->>'code', '') <> '') t where rn > 1 loop
    update public.profiles set data = data || jsonb_build_object('code', public._new_code()) where id = r.id;
  end loop;
end $$;
create unique index if not exists profiles_code_unique on public.profiles (upper(data->>'code')) where coalesce(data->>'code', '') <> '';

-- ===================== Autres limites =====================
-- Notifications : seulement de vraies adresses https de service de notification
alter table public.push_subs drop constraint if exists push_subs_endpoint_ok;
alter table public.push_subs add constraint push_subs_endpoint_ok
  check (endpoint ~ '^https://' and length(endpoint) <= 1000 and length(sub::text) <= 4000) not valid;
-- Motif des corrections de Fruwies
alter table public.fw_adjust drop constraint if exists fw_adjust_reason_ok;
alter table public.fw_adjust add constraint fw_adjust_reason_ok check (length(reason) between 1 and 200) not valid;
