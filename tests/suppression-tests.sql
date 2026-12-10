-- Tests de « Supprimer mon compte » (lancés après securite-tests.sql, qui crée les outils t_as, t_ok…)
\set ON_ERROR_STOP 1
set client_min_messages = warning;
\echo '== Suppression de compte =='
select t_as('postgres');
update public.shop set data = jsonb_set(jsonb_set(data, '{settings,capacity}', '100'), '{settings,open}', 'true') where id = 1;
insert into auth.users values
  ('00000000-0000-0000-0000-0000000000f1', 'filleul@test.fr'),
  ('00000000-0000-0000-0000-0000000000f2', 'parrain2@test.fr');
insert into public.profiles(id, name, phone, data) values
  ('00000000-0000-0000-0000-0000000000f2', 'Parrain2', '0600000009', '{"code":"FRUWA-PPPP"}'),
  ('00000000-0000-0000-0000-0000000000f1', 'Filleul', '0611111111',
   '{"code":"FRUWA-FFFF","referredBy":"00000000-0000-0000-0000-0000000000f2","ref":"FRUWA-PPPP","addresses":[{"id":"x","address":"1 rue secrète"}]}');

select t_as('filleul');
select t_order(('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"' || t_date(2) || '","address":"1 rue secrète","city":"Toulon","cp":"83000","phone":"0611111111","pay":"Espèces","notes":"code porte 1234"}')::jsonb);
select t_fail('select public.delete_my_account()', 'commande en cours', 'refusé avec une commande en cours');

select t_as('postgres');
update public.orders set status = 'Livrée', data = data || '{"payment":"Confirmé"}' where user_id = '00000000-0000-0000-0000-0000000000f1';
create temp table t_before as select public._fw_balance('00000000-0000-0000-0000-0000000000f2') as fw;
grant select on t_before to authenticated;
select t_ok((select fw from t_before) = 50, 'avant : le parrain a 50 Fruwies grâce au filleul');
insert into public.reviews(order_id, user_id, stars, text)
  select id, user_id, 5, 'Super, j''habite 1 rue secrète' from public.orders where user_id = '00000000-0000-0000-0000-0000000000f1';

select t_as('anon');
select t_fail('select public.delete_my_account()', 'permission denied', 'visiteur non connecté : refusé');
select t_as('livreur');
select t_fail('select public.delete_my_account()', 'équipe', 'compte de l''équipe : refusé');
select t_as('autre');
select t_ok((select count(*) from public.orders where user_id = '00000000-0000-0000-0000-0000000000f1') = 0, 'un autre client ne voit pas les commandes du filleul');

select t_as('filleul');
select public.delete_my_account();

select t_as('postgres');
select t_ok(not exists (select 1 from auth.users where email = 'filleul@test.fr'), 'compte de connexion supprimé');
select t_ok(not exists (select 1 from public.profiles where name = 'Filleul'), 'profil (nom, téléphone, adresses) supprimé');
select t_ok((select count(*) from public.orders where data->>'notes' = '' and data->>'address' = '' and data->>'phone' = '' and data->>'email' = ''
             and user_id is null and status = 'Livrée' and (data->>'sub')::int > 0) = 1, 'commande gardée pour la comptabilité, sans coordonnées');
select t_ok(not exists (select 1 from public.orders where data::text ilike '%secrète%' or data::text ilike '%0611111111%' or data::text ilike '%1234%'), 'plus aucune trace de l''adresse, du téléphone ni de la note');
select t_ok(exists (select 1 from public.reviews where user_id is null and stars = 5 and text = ''), 'avis : texte effacé, note gardée');
select t_ok(public._fw_balance('00000000-0000-0000-0000-0000000000f2') = (select fw from t_before), 'le parrain garde ses Fruwies');
select t_as('parrain2');
select t_ok(public.my_fruwies() = (select fw from t_before), 'solde du parrain inchangé vu par lui');
select t_as('postgres');
\echo '== Suppression de compte : tous les tests sont passés =='

\echo '== Notifications iPhone (jetons) =='
select t_as('client');
select public.claim_push_token(repeat('ab', 32));
select t_ok((select count(*) from public.push_native where user_id = '00000000-0000-0000-0000-00000000000a') = 1, 'le client enregistre le jeton de son iPhone');
select t_fail($$select public.claim_push_token('<script>')$$, 'invalide', 'jeton bizarre refusé');
select t_fail($$insert into public.push_native(token, user_id) values (repeat('cd', 32), '00000000-0000-0000-0000-00000000000c')$$, 'row-level security', 'impossible d''enregistrer un jeton au nom d''un autre');
select t_as('autre');
select t_ok((select count(*) from public.push_native) = 0, 'un autre client ne voit pas les jetons');
select public.claim_push_token(repeat('ab', 32));
select t_as('client');
select t_ok((select count(*) from public.push_native) = 0, 'même iPhone, autre compte connecté : le jeton change de compte');
select t_as('anon');
select t_fail($$select * from public.push_native$$, 'permission denied', 'visiteur : aucun accès aux jetons');
select t_as('postgres');
\echo '== Notifications iPhone : tests passés =='

\echo '== Téléphone obligatoire pour commander =='
select t_as('postgres');
insert into auth.users values ('00000000-0000-0000-0000-0000000000f3', 'sanstel@test.fr');
insert into public.profiles(id, name, phone, data) values ('00000000-0000-0000-0000-0000000000f3', 'Sans tel', '', '{}');
select t_as('sanstel');
select t_fail($$select t_order(('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"' || t_date(2) || '","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')::jsonb)$$, 'numéro de téléphone', 'commande refusée sans numéro de téléphone');
select t_ok(t_order(('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"' || t_date(2) || '","address":"a","city":"Toulon","cp":"83000","phone":"06 22 33 44 55","pay":"Espèces"}')::jsonb)->'data'->>'phone' = '06 22 33 44 55', 'avec un numéro : commande acceptée, numéro enregistré pour le livreur');
select t_as('postgres');

\echo '== Limites par jour (cours) =='
select t_as('postgres');
insert into auth.users values ('00000000-0000-0000-0000-0000000000f4', 'cours@test.fr');
insert into public.profiles(id, name, phone, data) values ('00000000-0000-0000-0000-0000000000f4', 'Cours', '0633333333', '{}');
-- d1 : 0 (cours) ; d2 : 1 max ; d4 : 4 (plus que la règle générale de 2) ; d3 : fermé exceptionnellement
create temp table t_d as select t_date(1)::date as d1, t_date(2)::date as d2, t_date(3)::date as d3, t_date(4)::date as d4;
grant select on t_d to authenticated;
delete from public.orders where data->>'date' in (select unnest(array[d1, d2, d3, d4])::text from t_d);
update public.shop set data = jsonb_set(jsonb_set(data, '{settings,capacity}', '2'), '{settings,dayCaps}',
  (select jsonb_agg(case when i = extract(dow from d1)::int then '0'::jsonb when i = extract(dow from d2)::int then '1'::jsonb
                         when i = extract(dow from d4)::int then '4'::jsonb else 'null'::jsonb end order by i) from t_d, generate_series(0, 6) i))
  where id = 1;
update public.shop set data = jsonb_set(data, '{settings,closed}', (select jsonb_build_array(d3::text) from t_d)) where id = 1;
create or replace function t_cmd(d date) returns jsonb language sql as $$
  select t_order(('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"' || d || '","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')::jsonb) $$;
grant execute on function t_cmd(date) to authenticated;
select t_as('cours');
select t_fail('select t_cmd(d1) from t_d', 'Pas de livraison', 'jour à 0 (cours) : commande refusée');
select t_ok((select (t_cmd(d2)->>'id') is not null from t_d), 'jour limité à 1 : la première commande passe');
select t_fail('select t_cmd(d2) from t_d', 'complet', 'jour limité à 1 : la deuxième est refusée');
select t_fail('select t_cmd(d3) from t_d', 'Pas de livraison', 'jour fermé (examen) : commande refusée');
select t_as('postgres'); update public.orders set status = 'Annulée' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente';
select t_as('cours');
select t_ok((select count(*) from t_d, generate_series(1, 4) k where t_cmd(d4) ? 'id') = 4, 'jour à 4 (plus que la règle générale de 2) : 4 commandes acceptées');
select t_as('postgres'); update public.orders set status = 'Annulée' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente';
insert into public.orders(user_id, status, data) select '00000000-0000-0000-0000-0000000000f4', 'En attente', jsonb_build_object('date', d4::text, 'phone', '0600000000') from t_d, generate_series(1, 4);
select t_as('cours');
select t_fail('select t_cmd(d4) from t_d', 'complet', 'jour à 4 : la cinquième est refusée');
select t_as('postgres');
update public.shop set data = data #- '{settings,closed}' where id = 1;
update public.orders set status = 'Annulée' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente';
select t_as('cours');
select t_ok((select (t_cmd(d3)->>'id') is not null from t_d), 'jour rouvert : commande acceptée');
select t_as('postgres');
\echo '== Limites par jour : tests passés =='

\echo '== Créneaux horaires =='
select t_as('postgres');
create temp table t_s as select t_date(5)::date as d5, t_date(0)::date as d0;
grant select on t_s to authenticated;
update public.orders set status = 'Annulée' where data->>'date' in (select unnest(array[d5, d0])::text from t_s);
-- d5 : « 18:00-20:00 » max 1 et « 20:00-21:30 » sans max ; un créneau réservé à un autre jour ; d0 : aucun créneau
update public.shop set data = jsonb_set(data, '{settings,slots}', (select jsonb_build_array(
  jsonb_build_object('from', '18:00', 'to', '20:00', 'days', jsonb_build_array(extract(dow from d5)::int), 'cap', 1),
  jsonb_build_object('from', '20:00', 'to', '21:30', 'days', '[]'::jsonb, 'cap', null),
  jsonb_build_object('from', '09:00', 'to', '10:00', 'days', jsonb_build_array(((extract(dow from d5)::int + 1) % 7)), 'cap', null)) from t_s)) where id = 1;
-- d0 : un seul créneau (celui sans jour), on le retire pour d0 en le limitant à d5
update public.shop set data = jsonb_set(data, '{settings,slots,1,days}', (select jsonb_build_array(extract(dow from d5)::int) from t_s)) where id = 1;
create or replace function t_slot(d date, k text) returns jsonb language sql as $$
  select t_order(('{"items":[{"id":"pomme","unit":"kg","q":1000}],"date":"' || d || '","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"'
    || coalesce(',"slot":' || to_json(k)::text, '') || '}')::jsonb) $$;
grant execute on function t_slot(date, text) to authenticated;
select t_as('cours');
select t_fail('select t_slot(d5, null) from t_s', 'Choisissez un créneau', 'jour avec créneaux : commande sans créneau refusée');
select t_fail($$select t_slot(d5, '09:00-10:00') from t_s$$, 'Choisissez un créneau', 'créneau d''un autre jour refusé');
select t_fail($$select t_slot(d5, '18:00-19:00') from t_s$$, 'Choisissez un créneau', 'créneau inventé refusé');
select t_ok((select t_slot(d5, '18:00-20:00')->'data'->>'slot' = '18:00-20:00' from t_s), 'créneau valide : commande acceptée, créneau enregistré');
select t_fail($$select t_slot(d5, '18:00-20:00') from t_s$$, 'Ce créneau est complet', 'créneau limité à 1 : la deuxième commande est refusée');
select t_as('postgres'); update public.shop set data = jsonb_set(data, '{settings,capacity}', '5') where id = 1;
select t_as('cours');
select t_ok((select t_slot(d5, '20:00-21:30')->'data'->>'slot' = '20:00-21:30' from t_s), 'autre créneau du même jour : accepté');
select t_ok((select t_slot(d0, '20:00-21:30')->'data'->>'slot' = '' from t_s), 'jour sans créneau : le créneau envoyé est ignoré');
select t_ok((select t_slot(d0, null)->'data'->>'slot' = '' from t_s), 'jour sans créneau : commande acceptée sans créneau');
select t_as('postgres'); update public.orders set status = 'Annulée' where user_id = '00000000-0000-0000-0000-0000000000f4' and data->>'slot' = '18:00-20:00';
select t_as('cours');
select t_ok((select t_slot(d5, '18:00-20:00')->'data'->>'slot' = '18:00-20:00' from t_s), 'commande annulée : la place du créneau se libère');
select t_as('postgres');
update public.shop set data = data #- '{settings,slots}' where id = 1;
\echo '== Créneaux : tests passés =='

\echo '== Stock par jour de livraison =='
select t_as('postgres');
update public.orders set status = 'Annulée' where data->>'date' in (select unnest(array[d0, d5])::text from t_s);
-- pommes : 2,5 kg au plus par jour (les melons pris à la pièce comptent par leur poids moyen) ; ananas : 3 pièces
update public.shop set data = jsonb_set(data, '{products}', (select jsonb_agg(case x->>'id' when 'pomme' then x || '{"dayMax":2500}' when 'ananas' then x || '{"dayMax":3}'
  when 'melon' then x || '{"dayMax":2000}' else x end) from jsonb_array_elements(data->'products') x)) where id = 1;
create or replace function t_items(d date, items text) returns jsonb language sql as $$
  select t_order(('{"items":' || items || ',"date":"' || d || '","address":"a","city":"Toulon","cp":"83000","pay":"Espèces"}')::jsonb) $$;
grant execute on function t_items(date, text) to authenticated;
select t_as('cours');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_ok((select (t_items(d0, '[{"id":"pomme","unit":"kg","q":1000}]')->>'id') is not null from t_s), 'pommes : 1 kg accepté (max 2,5 kg)');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_ok((select (t_items(d0, '[{"id":"pomme","unit":"kg","q":1000}]')->>'id') is not null from t_s), 'pommes : encore 1 kg accepté');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_fail($$select t_items(d0, '[{"id":"pomme","unit":"kg","q":1000}]') from t_s$$, 'il ne reste que 500 g', 'pommes : 1 kg de plus refusé, il reste 500 g');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_ok((select (t_items(d0, '[{"id":"pomme","unit":"kg","q":500}]')->>'id') is not null from t_s), 'pommes : les 500 g restants acceptés');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_fail($$select t_items(d0, '[{"id":"pomme","unit":"kg","q":100}]') from t_s$$, 'plus disponible pour ce jour', 'pommes : plus rien ce jour-là');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_ok((select (t_items(d5, '[{"id":"pomme","unit":"kg","q":1000}]')->>'id') is not null from t_s), 'pommes : un autre jour reste possible');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_ok((select (t_items(d0, '[{"id":"ananas","unit":"piece","q":3}]')->>'id') is not null from t_s), 'ananas : 3 pièces acceptées (max 3)');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_fail($$select t_items(d0, '[{"id":"ananas","unit":"piece","q":1}]') from t_s$$, 'Ananas : plus disponible', 'ananas : la 4e pièce refusée');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_fail($$select t_items(d0, '[{"id":"melon","unit":"piece","q":3}]') from t_s$$, 'il ne reste que 2 kg', 'melon pris à la pièce : 3 × 1 kg prévus refusés (max 2 kg)');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_ok((select (t_items(d0, '[{"id":"melon","unit":"piece","q":2}]')->>'id') is not null from t_s), 'melon pris à la pièce : 2 × 1 kg acceptés');
select t_as('postgres'); update public.orders set status = 'Annulée' where data->>'date' in (select d0::text from t_s) and data->'items'->0->>'id' = 'pomme' and data->'items'->0->>'q' = '500';
select t_as('cours');
select t_as('postgres'); update public.orders set status = 'À préparer' where user_id = '00000000-0000-0000-0000-0000000000f4' and status = 'En attente'; select t_as('cours');
select t_ok((select (t_items(d0, '[{"id":"pomme","unit":"kg","q":500}]')->>'id') is not null from t_s), 'commande annulée : la quantité se libère');
select t_as('postgres');
update public.shop set data = jsonb_set(data, '{products}', (select jsonb_agg(x - 'dayMax') from jsonb_array_elements(data->'products') x)) where id = 1;
\echo '== Stock par jour : tests passés =='

\echo '== Modification de commande par le client =='
select t_as('postgres');
insert into auth.users values ('00000000-0000-0000-0000-0000000000f5', 'modif@test.fr');
insert into public.profiles(id, name, phone, data) values ('00000000-0000-0000-0000-0000000000f5', 'Modif', '0644444444', '{}');
insert into public.fw_adjust(user_id, delta, reason) values ('00000000-0000-0000-0000-0000000000f5', 100, 'test');
update public.shop set data = jsonb_set(data, '{settings,capacity}', '10') where id = 1;
update public.orders set status = 'Annulée' where data->>'date' in (select unnest(array[d0, d5])::text from t_s);
create temp table t_m(id bigint, created text); grant all on t_m to authenticated;
create or replace function t_req(d date, items text, extra text default '') returns jsonb language sql as $$
  select ('{"items":' || items || ',"date":"' || d || '","address":"1 rue A","city":"Toulon","cp":"83000","pay":"Espèces"' || extra || '}')::jsonb $$;
grant execute on function t_req(date, text, text) to authenticated;
select t_as('modif');
insert into t_m select (r->>'id')::bigint, r->'data'->>'created' from (select t_order(t_req(d0, '[{"id":"pomme","unit":"kg","q":2000}]', ',"fwUse":100')) r from t_s) x;
select t_ok((select public.my_fruwies() = 0), 'commande avec 100 Fruwies : solde à 0');
select t_ok((select (public.modify_order(id, t_req(d0, '[{"id":"pomme","unit":"kg","q":2000},{"id":"ananas","unit":"piece","q":1}]', ',"fwUse":100,"address":"2 rue B","pay":"Carte (terminal)"'))->>'id')::bigint = id from t_m, t_s),
  'modification acceptée, même numéro de commande (les 100 Fruwies déjà utilisés restent utilisables)');
select t_ok((select count(*) = 1 and bool_and(data->>'sub' = '990' and data->>'address' = '2 rue B' and data->>'pay' = 'Carte (terminal)'
  and data->>'modified' is not null and data->>'created' = (select created from t_m, t_s) and status = 'En attente' and data->'log'->0->>'text' = 'Commande modifiée par le client')
  from public.orders where user_id = '00000000-0000-0000-0000-0000000000f5'), 'produits, adresse et paiement mis à jour ; prix recalculé (7 € + 2,90 €) ; date de création gardée ; historique');
select t_ok((select public.my_fruwies() = 0), 'Fruwies : pas de double déduction');
select t_ok((select (public.modify_order(id, t_req(d5, '[{"id":"pomme","unit":"kg","q":1000}]'))->'data'->>'date') = (select d5::text from t_s) from t_m, t_s), 'changer de jour : accepté');
select t_ok((select public.my_fruwies() = 100), 'Fruwies retirés de la commande : rendus au client');
select t_fail($$select public.modify_order(id, t_req(d5, '[]')) from t_m, t_s$$, 'Panier vide', 'vider la commande (= l''annuler) : refusé');
select t_ok((select status = 'En attente' and data->>'sub' = '350' from public.orders where id = (select id from t_m, t_s)), 'après un refus : la commande reste inchangée');
-- jour complet : la commande elle-même ne compte pas
select t_as('postgres'); update public.shop set data = jsonb_set(data, '{settings,capacity}', '1') where id = 1;
update public.orders set status = 'Annulée' where data->>'date' = (select d5::text from t_s) and id <> (select id from t_m, t_s);
select t_as('modif');
select t_ok((select (public.modify_order(id, t_req(d5, '[{"id":"pomme","unit":"kg","q":1500}]'))->>'id') is not null from t_m, t_s), 'jour limité à 1 et déjà pris par cette commande : modification acceptée');
select t_as('postgres'); update public.shop set data = jsonb_set(data, '{settings,capacity}', '10') where id = 1;
-- après l'heure limite de 21 h, le jour déjà choisi reste modifiable (jusqu'à minuit la veille)
update public.orders set data = jsonb_set(data, '{date}', to_jsonb((now() at time zone 'Europe/Paris')::date + 1)) where id = (select id from t_m, t_s);
update public.shop set data = jsonb_set(data, '{settings,cutoff}', '0') where id = 1;
select t_as('modif');
select t_fail($$select t_order(t_req((now() at time zone 'Europe/Paris')::date + 1, '[{"id":"pomme","unit":"kg","q":1000}]'))$$, 'plus disponible', 'après 21 h : nouvelle commande pour demain refusée');
select t_ok((select (public.modify_order(id, t_req((now() at time zone 'Europe/Paris')::date + 1, '[{"id":"pomme","unit":"kg","q":500}]'))->'data'->>'sub') = '175' from t_m, t_s), 'après 21 h : la commande de demain reste modifiable');
select t_as('postgres'); update public.shop set data = jsonb_set(data, '{settings,cutoff}', '21') where id = 1;
-- trop tard, mauvais statut, pas la sienne
update public.orders set data = jsonb_set(data, '{date}', to_jsonb((now() at time zone 'Europe/Paris')::date)) where id = (select id from t_m, t_s);
select t_as('modif');
select t_fail($$select public.modify_order(id, t_req(d5, '[{"id":"pomme","unit":"kg","q":1000}]')) from t_m, t_s$$, 'Trop tard', 'jour de livraison commencé (après minuit) : modification refusée');
select t_as('postgres'); update public.orders set data = jsonb_set(data, '{date}', (select to_jsonb(d5::text) from t_s)), status = 'En livraison' where id = (select id from t_m, t_s);
select t_as('modif');
select t_fail($$select public.modify_order(id, t_req(d5, '[{"id":"pomme","unit":"kg","q":1000}]')) from t_m, t_s$$, 'ne peut plus être modifiée', 'commande en livraison : refusé');
select t_as('postgres'); update public.orders set status = 'En attente' where id = (select id from t_m, t_s);
select t_as('cours');
select t_fail($$select public.modify_order(id, t_req(d5, '[{"id":"pomme","unit":"kg","q":1000}]')) from t_m, t_s$$, 'introuvable', 'commande d''un autre client : refusé');
do $$ begin update public.orders set status = 'Annulée' where id = (select id from t_m); exception when others then null; end $$;
select t_as('modif');
do $$ begin update public.orders set status = 'Annulée' where id = (select id from t_m); exception when others then null; end $$;
select t_as('postgres');
select t_ok((select status = 'En attente' from public.orders where id = (select id from t_m)), 'ni le client ni un autre ne peuvent l''annuler');
select t_as('anon');
select t_fail($$select public.modify_order(1, '{}'::jsonb)$$, 'permission denied', 'visiteur : refusé');
select t_as('postgres');
\echo '== Modification de commande : tests passés =='
