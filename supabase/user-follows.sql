-- Mutual follow feature (private lists: counts + caller relationship only).
-- Apply after schema.sql, policies.sql, sprint-03-schema.sql, and sprint-03-policies.sql.

create table if not exists public.user_follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  constraint user_follows_different_users check (follower_id <> following_id)
);

create index if not exists user_follows_following_created_idx
  on public.user_follows (following_id, created_at desc);

create index if not exists user_follows_follower_created_idx
  on public.user_follows (follower_id, created_at desc);

alter table public.user_follows enable row level security;

revoke all on table public.user_follows from anon, authenticated;
grant select, insert, delete on table public.user_follows to authenticated;

-- Private: users can only read follow rows where they are the follower or target.
drop policy if exists user_follows_read_participants on public.user_follows;
create policy user_follows_read_participants
  on public.user_follows for select to authenticated
  using (
    follower_id = (select auth.uid())
    or following_id = (select auth.uid())
  );

drop policy if exists user_follows_insert_own on public.user_follows;
create policy user_follows_insert_own
  on public.user_follows for insert to authenticated
  with check (
    follower_id = (select auth.uid())
    and following_id <> (select auth.uid())
    and exists (
      select 1
      from public.profiles p
      where p.id = user_follows.following_id
        and p.is_discoverable = true
    )
  );

drop policy if exists user_follows_delete_own on public.user_follows;
create policy user_follows_delete_own
  on public.user_follows for delete to authenticated
  using (follower_id = (select auth.uid()));

-- Returns only aggregate counts and the caller's own relationship with each profile.
create or replace function public.get_follow_summaries(profile_ids uuid[])
returns table (
  profile_id uuid,
  followers_count bigint,
  following_count bigint,
  is_following boolean,
  is_follower boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id as profile_id,
    (
      select count(*)::bigint
      from public.user_follows uf
      where uf.following_id = p.id
    ) as followers_count,
    (
      select count(*)::bigint
      from public.user_follows uf
      where uf.follower_id = p.id
    ) as following_count,
    exists (
      select 1
      from public.user_follows uf
      where uf.follower_id = (select auth.uid())
        and uf.following_id = p.id
    ) as is_following,
    exists (
      select 1
      from public.user_follows uf
      where uf.follower_id = p.id
        and uf.following_id = (select auth.uid())
    ) as is_follower
  from public.profiles p
  where p.id = any(coalesce(profile_ids, array[]::uuid[]))
    and (p.is_discoverable or p.id = (select auth.uid()))
$$;

revoke all on function public.get_follow_summaries(uuid[]) from public, anon;
grant execute on function public.get_follow_summaries(uuid[]) to authenticated;

-- Extend notification types to support follow notifications.
do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select c.conname
    from pg_constraint c
    join pg_attribute a
      on a.attrelid = c.conrelid
      and a.attnum = any(c.conkey)
    where c.conrelid = 'public.notifications'::regclass
      and c.contype = 'c'
      and a.attname = 'notification_type'
  loop
    execute format('alter table public.notifications drop constraint if exists %I', constraint_name);
  end loop;

  alter table public.notifications
    add constraint notifications_notification_type_check
    check (
      notification_type in (
        'swap_request',
        'swap_accepted',
        'swap_declined',
        'swap_cancelled',
        'swap_completed',
        'new_message',
        'new_follower',
        'mutual_follow'
      )
    );
end;
$$;

create or replace function public.notify_new_follow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_name text;
  is_mutual boolean;
begin
  select coalesce(nullif(btrim(p.full_name), ''), 'Mahasiswa SkillSwap')
    into actor_name
  from public.profiles p
  where p.id = new.follower_id;

  select exists (
    select 1
    from public.user_follows uf
    where uf.follower_id = new.following_id
      and uf.following_id = new.follower_id
  ) into is_mutual;

  insert into public.notifications (
    user_id, actor_id, related_swap_id, notification_type, title, body
  ) values (
    new.following_id,
    new.follower_id,
    null,
    case when is_mutual then 'mutual_follow' else 'new_follower' end,
    case when is_mutual then 'Saling mengikuti' else 'Pengikut baru' end,
    case
      when is_mutual then format('Kamu dan %s sekarang saling mengikuti.', actor_name)
      else format('%s mulai mengikuti Anda.', actor_name)
    end
  );

  return new;
end;
$$;

revoke all on function public.notify_new_follow() from public, anon, authenticated;

drop trigger if exists user_follows_create_notification on public.user_follows;
create trigger user_follows_create_notification
after insert on public.user_follows
for each row execute function public.notify_new_follow();
