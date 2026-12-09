create table if not exists public.reviews (
  order_id bigint primary key references public.orders(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  text text not null default '' check (char_length(text) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
drop trigger if exists reviews_touch on public.reviews;
create trigger reviews_touch before update on public.reviews for each row execute function public.touch_updated_at();
alter table public.reviews enable row level security;
drop policy if exists "avis : voir les siens, équipe voit tout" on public.reviews;
create policy "avis : voir les siens, équipe voit tout" on public.reviews for select to authenticated
  using (user_id = (select auth.uid()) or public.staff_role() is not null);
drop policy if exists "avis : donner sur sa commande livrée" on public.reviews;
create policy "avis : donner sur sa commande livrée" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()) and o.status = 'Livrée'));
drop policy if exists "avis : modifier le sien" on public.reviews;
create policy "avis : modifier le sien" on public.reviews for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()) and o.status = 'Livrée'));
grant select, insert, update on public.reviews to authenticated;
revoke all on public.reviews from anon;
