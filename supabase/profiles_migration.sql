-- UPCOS Portal: User Profiles Table Migration (Supabase Auth UUID-keyed)
-- Safe & idempotent: run in Supabase Dashboard -> SQL Editor.
-- Never stores passwords; strictly stores non-sensitive profile attributes linked to auth.users(id).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  mobile text default '',
  district text not null default '',
  department text default '',
  employee_type text default '',
  avatar text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_mobile on public.profiles (mobile);

-- Automatically maintain updated_at timestamp
create or replace function public.handle_profiles_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_profiles_updated_at();

-- Automatically create a profiles row when a new user signs up via Supabase Auth
-- (Ensures profile data exists even when email confirmation delays first sign-in)
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    mobile,
    district,
    department,
    employee_type,
    avatar
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'mobile', ''),
    coalesce(new.raw_user_meta_data->>'district', ''),
    coalesce(new.raw_user_meta_data->>'department', ''),
    coalesce(new.raw_user_meta_data->>'employee_type', new.raw_user_meta_data->>'designation', ''),
    nullif(new.raw_user_meta_data->>'avatar', '')
  )
  on conflict (id) do update
    set full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
        mobile = coalesce(nullif(excluded.mobile, ''), public.profiles.mobile),
        district = coalesce(nullif(excluded.district, ''), public.profiles.district),
        department = coalesce(nullif(excluded.department, ''), public.profiles.department),
        employee_type = coalesce(nullif(excluded.employee_type, ''), public.profiles.employee_type),
        avatar = coalesce(excluded.avatar, public.profiles.avatar),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row
  execute function public.handle_new_user_profile();

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;

-- Authenticated users can read, insert, and update ONLY their own profile row
drop policy if exists "Users can read own profile row" on public.profiles;
create policy "Users can read own profile row"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile row" on public.profiles;
create policy "Users can insert own profile row"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile row" on public.profiles;
create policy "Users can update own profile row"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Explicitly deny anonymous/public reads on user profiles; allow authenticated own-row access
revoke all on public.profiles from anon;
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update on public.profiles to authenticated;
grant all privileges on public.profiles to service_role;
