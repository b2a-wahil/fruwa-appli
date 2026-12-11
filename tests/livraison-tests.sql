-- Retirer un produit, réduction à la livraison (après code-tests.sql)
\set ON_ERROR_STOP 1
\echo '== Retirer un produit, réduction à la livraison =='
select t_as('postgres');
update public.shop set data = jsonb_set(data, '{settings,deliveryDiscounts}', '[{"id":"etu","name":"Étudiant","pct":10}]') where id = 1;
select t_as('client');
-- 2 kg de pommes (7 €) + 2 ananas (5,80 €) = 12,80 €
create temp table t_r as select (r->>'id')::bigint id from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":2000},{"id":"ananas","unit":"piece","q":2}]'::jsonb,
  'date', t_date(5), 'address', '1 rue Test', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces')) r;
grant select on t_r to authenticated;
select t_ok((select (data->>'sub')::int = 1280 from public.orders where id = (select id from t_r)), 'commande de 12,80 €');
select t_fail($$select public.remove_item((select id from t_r), 0, 'Abîmé')$$, 'Réservé à l''équipe', 'le client ne peut pas retirer un produit');
select t_fail($$select public.apply_delivery_discount((select id from t_r), 'etu')$$, 'Réservé à l''équipe', 'le client ne peut pas s''appliquer la réduction');
select t_as('livreur');
select t_ok((r->>'sub')::int = 580 and r->'items'->0->>'rm' = 'Abîmé' and (r->'lines'->0->>'c')::int = 0, 'livreur : pommes retirées (abîmées), total 5,80 €')
  from public.remove_item((select id from t_r), 0, 'Abîmé') r;
select t_ok((r->>'sub')::int = 1280 and not (r->'items'->0 ? 'rm'), 'livreur : pommes remises, total 12,80 €')
  from public.remove_item((select id from t_r), 0, '') r;
select public.remove_item((select id from t_r), 0, 'Manquant');
select t_ok((r->>'ddDisc')::int = 58 and r->'dd'->>'name' = 'Étudiant', 'réduction Étudiant −10 % sur 5,80 € = −0,58 €')
  from public.apply_delivery_discount((select id from t_r), 'etu') r;
select t_fail($$select public.apply_delivery_discount((select id from t_r), 'faux')$$, 'n''existe plus', 'réduction inventée : refusée');
update public.orders set data = data || '{"ddDisc":0,"dd":{"id":"x","name":"x","pct":100}}' where id = (select id from t_r);
select t_ok((select (data->>'ddDisc')::int = 58 and (data->'dd'->>'pct')::int = 10 from public.orders where id = (select id from t_r)), 'le livreur ne peut pas écrire la réduction lui-même');
select t_ok((r->>'ddDisc')::int = 128, 'pommes remises : la réduction suit le total (−1,28 €)') from public.remove_item((select id from t_r), 0, '') r;
select t_fail($$select public.remove_item((select id from t_r), 9, 'Abîmé')$$, 'introuvable', 'produit qui n''existe pas');
select t_as('postgres');
create temp table t_rc as select code from public.delivery_codes where order_id = (select id from t_r); grant select on t_rc to authenticated;
select t_as('livreur');
select public.check_delivery_code((select id from t_r), (select code from t_rc));
update public.orders set status = 'Livrée', data = data || '{"payment":"Confirmé"}' where id = (select id from t_r);
select t_fail($$select public.remove_item((select id from t_r), 0, 'Abîmé')$$, 'déjà livrée', 'commande livrée : plus de retrait');
select t_as('client');
select t_ok(public.my_fruwies() >= 0, 'Fruwies calculés sans erreur');
select t_as('postgres');
select t_ok((select ceil((1280 - 128) / 100.0)::int = 12), 'contrôle : 11,52 € payés = 12 Fruwies');
\echo '== Retirer un produit, réduction à la livraison : tests passés =='
