-- FRUWA · photos des produits (espace de stockage « produits »)
-- À coller dans Supabase > SQL Editor > New query, puis « Run ». Une seule fois.
-- Tout le monde peut voir les photos ; seul l'administrateur peut en ajouter, remplacer ou supprimer.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produits', 'produits', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos produits : tout le monde voit" on storage.objects;
create policy "photos produits : tout le monde voit" on storage.objects for select to anon, authenticated
  using (bucket_id = 'produits');

drop policy if exists "photos produits : admin ajoute" on storage.objects;
create policy "photos produits : admin ajoute" on storage.objects for insert to authenticated
  with check (bucket_id = 'produits' and public.staff_role() = 'admin');

drop policy if exists "photos produits : admin modifie" on storage.objects;
create policy "photos produits : admin modifie" on storage.objects for update to authenticated
  using (bucket_id = 'produits' and public.staff_role() = 'admin')
  with check (bucket_id = 'produits' and public.staff_role() = 'admin');

drop policy if exists "photos produits : admin supprime" on storage.objects;
create policy "photos produits : admin supprime" on storage.objects for delete to authenticated
  using (bucket_id = 'produits' and public.staff_role() = 'admin');
