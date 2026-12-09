-- FRUWA · suppression de compte (exigée par Apple, règle 5.1.1 v, et par le RGPD)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois, APRÈS 08-securite.sql.
--
-- Ce que fait « Supprimer mon compte » :
--   · refusé s'il reste une commande en cours (pas encore livrée et payée, ni annulée) ;
--   · le compte de connexion, le profil (nom, téléphone, adresses), les abonnements aux notifications
--     et les corrections de Fruwies sont supprimés ;
--   · les commandes passées restent (obligation comptable) mais sans adresse, téléphone, e-mail ni note,
--     et ne sont plus rattachées à personne ; le texte des avis est effacé, la note (étoiles) reste ;
--   · si la personne était parrainée, son parrain garde ses 50 Fruwies déjà gagnés.
-- Les comptes de l'équipe (admin, livreur) ne se suppriment pas depuis l'appli.

-- 1. Les commandes et les avis peuvent rester sans compte
alter table public.orders alter column user_id drop not null;
alter table public.orders drop constraint if exists orders_user_id_fkey;
alter table public.orders add constraint orders_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null;

alter table public.reviews alter column user_id drop not null;
alter table public.reviews drop constraint if exists reviews_user_id_fkey;
alter table public.reviews add constraint reviews_user_id_fkey foreign key (user_id) references auth.users(id) on delete set null;

-- 2. La fonction appelée par le bouton « Supprimer mon compte »
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); ref text;
begin
  if uid is null then raise exception 'Connectez-vous d''abord.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.staff where user_id = uid) then
    raise exception 'Compte de l''équipe FRUWA : il se supprime depuis Supabase, pas depuis l''appli.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.orders where user_id = uid and status <> 'Annulée'
             and not (status = 'Livrée' and data->>'payment' = 'Confirmé')) then
    raise exception 'Vous avez une commande en cours : attendez sa livraison (ou annulez-la) avant de supprimer votre compte.' using errcode = 'P0001'; end if;

  -- Le parrain garde les 50 Fruwies gagnés grâce à cette personne
  select data->>'referredBy' into ref from public.profiles where id = uid;
  if coalesce(ref, '') ~ '^[0-9a-f-]{36}$' and ref <> uid::text
     and exists (select 1 from auth.users where id = ref::uuid)
     and exists (select 1 from public.orders where user_id = uid and status = 'Livrée'
                 and data->>'payment' = 'Confirmé' and data->>'first' = 'true') then
    insert into public.fw_adjust(user_id, delta, reason) values (ref::uuid, 50, 'Parrainage (filleul ayant supprimé son compte)');
  end if;

  -- Commandes : on garde les chiffres, on efface les coordonnées
  -- (le garde des commandes laisse faire le serveur : on retire l'identité de l'appelant, uid est gardé ci-dessus)
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
  update public.orders set user_id = null,
    data = data || jsonb_build_object('address', '', 'phone', '', 'email', '', 'notes', '')
  where user_id = uid;
  update public.reviews set user_id = null, text = '' where user_id = uid;

  -- Compte de connexion : profil, notifications et corrections de Fruwies partent avec lui
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
