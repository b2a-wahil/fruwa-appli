-- FRUWA · code de livraison
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 15-modifier-commande.sql.
--
-- Chaque commande reçoit un code à 4 chiffres tiré au hasard. Seul le client le voit (onglet Commandes).
-- À la livraison, le client donne le code, le livreur le tape : la commande peut alors passer « Livrée ».
-- Le livreur ne voit jamais le code. Après 5 codes faux, la commande est bloquée.
-- L'administrateur peut débloquer une commande (client sans téléphone, code perdu…) depuis son compte.

create table if not exists public.delivery_codes (
  order_id bigint primary key references public.orders(id) on delete cascade,
  code text not null check (code ~ '^[0-9]{4}$'),
  tries int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.delivery_codes enable row level security;
revoke all on public.delivery_codes from anon, authenticated;
grant select (order_id, code) on public.delivery_codes to authenticated;
-- Le client voit le code de ses commandes, et personne d'autre (ni livreur, ni administrateur)
drop policy if exists "code de livraison : le client voit le sien" on public.delivery_codes;
create policy "code de livraison : le client voit le sien" on public.delivery_codes for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));

create or replace function public._new_delivery_code() returns text
language sql volatile set search_path = '' as $$
  select lpad(floor(random() * 10000)::int::text, 4, '0') $$;

-- Un code pour chaque nouvelle commande
create or replace function public.orders_make_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.delivery_codes(order_id, code) values (new.id, public._new_delivery_code()) on conflict do nothing;
  return new;
end $$;
drop trigger if exists orders_make_code on public.orders;
create trigger orders_make_code after insert on public.orders
  for each row execute function public.orders_make_code();

-- Commandes déjà en cours : elles reçoivent aussi un code
insert into public.delivery_codes(order_id, code)
  select id, public._new_delivery_code() from public.orders where status not in ('Livrée', 'Annulée')
  on conflict do nothing;

-- Protection : passe avant orders_guard (ordre alphabétique des déclencheurs)
--  · le code ne s'enregistre jamais dans la commande (que le livreur peut lire)
--  · « codeOk » (code validé ou commande débloquée) ne s'écrit que par les deux fonctions ci-dessous
--  · un livreur ne peut pas passer une commande en « Livrée » sans code validé
create or replace function public.orders_code_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.data := coalesce(new.data, '{}'::jsonb) - 'dcode';
  if coalesce(current_setting('fruwa.code_set', true), '') <> '1' then
    new.data := new.data - 'codeOk';
    if old.data ? 'codeOk' then new.data := new.data || jsonb_build_object('codeOk', old.data->'codeOk'); end if;
  end if;
  if auth.uid() is null then return new; end if;
  if new.status = 'Livrée' and old.status is distinct from 'Livrée' and not (old.data ? 'codeOk')
     and coalesce(public.staff_role(), '') <> 'admin'
     and exists (select 1 from public.delivery_codes where order_id = old.id) then
    raise exception 'Code de livraison requis : demandez le code au client, ou à l''administrateur de débloquer la commande.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists orders_code_guard on public.orders;
create trigger orders_code_guard before update on public.orders
  for each row execute function public.orders_code_guard();

-- Écrit « codeOk » dans la commande (réservé aux deux fonctions ci-dessous)
create or replace function public._set_code_ok(oid bigint, ok jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare claims text := current_setting('request.jwt.claims', true); sub text := current_setting('request.jwt.claim.sub', true);
  stamp text := to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  line jsonb := jsonb_build_object('at', stamp, 'by', ok->>'name', 'text',
    case when ok->>'by' = 'admin' then 'Commande débloquée par l''administrateur (sans code)' else 'Code de livraison validé' end);
begin
  ok := ok || jsonb_build_object('at', stamp);
  perform set_config('fruwa.code_set', '1', true);
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('request.jwt.claims', '', true);
  update public.orders set data = data || jsonb_build_object('codeOk', ok,
      'log', coalesce(case when jsonb_typeof(data->'log') = 'array' then data->'log' end, '[]'::jsonb) || jsonb_build_array(line))
    where id = oid;
  perform set_config('request.jwt.claim.sub', coalesce(sub, ''), true); perform set_config('request.jwt.claims', coalesce(claims, ''), true);
  perform set_config('fruwa.code_set', '', true);
  return jsonb_build_object('codeOk', ok, 'log', line);
end $$;
revoke all on function public._set_code_ok(bigint, jsonb) from public, anon, authenticated;

-- Le livreur (ou l'administrateur) tape le code donné par le client
create or replace function public.check_delivery_code(oid bigint, c text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare role text := public.staff_role(); o public.orders%rowtype; dc public.delivery_codes%rowtype; r jsonb;
begin
  if role is null then raise exception 'Réservé à l''équipe FRUWA.' using errcode = '42501'; end if;
  select * into o from public.orders where id = oid for update;
  if not found then raise exception 'Commande introuvable.' using errcode = 'P0001'; end if;
  if o.status in ('Livrée', 'Annulée') then raise exception 'Cette commande est déjà %.', lower(o.status) using errcode = 'P0001'; end if;
  if o.data ? 'codeOk' then return jsonb_build_object('ok', true, 'codeOk', o.data->'codeOk'); end if;
  select * into dc from public.delivery_codes where order_id = oid for update;
  if not found then raise exception 'Pas de code pour cette commande : demandez à l''administrateur de la débloquer.' using errcode = 'P0001'; end if;
  if dc.tries >= 5 then
    return jsonb_build_object('ok', false, 'left', 0); end if;
  if coalesce(regexp_replace(c, '\D', '', 'g'), '') <> dc.code then
    update public.delivery_codes set tries = tries + 1 where order_id = oid;
    return jsonb_build_object('ok', false, 'left', 4 - dc.tries);
  end if;
  r := public._set_code_ok(oid, jsonb_build_object('by', 'code', 'name',
    coalesce((select name from public.profiles where id = (select auth.uid())), case when role = 'admin' then 'Administration' else 'Livreur' end)));
  return jsonb_build_object('ok', true) || r;
end $$;
revoke all on function public.check_delivery_code(bigint, text) from public, anon;
grant execute on function public.check_delivery_code(bigint, text) to authenticated;

-- L'administrateur débloque une commande sans code (client sans téléphone, code perdu, 5 essais faux…)
create or replace function public.unlock_delivery(oid bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders%rowtype;
begin
  if coalesce(public.staff_role(), '') <> 'admin' then raise exception 'Réservé à l''administrateur.' using errcode = '42501'; end if;
  select * into o from public.orders where id = oid for update;
  if not found then raise exception 'Commande introuvable.' using errcode = 'P0001'; end if;
  if o.status in ('Livrée', 'Annulée') then raise exception 'Cette commande est déjà %.', lower(o.status) using errcode = 'P0001'; end if;
  if o.data ? 'codeOk' then return jsonb_build_object('codeOk', o.data->'codeOk'); end if;
  return public._set_code_ok(oid, jsonb_build_object('by', 'admin', 'name', 'Administration'));
end $$;
revoke all on function public.unlock_delivery(bigint) from public, anon;
grant execute on function public.unlock_delivery(bigint) to authenticated;
