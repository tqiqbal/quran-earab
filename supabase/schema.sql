-- Bayān learner progress. Run once in the Supabase SQL editor.
-- One row per learner; the browser merges devices before saving.

create table if not exists public.progress (
    user_id uuid primary key references auth.users (id) on delete cascade,
    data jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;

create policy "Learners read their own progress"
    on public.progress for select
    using (auth.uid() = user_id);

create policy "Learners create their own progress"
    on public.progress for insert
    with check (auth.uid() = user_id);

create policy "Learners update their own progress"
    on public.progress for update
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

-- Lets a signed-in learner delete their own account from the Account page.
-- Deleting the auth user removes their progress row too (on delete cascade).
create or replace function public.delete_account()
returns void
language sql
security definer
set search_path = ''
as $$
    delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
