-- Code de livraison (lancé après securite-tests.sql et suppression-tests.sql, mêmes comptes de test)
\set ON_ERROR_STOP 1
\echo '== Code de livraison =='
select t_as('client');
create temp table t_c as select (r->>'id')::bigint id from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":1000}]'::jsonb,
  'date', t_date(2), 'address', '1 rue Test', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces')) r;
grant select on t_c to anon, authenticated;
select t_ok((select code ~ '^[0-9]{4}$' from public.delivery_codes where order_id = (select id from t_c)), 'le client voit le code à 4 chiffres de sa commande');
select t_ok(not ((select data from public.orders where id = (select id from t_c)) ? 'dcode'), 'le code n''est pas écrit dans la commande');
select t_fail($$select tries from public.delivery_codes$$, 'permission denied', 'le client ne voit pas le nombre d''essais');
select t_fail($$select public.check_delivery_code((select id from t_c), '0000')$$, 'Réservé à l''équipe', 'le client ne peut pas valider lui-même');
select t_fail($$select public.unlock_delivery((select id from t_c))$$, 'administrateur', 'le client ne peut pas débloquer');
select t_as('autre');
select t_ok((select count(*) from public.delivery_codes where order_id = (select id from t_c)) = 0, 'un autre client ne voit pas le code');
select t_as('livreur');
select t_ok((select count(*) from public.delivery_codes) = 0, 'le livreur ne voit pas le code');
update public.orders set data = data || '{"codeOk":{"by":"code"}}' where id = (select id from t_c);
select t_ok(not ((select data from public.orders where id = (select id from t_c)) ? 'codeOk'), 'le livreur ne peut pas écrire « code validé » lui-même');
select t_fail($$update public.orders set status = 'Livrée' where id = (select id from t_c)$$, 'Code de livraison requis', 'sans code : impossible de passer « Livrée »');
select t_fail($$select public.unlock_delivery((select id from t_c))$$, 'administrateur', 'le livreur ne peut pas débloquer');
select t_as('postgres');
create temp table t_code as select code from public.delivery_codes where order_id = (select id from t_c);
grant select on t_code to authenticated;
select t_as('livreur');
select t_ok((public.check_delivery_code((select id from t_c), case when (select code from t_code) = '9999' then '9998' else '9999' end)->>'left')::int = 4, 'code faux : refusé, 4 essais restants');
select t_ok((public.check_delivery_code((select id from t_c), case when (select code from t_code) = '9999' then '9998' else '9999' end)->>'left')::int = 3, 'deuxième code faux : 3 essais restants');
select t_ok((r->>'ok')::boolean and r->'codeOk'->>'by' = 'code', 'bon code : validé') from public.check_delivery_code((select id from t_c), (select code from t_code)) r;
select t_ok((select data->'codeOk'->>'by' = 'code' and data->'log'->-1->>'text' = 'Code de livraison validé' from public.orders where id = (select id from t_c)), 'commande marquée « code validé » + historique');
update public.orders set status = 'Livrée', data = (data - 'codeOk') || '{"payment":"Confirmé","dcode":"1234"}' where id = (select id from t_c);
select t_ok((select status = 'Livrée' and data ? 'codeOk' and not (data ? 'dcode') from public.orders where id = (select id from t_c)), 'code validé : le livreur passe « Livrée » (codeOk gardé, code jamais enregistré)');

\echo '-- 5 essais faux puis déblocage par l''administrateur'
select t_as('client');
create temp table t_c2 as select (r->>'id')::bigint id from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":1000}]'::jsonb,
  'date', t_date(4), 'address', '1 rue Test', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces')) r;
grant select on t_c2 to authenticated;
select t_as('postgres');
update public.delivery_codes set code = '1234' where order_id = (select id from t_c2);
select t_as('livreur');
select public.check_delivery_code((select id from t_c2), '0000') from generate_series(1, 5);
select t_ok((public.check_delivery_code((select id from t_c2), '1234')->>'left')::int = 0, 'après 5 codes faux : bloqué, même avec le bon code');
select t_as('admin');
select t_ok(r->'codeOk'->>'by' = 'admin', 'l''administrateur débloque la commande') from public.unlock_delivery((select id from t_c2)) r;
select t_as('livreur');
update public.orders set status = 'Livrée' where id = (select id from t_c2);
select t_ok((select status = 'Livrée' and data->'log'->-1->>'text' like '%débloquée par l''administrateur%' from public.orders where id = (select id from t_c2)), 'après déblocage : le livreur passe « Livrée », historique « débloquée »');
select t_fail($$select public.check_delivery_code((select id from t_c2), '1234')$$, 'déjà livrée', 'commande livrée : plus de code à taper');
select t_as('postgres');
\echo '== Code de livraison : tests passés =='
\echo '== Tranches de 50 g =='
select t_as('client');
select t_ok(r->'data'->'lines'->0->>'label' = 'Pomme · 1,25 kg' and (r->'data'->>'sub')::int = 438, '1,25 kg de pommes accepté : « 1,25 kg », 4,38 €')
  from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":1250}]'::jsonb, 'date', t_date(5), 'address', '1 rue Test', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces')) r;
select t_ok((r->'data'->>'sub')::int = 18, '50 g accepté') from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":50}]'::jsonb, 'date', t_date(5), 'address', '1 rue Test', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces')) r;
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":25}],"date":"$$ || t_date(5) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'Quantité invalide', '25 g refusé');
select t_as('postgres');
\echo '== Tranches de 50 g : tests passés =='
