-- Tests de sécurité de la base FRUWA (à lancer en local avec tests/run-sql.sh puis ce fichier, JAMAIS sur Supabase)
\set ON_ERROR_STOP 1
set client_min_messages = warning;

-- ---------- outils de test ----------
create or replace function t_as(who text) returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', false);
  if who = 'anon' then perform set_config('request.jwt.claim.sub', '', false); perform set_config('role', 'anon', false);
  elsif who = 'postgres' then perform set_config('request.jwt.claim.sub', '', false);
  else perform set_config('request.jwt.claim.sub', (select id::text from auth.users where email = who || '@test.fr'), false);
       perform set_config('role', 'authenticated', false); end if;
end $$;
create or replace function t_ok(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'ÉCHEC : %', label; end if; raise warning 'OK  %', label; end $$;
create or replace function t_fail(q text, pat text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then
    if sqlerrm ilike '%' || pat || '%' then raise warning 'OK  % (refusé : %)', label, sqlerrm; return; end if;
    raise exception 'ÉCHEC : % (mauvaise erreur : %)', label, sqlerrm; end;
  raise exception 'ÉCHEC : % (accepté alors que ça devait être refusé)', label;
end $$;
create or replace function t_order(p jsonb) returns jsonb language sql as $$ select public.place_order(p) $$;
create or replace function t_date(n int) returns text language sql as $$
  select ((now() at time zone 'Europe/Paris')::date + case when extract(hour from now() at time zone 'Europe/Paris') < 21 then 1 else 2 end + n)::text $$;
grant execute on function t_as(text), t_ok(boolean, text), t_fail(text, text, text), t_order(jsonb), t_date(int) to anon, authenticated;

-- ---------- données ----------
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'client@test.fr'),
  ('00000000-0000-0000-0000-00000000000b', 'parrain@test.fr'),
  ('00000000-0000-0000-0000-00000000000c', 'autre@test.fr'),
  ('00000000-0000-0000-0000-00000000000d', 'livreur@test.fr'),
  ('00000000-0000-0000-0000-00000000000e', 'admin@test.fr');
insert into public.staff values ('00000000-0000-0000-0000-00000000000d', 'livreur'), ('00000000-0000-0000-0000-00000000000e', 'admin');
insert into public.profiles(id, name, phone, data) values
  ('00000000-0000-0000-0000-00000000000a', 'Client', '0600000000', '{"code":"FRUWA-AAAA"}'),
  ('00000000-0000-0000-0000-00000000000b', 'Parrain', '0600000001', '{"code":"FRUWA-BBBB"}'),
  ('00000000-0000-0000-0000-00000000000c', 'Autre', '0600000002', '{"code":"FRUWA-CCCC"}');
insert into public.shop(id, data) values (1, '{
  "products":[{"id":"pomme","name":"Pomme","pk":350,"pp":null,"pw":180,"visible":true},
              {"id":"ananas","name":"Ananas","pk":null,"pp":290,"pw":1200,"visible":true},
              {"id":"melon","name":"Melon","pk":400,"pp":null,"pw":1000,"visible":true},
              {"id":"cache","name":"Caché","pk":300,"visible":false},
              {"id":"fini","name":"Fini","pk":300,"out":true,"visible":true}],
  "promos":[{"code":"FRUWAETU83","type":"percent","value":10,"active":true,"end":"2027-06-30","cumul":false,"perClient":0},
            {"code":"VIEUX","type":"amount","value":300,"active":true,"end":"2020-01-01","cumul":true},
            {"code":"UNEFOIS","type":"amount","value":200,"active":true,"maxUses":1,"cumul":true}],
  "settings":{"open":true,"openAt":null,"capacity":10,"cutoff":21,"feeMode":"flat","flatFee":399,
              "baskets":[{"id":"m4","pc":3800,"kg":12,"visible":false},{"id":"f2","pc":1950,"kg":5.5,"visible":true,"set":true}]}}');

\echo '== 2/14. Commandes : prix recalculés par le serveur =='
select t_as('client');
select t_fail($$insert into public.orders(data) values ('{"sub":1}')$$, 'permission denied', 'un client ne peut plus écrire une commande directement');
select t_ok((r->'data'->>'sub')::int = 525 + 580 + 1950 and (r->'data'->>'fee')::int = 399 and r->'data'->>'status' = 'En attente',
  'prix recalculés : 1,5 kg de pommes 5,25 € + 2 ananas 5,80 € + panier moyen 19,50 € + livraison 3,99 €')
  from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":1500,"c":1},{"id":"ananas","unit":"piece","q":2,"c":1}]'::jsonb,
    'baskets', '[{"id":"f2","q":1}]'::jsonb, 'date', t_date(0), 'address', '1 rue Test', 'city', 'Toulon', 'cp', '83000',
    'pay', 'Espèces', 'sub', 1, 'fee', 0, 'welcome', 99999)) r;
select t_ok((r->'data'->'items'->0->>'est')::boolean and (r->'data'->>'sub')::int = 2 * 400,
  'pièce pesée : prix estimé = prix au kilo x poids moyen')
  from t_order(jsonb_build_object('items', '[{"id":"melon","unit":"piece","q":2}]'::jsonb, 'date', t_date(1), 'address', '1 rue Test', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces')) r;
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":125}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'Quantité invalide', 'quantité hors tranches de 50 g (125 g)');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":-1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'Quantité invalide', 'quantité négative');
select t_fail($$select t_order('{"items":[{"id":"cache","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'plus disponible', 'produit masqué');
select t_fail($$select t_order('{"items":[{"id":"fini","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'épuisé', 'produit épuisé');
select t_fail($$select t_order('{"baskets":[{"id":"m4","q":1}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'plus proposé', 'panier masqué');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000},{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'double', 'produit en double');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"2020-01-01","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'jour de livraison', 'jour passé');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"75001","pay":"Espèces"}')$$, 'zone de livraison', 'hors zone');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Bitcoin"}')$$, 'paiement', 'moyen de paiement inventé');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces","fwUse":-500}')$$, 'tranches de 100', 'Fruwies négatifs');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces","fwUse":100}')$$, 'insuffisant', 'Fruwies sans solde');

\echo '== 3. Chacun ne voit que ses données =='
select t_as('autre');
select t_ok((select count(*) from public.orders) = 0, 'un client ne voit pas les commandes des autres');
select t_ok((select count(*) from public.profiles) = 1, 'un client ne voit que son profil');
select t_ok((select count(*) from public.promos) = 0, 'un client ne peut pas lister les codes promo');
select t_ok(not ((select data from public.shop) ? 'promos'), 'la fiche publique de la boutique ne contient plus les codes promo');
select t_ok((select count(*) from public.shop_private) = 0, 'un client ne voit pas les prix d''achat');
select t_ok((select count(*) from public.fw_adjust) = 0, 'un client ne voit pas les corrections de Fruwies des autres');
update public.orders set status = 'Livrée';
select t_as('postgres');
select t_ok((select count(*) from public.orders where status = 'Livrée') = 0, 'un client ne peut pas changer le statut d''une commande');
select t_as('anon');
select t_fail('select * from public.orders', 'permission denied', 'visiteur sans compte : pas d''accès aux commandes');
select t_fail('select * from public.profiles', 'permission denied', 'visiteur sans compte : pas d''accès aux profils');
select t_fail($$select public.place_order('{}')$$, 'permission denied', 'visiteur sans compte : pas de commande');

\echo '== 13. Administration verrouillée =='
select t_as('client');
select t_fail($$insert into public.staff values ('00000000-0000-0000-0000-00000000000a', 'admin')$$, 'permission denied', 'un client ne peut pas se nommer administrateur');
update public.shop set data = '{}' where id = 1;
select t_ok((select data ? 'products' from public.shop), 'un client ne peut pas modifier la boutique');
select t_fail($$insert into public.fw_adjust(user_id, delta, reason) values ('00000000-0000-0000-0000-00000000000a', 1000, 'cadeau')$$, 'row-level security', 'un client ne peut pas s''ajouter des Fruwies');
select t_as('livreur');
select t_fail($$insert into public.fw_adjust(user_id, delta, reason) values ('00000000-0000-0000-0000-00000000000a', 1000, 'cadeau')$$, 'row-level security', 'un livreur ne peut pas ajouter des Fruwies');
select t_ok((select count(*) from public.promos) = 0, 'un livreur ne voit pas les codes promo');
select t_as('admin');
select t_ok((select count(*) from public.promos) = 3, 'l''administrateur voit les codes promo');

\echo '== 5. Profils : code de parrainage et parrain protégés =='
select t_as('client');
update public.profiles set data = data || '{"code":"<img src=x onerror=alert(1)>"}';
select t_ok((select data->>'code' from public.profiles) = 'FRUWA-AAAA', 'un client ne peut pas changer son code de parrainage');
update public.profiles set name = repeat('x', 500), data = data || '{"admin":true,"signupNotified":true}';
select t_ok((select length(name) = 80 and not (data ? 'admin') and not (data ? 'signupNotified') from public.profiles), 'nom limité à 80 caractères, champs inconnus ignorés');
select t_fail($$update public.profiles set data = data || '{"referredBy":"00000000-0000-0000-0000-00000000000b","ref":"FAUX"}'$$, 'parrainage invalide', 'faux code de parrainage');
select t_fail($$update public.profiles set data = data || '{"referredBy":"00000000-0000-0000-0000-00000000000b","ref":"FRUWA-BBBB"}'$$, 'première commande', 'parrainage après une commande');
select t_as('autre');
select t_fail($$update public.profiles set data = data || '{"referredBy":"00000000-0000-0000-0000-00000000000c","ref":"FRUWA-CCCC"}'$$, 'parrainage invalide', 'se parrainer soi-même');
update public.profiles set data = data || '{"referredBy":"00000000-0000-0000-0000-00000000000b","ref":"FRUWA-BBBB"}';
select t_ok((select data->>'referredBy' from public.profiles) = '00000000-0000-0000-0000-00000000000b', 'vrai code de parrainage accepté avant la 1re commande');
update public.profiles set data = data || '{"referredBy":"00000000-0000-0000-0000-00000000000a","ref":"FRUWA-AAAA"}';
select t_ok((select data->>'referredBy' from public.profiles) = '00000000-0000-0000-0000-00000000000b', 'le parrain ne peut plus être changé');
select t_as('postgres');
insert into auth.users values ('00000000-0000-0000-0000-00000000000f', 'nouveau@test.fr');
select t_as('nouveau');
insert into public.profiles(id, name, data) values ('00000000-0000-0000-0000-00000000000f', 'Nouveau', '{"code":"FRUWA-BBBB"}');
select t_ok((select data->>'code' <> 'FRUWA-BBBB' and data->>'code' ~ '^FRUWA-' from public.profiles), 'impossible de prendre le code de quelqu''un d''autre');

\echo '== 14. Réductions recalculées : bienvenue, code promo =='
select t_as('autre');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":10000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces","promo":"FRUWAETU83"}')$$, 'bienvenue', 'code étudiant non cumulable avec la bienvenue');
select t_ok((r->'data'->>'welcome')::int = 500 and (r->'data'->>'first')::boolean, 'réduction de bienvenue de 5 € appliquée par le serveur (1re commande parrainée)')
  from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":10000}]'::jsonb, 'date', t_date(0), 'address', 'a', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces')) r;
select t_ok((r->'data'->>'welcome')::int = 0 and (r->'data'->>'promoDisc')::int = 350, 'code étudiant : −10 % sur les produits, bienvenue déjà utilisée')
  from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":10000}]'::jsonb, 'date', t_date(0), 'address', 'a', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces', 'promo', 'fruwaetu83')) r;
select t_ok((select (public.promo_check('FRUWAETU83', 5000)->>'disc')::int = 500), 'vérification d''un code promo par le client');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces","promo":"VIEUX"}')$$, 'expiré', 'code promo expiré');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces","promo":"INVENTE"}')$$, 'existe pas', 'code promo inventé');
select t_ok((r->'data'->>'promoDisc')::int = 200, 'code à usage unique : 1re utilisation') from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":1000}]'::jsonb, 'date', t_date(0), 'address', 'a', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces', 'promo', 'UNEFOIS')) r;
select t_as('client');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces","promo":"UNEFOIS"}')$$, 'maximum', 'code à usage unique déjà utilisé par quelqu''un d''autre');
select count(t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":1000}]'::jsonb, 'date', t_date(3), 'address', 'a', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces'))) from generate_series(1, 3) \g /dev/null
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(0) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, '5 commandes', 'limite de 5 commandes en attente');

\echo '== 14b. Livreur : seulement statut, paiement et pesée =='
select t_as('livreur');
select t_ok((select count(*) from public.orders) >= 6, 'le livreur voit toutes les commandes');
update public.orders set data = data || '{"sub":1,"fwDisc":99999}' where id = 1;
select t_ok((select (data->>'sub')::int = 3055 and (data->>'fwDisc')::int = 0 from public.orders where id = 1), 'un livreur ne peut pas changer le montant (recalculé par le serveur)');
select t_fail($$update public.orders set data = data || '{"fee":0}' where id = 1$$, 'que le statut', 'un livreur ne peut pas changer la livraison');
select t_fail($$update public.orders set data = data || '{"refunded":500}' where id = 1$$, 'que le statut', 'un livreur ne peut pas rembourser');
select t_fail($$update public.orders set status = 'Annulée' where id = 1$$, 'administrateur', 'un livreur ne peut pas annuler');
update public.orders set status = 'En livraison', data = data || '{"rid":1,"id":"F-1001","acc":"x","review":{"stars":5}}' where id = 1;
select t_ok((select status = 'En livraison' and not (data ? 'rid') and not (data ? 'review') from public.orders where id = 1), 'le livreur change le statut (champs d''affichage ignorés)');
-- pesée : 2 melons pesés 2 100 g au total à 4 €/kg = 8,40 €
select t_fail($$update public.orders set data = jsonb_set(data, '{items,0}', (data->'items'->0) || '{"wr":2100,"c":1}') where id = 2$$, 'Pesée invalide', 'pesée avec un faux prix');
update public.orders set data = jsonb_set(data, '{items,0}', (data->'items'->0) || '{"wr":2100,"c":840}') || '{"sub":1}' where id = 2;
select t_ok((select (data->>'sub')::int = 840 from public.orders where id = 2), 'pesée juste : total recalculé par le serveur (8,40 €)');
select t_as('postgres'); create temp table t_dc1 as select code from public.delivery_codes where order_id = 1; grant select on t_dc1 to authenticated;
select t_as('livreur');
select t_ok((public.check_delivery_code(1, (select code from t_dc1))->>'ok')::boolean, 'le livreur tape le code donné par le client');
update public.orders set data = data || '{"payment":"Confirmé"}', status = 'Livrée' where id = 1;
select t_fail($$update public.orders set data = data || '{"payment":"En attente"}' where id = 1$$, 'déjà confirmé', 'un livreur ne peut pas annuler un paiement');
select t_fail($$update public.orders set status = 'En attente' where id = 1$$, 'déjà livrée', 'une commande livrée ne revient pas en arrière');

\echo '== Fruwies calculés par le serveur =='
select t_as('client');
select t_ok(public.my_fruwies() = ceil((525 + 580 + 1950) / 100.0)::int, 'solde = 1 Fruwie par euro payé après livraison (31)');
select t_as('admin');
select t_fail($$update public.orders set status = 'Annulée' where id = 1$$, 'déjà livrée', 'même l''administrateur ne peut pas annuler une commande livrée');
insert into public.fw_adjust(user_id, delta, reason) values ('00000000-0000-0000-0000-00000000000a', 100, 'test');
select t_as('postgres');
update public.orders set status = 'Annulée' where user_id = '00000000-0000-0000-0000-00000000000a' and id <> 1;
select t_as('client');
select t_ok(public.my_fruwies() = 131, 'correction de l''administrateur comptée (131)');
select t_ok((r->'data'->>'fwDisc')::int = 500 and (r->'data'->>'fwUse')::int = 100, '100 Fruwies = 5 € de réduction')
  from t_order(jsonb_build_object('items', '[{"id":"pomme","unit":"kg","q":2000}]'::jsonb, 'date', t_date(2), 'address', 'a', 'city', 'Toulon', 'cp', '83000', 'pay', 'Espèces', 'fwUse', 100)) r;
select t_ok(public.my_fruwies() = 31, 'Fruwies retirés du solde à la commande');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":2000}],"date":"$$ || t_date(2) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces","fwUse":100}')$$, 'insuffisant', 'impossible de réutiliser les mêmes Fruwies');

\echo '== Autres limites =='
select t_as('client');
select t_fail($$insert into public.push_subs(endpoint, sub) values ('http://attaquant.example/x', '{}')$$, 'push_subs_endpoint_ok', 'adresse de notification non https refusée');
select t_as('admin');
update public.orders set status = 'Annulée' where id = 3;
select t_fail($$update public.orders set data = data || '{"sub":1}' where id = 3$$, 'annulée', 'une commande annulée ne se modifie plus');
select t_as('postgres');
update public.shop set data = data || '{"settings":{"capacity":1,"open":true}}' where id = 1;
select t_as('parrain');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(2) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'complet', 'jour complet');
select t_as('postgres');
update public.shop set data = data || '{"settings":{"open":false}}' where id = 1;
select t_as('parrain');
select t_fail($$select t_order('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"$$ || t_date(3) || $$","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')$$, 'fermées', 'commandes fermées');
select t_as('postgres');
\echo '== Tous les tests de la base sont passés =='
