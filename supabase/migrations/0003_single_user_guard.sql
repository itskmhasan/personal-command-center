-- =============================================================================
-- Personal Command Center — Single-User Registration Guard (Defense in Depth)
-- Migration: 0003_single_user_guard.sql
--
-- IMPORTANT:
-- 1. Primary protection: Disable "Allow new users to sign up" in your Supabase
--    Dashboard (Authentication -> Sign In / Providers -> Email).
-- 2. Database protection: This table tracks whether public registration is
--    allowed. By default it is FALSE so only the first bootstrapped owner
--    account can exist until multi-user mode is intentionally enabled.
-- =============================================================================

create table if not exists public.app_config (
  id integer primary key default 1 check (id = 1),
  allow_public_signup boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.app_config (id, allow_public_signup)
values (1, false)
on conflict (id) do nothing;

alter table public.app_config enable row level security;

-- Read-only for authenticated users; no direct client writes allowed.
drop policy if exists "app_config_read_authenticated" on public.app_config;
create policy "app_config_read_authenticated" on public.app_config
  for select to authenticated using (true);

create or replace function public.enforce_single_user_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_count integer;
  signup_allowed boolean;
begin
  select count(*) into user_count from public.profiles;
  select coalesce(allow_public_signup, false) into signup_allowed
  from public.app_config
  where id = 1;

  if user_count >= 1 and not signup_allowed then
    raise exception 'Public registration is disabled for this Personal Command Center instance.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_single_user_signup on auth.users;
create trigger trg_enforce_single_user_signup
  before insert on auth.users
  for each row execute function public.enforce_single_user_signup();
