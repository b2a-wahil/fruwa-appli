-- FRUWA · nombre de livraisons par jour de la semaine et jours sans livraison (choisis par l'administrateur)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 11-telephone-obligatoire.sql.
-- Réglages (Admin › Réglages) : dayCaps = 7 nombres (dimanche … samedi ; vide = règle générale, 0 = pas de livraison,
-- plus que la règle générale = plus de livraisons ce jour-là), closed = dates sans livraison.

-- Places du jour d
create or replace function public._day_cap(d date, s jsonb) returns int
language sql immutable set search_path = '' as $$
  select case
    when jsonb_typeof(s->'closed') = 'array' and (s->'closed') ? d::text then 0
    when jsonb_typeof(s->'dayCaps'->(extract(dow from d))::int) = 'number'
      then greatest(0, floor((s->'dayCaps'->>(extract(dow from d))::int)::numeric))::int
    else coalesce((s->>'capacity')::int, 10) end
$$;
revoke all on function public._day_cap(date, jsonb) from public, anon, authenticated;

-- place_order (08-securite.sql) : la limite générale est remplacée par les places du jour
do $$
declare src text := pg_get_functiondef('public.place_order(jsonb)'::regprocedure);
  old text := $o$  if (select count(*) from public.orders where data->>'date' = d::text and status <> 'Annulée') >= coalesce((s->>'capacity')::int, 10) then
    raise exception 'Ce jour est complet. Choisissez un autre jour.' using errcode = 'P0001'; end if;$o$;
  new text := $n$  if public._day_cap(d, s) = 0 then
    raise exception 'Pas de livraison ce jour-là. Choisissez un autre jour.' using errcode = 'P0001'; end if;
  if (select count(*) from public.orders where data->>'date' = d::text and status <> 'Annulée') >= public._day_cap(d, s) then
    raise exception 'Ce jour est complet. Choisissez un autre jour.' using errcode = 'P0001'; end if;$n$;
begin
  if position(new in src) > 0 then return; end if;          -- déjà fait
  if position(old in src) = 0 then raise exception 'place_order ne correspond pas à 08-securite.sql : relancez 08 puis ce fichier.'; end if;
  execute replace(src, old, new);
end $$;
