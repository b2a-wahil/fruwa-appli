-- FRUWA · quantité maximum d'un produit par jour de livraison (réglée par l'administrateur dans Admin › Produits)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 13-creneaux.sql.
-- Réglage : dayMax sur le produit = grammes (produit vendu au poids) ou pièces (produit vendu seulement à la pièce).
-- Vide = pas de limite.

-- Quantité d'un produit (pr) dans une ligne de commande (it), dans l'unité de sa limite
create or replace function public._stock_use(pr jsonb, it jsonb) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when coalesce((pr->>'pk')::int, 0) > 0 then
      case when it->>'unit' = 'kg' then coalesce((it->>'q')::numeric, 0)
           else coalesce((it->>'q')::numeric, 0) * coalesce((it->>'pw')::numeric, (pr->>'pw')::numeric, 0) end
    else case when it->>'unit' = 'piece' then coalesce((it->>'q')::numeric, 0) else 0 end end
$$;
revoke all on function public._stock_use(jsonb, jsonb) from public, anon, authenticated;

-- Vérifie que les produits de la nouvelle commande (items) tiennent dans le maximum du jour d
create or replace function public._stock_check(items jsonb, d date, prods jsonb) returns void
language plpgsql stable set search_path = '' as $$
declare pr jsonb; need numeric; used numeric; mx numeric; left_ numeric; txt text;
begin
  for pr in select x from jsonb_array_elements(coalesce(prods, '[]'::jsonb)) x
            where jsonb_typeof(x->'dayMax') = 'number' and (x->>'dayMax')::numeric > 0 loop
    select coalesce(sum(public._stock_use(pr, it)), 0) into need from jsonb_array_elements(items) it where it->>'id' = pr->>'id';
    if need = 0 then continue; end if;
    mx := (pr->>'dayMax')::numeric;
    select coalesce(sum(public._stock_use(pr, it)), 0) into used
      from public.orders o, jsonb_array_elements(case when jsonb_typeof(o.data->'items') = 'array' then o.data->'items' else '[]'::jsonb end) it
      where o.data->>'date' = d::text and o.status <> 'Annulée' and it->>'id' = pr->>'id';
    left_ := greatest(0, mx - used);
    if need > left_ then
      if left_ = 0 then
        raise exception '% : plus disponible pour ce jour. Choisissez un autre jour ou retirez-le du panier.', pr->>'name' using errcode = 'P0001';
      end if;
      txt := case when coalesce((pr->>'pk')::int, 0) > 0 then public._kg(left_::int)
                  else left_::int || ' pièce' || case when left_ > 1 then 's' else '' end end;
      raise exception '% : il ne reste que % pour ce jour. Réduisez la quantité ou choisissez un autre jour.', pr->>'name', txt using errcode = 'P0001';
    end if;
  end loop;
end $$;
revoke all on function public._stock_check(jsonb, date, jsonb) from public, anon, authenticated;

-- place_order (08-securite.sql) : vérifie le stock du jour juste après avoir réservé le jour
do $$
declare src text := pg_get_functiondef('public.place_order(jsonb)'::regprocedure);
  old text := $o$  perform pg_advisory_xact_lock(hashtext('fruwa-jour-' || d::text));$o$;
  new text := $n$  perform pg_advisory_xact_lock(hashtext('fruwa-jour-' || d::text));
  perform public._stock_check(items, d, prods);$n$;
begin
  if position(new in src) > 0 then return; end if;          -- déjà fait
  if position(old in src) = 0 then raise exception 'place_order ne correspond pas à 08-securite.sql : relancez 08 puis ce fichier.'; end if;
  execute replace(src, old, new);
end $$;
