-- SkillSwap Sprint 02: proposed private profile and collaboration schema.
-- Run only after reviewing and approving the schema and RLS policies.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default 'SkillSwap member'
    check (char_length(btrim(full_name)) between 2 and 80),
  major text not null default '' check (char_length(major) <= 120),
  academic_year text not null default '' check (char_length(academic_year) <= 40),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 2048),
  availability text not null default '' check (char_length(availability) <= 240),
  bio text not null default '' check (char_length(bio) <= 1000),
  is_discoverable boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profile_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  skill_type text not null check (skill_type in ('teaches', 'learns')),
  skill_name text not null
    check (char_length(btrim(skill_name)) between 1 and 80),
  created_at timestamptz not null default now()
);

create unique index if not exists profile_skills_user_type_name_key
  on public.profile_skills (user_id, skill_type, lower(btrim(skill_name)));

create index if not exists profile_skills_user_id_idx
  on public.profile_skills (user_id);

create table if not exists public.swaps (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  skill_offered text not null check (char_length(btrim(skill_offered)) between 1 and 80),
  skill_requested text not null check (char_length(btrim(skill_requested)) between 1 and 80),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'cancelled', 'completed')),
  meeting_mode text check (meeting_mode in ('Offline', 'Online')),
  -- Location or meeting URL; only swap participants may read this field.
  meeting_detail text check (meeting_detail is null or char_length(meeting_detail) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint swaps_different_users check (requester_id <> recipient_id),
  constraint swaps_meeting_details_pair check (
    (meeting_mode is null and meeting_detail is null)
    or (meeting_mode is not null and nullif(btrim(meeting_detail), '') is not null)
  ),
  constraint swaps_accepted_has_meeting check (
    status not in ('accepted', 'completed') or meeting_mode is not null
  )
);

create index if not exists swaps_requester_created_idx
  on public.swaps (requester_id, created_at desc);

create index if not exists swaps_recipient_created_idx
  on public.swaps (recipient_id, created_at desc);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  swap_id uuid not null references public.swaps (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  reviewee_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  review text not null default '' check (char_length(review) <= 2000),
  feedback_tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ratings_different_users check (reviewer_id <> reviewee_id),
  constraint ratings_one_per_reviewer_per_swap unique (swap_id, reviewer_id)
);

create index if not exists ratings_reviewee_created_idx
  on public.ratings (reviewee_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists swaps_set_updated_at on public.swaps;
create trigger swaps_set_updated_at
before update on public.swaps
for each row execute function public.set_updated_at();

drop trigger if exists ratings_set_updated_at on public.ratings;
create trigger ratings_set_updated_at
before update on public.ratings
for each row execute function public.set_updated_at();

-- Auth owns email/password. This trigger creates only the app-facing profile.
create or replace function public.handle_new_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      'SkillSwap member'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_auth_user_profile() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_auth_user_profile();
