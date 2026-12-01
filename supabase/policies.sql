-- SkillSwap Sprint 02: enable RLS and grant the minimum client privileges.
-- Run after schema.sql and review all policies before applying in Supabase.

alter table public.profiles enable row level security;
alter table public.profile_skills enable row level security;
alter table public.swaps enable row level security;
alter table public.ratings enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.profile_skills from anon, authenticated;
revoke all on table public.swaps from anon, authenticated;
revoke all on table public.ratings from anon, authenticated;

grant usage on schema public to authenticated;

grant select on public.profiles to authenticated;
grant insert (id, full_name, major, academic_year, avatar_url, availability, bio, is_discoverable)
  on public.profiles to authenticated;
grant update (full_name, major, academic_year, avatar_url, availability, bio, is_discoverable)
  on public.profiles to authenticated;

grant select, insert, delete on public.profile_skills to authenticated;
grant update (skill_type, skill_name) on public.profile_skills to authenticated;

grant select on public.swaps to authenticated;
grant insert (requester_id, recipient_id, skill_offered, skill_requested)
  on public.swaps to authenticated;
grant update (status, meeting_mode, meeting_detail) on public.swaps to authenticated;

grant select, insert, delete on public.ratings to authenticated;
grant update (stars, review, feedback_tags) on public.ratings to authenticated;

-- Profiles expose only app profile fields (email remains in Supabase Auth).
drop policy if exists profiles_read_discoverable_or_self on public.profiles;
create policy profiles_read_discoverable_or_self
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or is_discoverable);

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Skills are visible only when their owner profile is discoverable, or to that owner.
drop policy if exists profile_skills_read_discoverable_or_self on public.profile_skills;
create policy profile_skills_read_discoverable_or_self
  on public.profile_skills for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = profile_skills.user_id
        and (p.id = (select auth.uid()) or p.is_discoverable)
    )
  );

drop policy if exists profile_skills_insert_self on public.profile_skills;
create policy profile_skills_insert_self
  on public.profile_skills for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists profile_skills_update_self on public.profile_skills;
create policy profile_skills_update_self
  on public.profile_skills for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists profile_skills_delete_self on public.profile_skills;
create policy profile_skills_delete_self
  on public.profile_skills for delete to authenticated
  using (user_id = (select auth.uid()));

-- Swap details, including meeting locations and URLs, are visible to participants only.
drop policy if exists swaps_read_participants on public.swaps;
create policy swaps_read_participants
  on public.swaps for select to authenticated
  using (
    requester_id = (select auth.uid())
    or recipient_id = (select auth.uid())
  );

drop policy if exists swaps_insert_requester on public.swaps;
create policy swaps_insert_requester
  on public.swaps for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and recipient_id <> (select auth.uid())
    and status = 'pending'
  );

drop policy if exists swaps_recipient_respond on public.swaps;
create policy swaps_recipient_respond
  on public.swaps for update to authenticated
  using (recipient_id = (select auth.uid()) and status = 'pending')
  with check (
    recipient_id = (select auth.uid())
    and status in ('accepted', 'declined')
  );

drop policy if exists swaps_requester_cancel on public.swaps;
create policy swaps_requester_cancel
  on public.swaps for update to authenticated
  using (requester_id = (select auth.uid()) and status = 'pending')
  with check (requester_id = (select auth.uid()) and status = 'cancelled');

drop policy if exists swaps_participants_complete on public.swaps;
create policy swaps_participants_complete
  on public.swaps for update to authenticated
  using (
    status = 'accepted'
    and (requester_id = (select auth.uid()) or recipient_id = (select auth.uid()))
  )
  with check (
    status = 'completed'
    and (requester_id = (select auth.uid()) or recipient_id = (select auth.uid()))
  );

-- Reviews stay private to swap participants until a public-review policy is approved.
drop policy if exists ratings_read_swap_participants on public.ratings;
create policy ratings_read_swap_participants
  on public.ratings for select to authenticated
  using (
    exists (
      select 1 from public.swaps s
      where s.id = ratings.swap_id
        and (s.requester_id = (select auth.uid()) or s.recipient_id = (select auth.uid()))
    )
  );

drop policy if exists ratings_insert_completed_swap_participant on public.ratings;
create policy ratings_insert_completed_swap_participant
  on public.ratings for insert to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and exists (
      select 1 from public.swaps s
      where s.id = ratings.swap_id
        and s.status = 'completed'
        and (
          (s.requester_id = (select auth.uid()) and s.recipient_id = ratings.reviewee_id)
          or (s.recipient_id = (select auth.uid()) and s.requester_id = ratings.reviewee_id)
        )
    )
  );

drop policy if exists ratings_update_reviewer on public.ratings;
create policy ratings_update_reviewer
  on public.ratings for update to authenticated
  using (reviewer_id = (select auth.uid()))
  with check (reviewer_id = (select auth.uid()));

drop policy if exists ratings_delete_reviewer on public.ratings;
create policy ratings_delete_reviewer
  on public.ratings for delete to authenticated
  using (reviewer_id = (select auth.uid()));

-- No client DELETE policy for profiles or swaps. Account deletion and moderation
-- must use a separately reviewed server-side/admin operation, never a service key in the app.
