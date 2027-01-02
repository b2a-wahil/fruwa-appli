-- Tests de la date d'ouverture (21-ouverture.sql). À lancer après securite-tests.sql (mêmes outils et données).
\set ON_ERROR_STOP 1
set client_min_messages = warning;
\echo '== Ouverture : commandes refusées avant la date =='
select t_as('postgres');
update public.shop set data = jsonb_set(data, '{settings,openAt}', to_jsonb(to_char((now() + interval '3 days') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS".000Z"'))) where id = 1;
update public.shop set data = jsonb_set(jsonb_set(data, '{settings,open}', 'true'), '{settings,capacity}', '100') where id = 1;
select t_as('autre');
select t_fail($$select t_order(jsonb_build_object('items','[{"id":"pomme","unit":"kg","q":1000,"c":1}]'::jsonb,'date',t_date(0),'address','1 rue Test','city','Toulon','cp','83000','pay','Espèces'))$$,
  'La prise de commande ouvre le', 'un client ne peut pas commander avant la date d''ouverture');
select t_as('postgres');
insert into public.profiles(id, name, phone, data) values ('00000000-0000-0000-0000-00000000000e', 'Admin', '0600000009', '{"code":"FRUWA-EEEE"}') on conflict (id) do nothing;
select t_as('admin');
select t_ok((t_order(jsonb_build_object('items','[{"id":"pomme","unit":"kg","q":1000,"c":1}]'::jsonb,'date',t_date(0),'address','1 rue Test','city','Toulon','cp','83000','pay','Espèces'))->'data'->>'status') = 'En attente',
  'l''administrateur peut passer une commande de test avant l''ouverture');
select t_as('postgres');
update public.shop set data = jsonb_set(data, '{settings,openAt}', to_jsonb(to_char((now() - interval '1 minute') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS".000Z"'))) where id = 1;
select t_as('autre');
select t_ok((t_order(jsonb_build_object('items','[{"id":"pomme","unit":"kg","q":1000,"c":1}]'::jsonb,'date',t_date(0),'address','1 rue Test','city','Toulon','cp','83000','pay','Espèces'))->'data'->>'status') = 'En attente',
  'après la date d''ouverture, la commande passe');
select t_as('postgres');
update public.shop set data = jsonb_set(data, '{settings,openAt}', 'null') where id = 1;
select t_as('autre');
select t_ok((t_order(jsonb_build_object('items','[{"id":"pomme","unit":"kg","q":1000,"c":1}]'::jsonb,'date',t_date(0),'address','1 rue Test','city','Toulon','cp','83000','pay','Espèces'))->'data'->>'status') = 'En attente',
  'sans date (ouvrir maintenant), la commande passe');
select t_as('postgres');
