-- FRUWA · le client peut modifier sa commande jusqu'à minuit la veille de la livraison (heure de Paris), sans pouvoir l'annuler
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 14-stock-par-jour.sql.
-- Tout peut changer (produits, jour, créneau, adresse, indications, paiement) ; la nouvelle version passe
-- par les mêmes vérifications qu'une nouvelle commande (prix, zone, jour complet, créneau, stock, Fruwies, code promo).

-- place_order : pendant une modification, le jour de livraison déjà choisi reste accepté
-- (même après l'heure limite de 21 h : la modification reste possible jusqu'à minuit la veille)
do $$
declare src text := pg_get_functiondef('public.place_order(jsonb)'::regprocedure);
  old text := $o$  if d is null or d < d0 or d > d0 + 5 then raise exception$o$;
  new text := $n$  if d is null or ((d < d0 or d > d0 + 5) and d::text is distinct from nullif(current_setting('fruwa.keep_date', true), '')) then raise exception$n$;
begin
  if position(new in src) > 0 then return; end if;          -- déjà fait
  if position(old in src) = 0 then raise exception 'place_order ne correspond pas à 08-securite.sql : relancez 08 puis ce fichier.'; end if;
  execute replace(src, old, new);
end $$;

create or replace function public.modify_order(oid bigint, p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare uid uuid := auth.uid(); o public.orders%rowtype; nowp timestamp := now() at time zone 'Europe/Paris';
  claims text := current_setting('request.jwt.claims', true); sub text := current_setting('request.jwt.claim.sub', true);
  r jsonb; nd jsonb; nid bigint; stamp text := to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
begin
  if uid is null then raise exception 'Connectez-vous pour modifier votre commande.' using errcode = 'P0001'; end if;
  select * into o from public.orders where id = oid and user_id = uid for update;
  if not found then raise exception 'Commande introuvable.' using errcode = 'P0001'; end if;
  if o.status not in ('En attente', 'À préparer') then
    raise exception 'Cette commande ne peut plus être modifiée.' using errcode = 'P0001'; end if;
  if nowp::date >= (o.data->>'date')::date then
    raise exception 'Trop tard : une commande se modifie jusqu''à minuit la veille de la livraison.' using errcode = 'P0001'; end if;

  -- Le temps du calcul, l'ancienne version ne compte plus (places du jour, créneau, stock, Fruwies, code promo).
  -- Rien n'est visible en dehors de cette transaction ; en cas d'erreur, tout est annulé.
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('request.jwt.claims', '', true);
  update public.orders set status = 'Annulée' where id = oid;
  perform set_config('request.jwt.claim.sub', coalesce(sub, ''), true); perform set_config('request.jwt.claims', coalesce(claims, ''), true);

  perform set_config('fruwa.keep_date', o.data->>'date', true);
  r := public.place_order(p);
  perform set_config('fruwa.keep_date', '', true);
  nid := (r->>'id')::bigint;

  nd := (r->'data') || jsonb_build_object('created', o.data->'created', 'status', o.status, 'modified', stamp,
    'log', coalesce(case when jsonb_typeof(o.data->'log') = 'array' then o.data->'log' end, '[]'::jsonb)
           || jsonb_build_array(jsonb_build_object('at', stamp, 'by', 'Client', 'text', 'Commande modifiée par le client')));
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('request.jwt.claims', '', true);
  delete from public.orders where id = nid;
  update public.orders set status = o.status, data = nd where id = oid;
  perform set_config('request.jwt.claim.sub', coalesce(sub, ''), true); perform set_config('request.jwt.claims', coalesce(claims, ''), true);
  return jsonb_build_object('id', oid, 'data', nd);
end $$;
revoke all on function public.modify_order(bigint, jsonb) from public, anon;
grant execute on function public.modify_order(bigint, jsonb) to authenticated;
