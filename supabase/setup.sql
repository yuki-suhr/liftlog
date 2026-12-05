-- LiftLog cloud saving: paste all of this into Supabase > SQL Editor > Run.
-- One row per person. Row-level security: you can only read/write your own row.
create table if not exists public.liftlog (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.liftlog enable row level security;

grant select, insert, update on public.liftlog to authenticated;

drop policy if exists "read own" on public.liftlog;
drop policy if exists "add own" on public.liftlog;
drop policy if exists "change own" on public.liftlog;

create policy "read own" on public.liftlog for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "add own" on public.liftlog for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "change own" on public.liftlog for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
