-- FRUWA · produits au poids par tranches de 50 g (au lieu de 100 g)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 16-code-livraison.sql.

-- Écriture des poids avec deux décimales : « 1,25 kg » (avant : arrondi à « 1,3 kg »)
create or replace function public._kg(g int) returns text
language sql immutable set search_path = '' as $$
  select case when g < 1000 then g || ' g'
    else replace(trim(trailing '.' from trim(trailing '0' from to_char(round(g / 1000.0, 2), 'FM999990.00'))), '.', ',') || ' kg' end
$$;

-- place_order : quantités de 50 g à 50 kg, par tranches de 50 g
do $$
declare src text := pg_get_functiondef('public.place_order(jsonb)'::regprocedure);
  old text := $o$if q is null or q < 100 or q > 50000 or q % 100 <> 0 then$o$;
  new text := $n$if q is null or q < 50 or q > 50000 or q % 50 <> 0 then$n$;
begin
  if position(new in src) > 0 then return; end if;          -- déjà fait
  if position(old in src) = 0 then raise exception 'place_order ne correspond pas à 08-securite.sql : relancez 08, 15 puis ce fichier.'; end if;
  execute replace(src, old, new);
end $$;
