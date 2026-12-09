-- FRUWA · créneaux horaires de livraison (choisis par l'administrateur dans Admin › Réglages)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 12-limites-par-jour.sql.
-- Réglage : slots = liste de { from:'HH:MM', to:'HH:MM', days:[0..6] (0 = dimanche ; vide = tous les jours), cap:nombre ou null }.
-- Sans créneau pour un jour, la commande garde seulement le jour (slot = '').

-- Vérifie le créneau k demandé pour le jour d ; renvoie le créneau retenu ('' si aucun créneau ce jour-là)
create or replace function public._slot_for(k text, d date, s jsonb) returns text
language plpgsql stable set search_path = '' as $$
declare x jsonb; found jsonb;
begin
  for x in select v from jsonb_array_elements(case when jsonb_typeof(s->'slots') = 'array' then s->'slots' else '[]'::jsonb end) v loop
    if coalesce(x->>'from', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(x->>'to', '') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
       or (x->>'from') >= (x->>'to') then continue; end if;
    if jsonb_typeof(x->'days') = 'array' and jsonb_array_length(x->'days') > 0
       and not (x->'days') @> to_jsonb((extract(dow from d))::int) then continue; end if;
    if found is null then found := '[]'::jsonb; end if;
    if (x->>'from') || '-' || (x->>'to') = coalesce(k, '') then found := x; end if;
  end loop;
  if found is null then return ''; end if;                        -- aucun créneau ce jour-là
  if jsonb_typeof(found) = 'array' then raise exception 'Choisissez un créneau horaire.' using errcode = 'P0001'; end if;
  if jsonb_typeof(found->'cap') = 'number' and (select count(*) from public.orders
       where data->>'date' = d::text and data->>'slot' = k and status <> 'Annulée') >= (found->>'cap')::numeric then
    raise exception 'Ce créneau est complet. Choisissez-en un autre.' using errcode = 'P0001'; end if;
  return k;
end $$;
revoke all on function public._slot_for(text, date, jsonb) from public, anon, authenticated;

-- place_order (08-securite.sql) : enregistre le créneau vérifié dans la commande
do $$
declare src text := pg_get_functiondef('public.place_order(jsonb)'::regprocedure);
  old text := $o$'repl', repl, 'email', coalesce(email, '')$o$;
  new text := $n$'repl', repl, 'slot', public._slot_for(p->>'slot', d, s), 'email', coalesce(email, '')$n$;
begin
  if position(new in src) > 0 then return; end if;          -- déjà fait
  if position(old in src) = 0 then raise exception 'place_order ne correspond pas à 08-securite.sql : relancez 08 puis ce fichier.'; end if;
  execute replace(src, old, new);
end $$;
