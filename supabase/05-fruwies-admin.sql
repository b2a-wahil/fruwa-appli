create table if not exists public.fw_adjust (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta int not null check (delta <> 0),
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.fw_adjust enable row level security;
drop policy if exists "fruwies : voir les siens, équipe voit tout" on public.fw_adjust;
create policy "fruwies : voir les siens, équipe voit tout" on public.fw_adjust for select to authenticated
  using (user_id = (select auth.uid()) or public.staff_role() is not null);
drop policy if exists "fruwies : admin ajoute" on public.fw_adjust;
create policy "fruwies : admin ajoute" on public.fw_adjust for insert to authenticated
  with check (public.staff_role() = 'admin');
grant select, insert on public.fw_adjust to authenticated;
revoke all on public.fw_adjust from anon;
