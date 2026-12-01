-- Sprint 03 additions. Apply after schema.sql and before sprint-03-policies.sql.

alter table public.swaps
  add column if not exists scheduled_at timestamptz;

create table if not exists public.swap_messages (
  id uuid primary key default gen_random_uuid(),
  swap_id uuid not null references public.swaps (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists swap_messages_swap_created_idx
  on public.swap_messages (swap_id, created_at);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  related_swap_id uuid references public.swaps (id) on delete set null,
  notification_type text not null check (
    notification_type in (
      'swap_request',
      'swap_accepted',
      'swap_declined',
      'swap_cancelled',
      'swap_completed',
      'new_message'
    )
  ),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create or replace function public.validate_swap_schedule()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'pending'
    and new.status = 'accepted'
    and (new.scheduled_at is null or new.scheduled_at <= now())
  then
    raise exception 'An accepted swap requires a future scheduled_at value';
  end if;
  return new;
end;
$$;

revoke all on function public.validate_swap_schedule() from public, anon, authenticated;

drop trigger if exists swaps_validate_schedule on public.swaps;
create trigger swaps_validate_schedule
before update of status on public.swaps
for each row execute function public.validate_swap_schedule();

create or replace function public.get_public_rating_summaries(profile_ids uuid[])
returns table (
  profile_id uuid,
  average_rating numeric,
  rating_count bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.reviewee_id,
    round(avg(r.stars)::numeric, 1),
    count(*)::bigint
  from public.ratings r
  join public.profiles p on p.id = r.reviewee_id
  join public.swaps s
    on s.id = r.swap_id
    and s.status = 'completed'
    and (
      (s.requester_id = r.reviewer_id and s.recipient_id = r.reviewee_id)
      or (s.recipient_id = r.reviewer_id and s.requester_id = r.reviewee_id)
    )
  where r.reviewee_id = any(coalesce(profile_ids, array[]::uuid[]))
    and (p.is_discoverable or p.id = (select auth.uid()))
  group by r.reviewee_id
$$;

revoke all on function public.get_public_rating_summaries(uuid[]) from public, anon;
grant execute on function public.get_public_rating_summaries(uuid[]) to authenticated;

create or replace function public.notify_swap_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_id uuid;
  notice_type text;
  notice_title text;
  notice_body text;
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (
      user_id, actor_id, related_swap_id, notification_type, title, body
    ) values (
      new.recipient_id,
      new.requester_id,
      new.id,
      'swap_request',
      'Permintaan swap baru',
      'Anda menerima permintaan pertukaran skill.'
    );
    return new;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  case new.status
    when 'accepted' then
      target_id := new.requester_id;
      notice_type := 'swap_accepted';
      notice_title := 'Swap diterima';
      notice_body := 'Permintaan swap Anda diterima. Buka aplikasi untuk melihat jadwal.';
    when 'declined' then
      target_id := new.requester_id;
      notice_type := 'swap_declined';
      notice_title := 'Permintaan swap ditolak';
      notice_body := 'Permintaan swap Anda tidak dapat diterima.';
    when 'cancelled' then
      target_id := new.recipient_id;
      notice_type := 'swap_cancelled';
      notice_title := 'Permintaan swap dibatalkan';
      notice_body := 'Permintaan swap yang Anda terima telah dibatalkan.';
    when 'completed' then
      target_id := case
        when (select auth.uid()) = new.requester_id then new.recipient_id
        else new.requester_id
      end;
      notice_type := 'swap_completed';
      notice_title := 'Swap selesai';
      notice_body := 'Swap Anda telah ditandai selesai.';
    else
      return new;
  end case;

  insert into public.notifications (
    user_id, actor_id, related_swap_id, notification_type, title, body
  ) values (
    target_id,
    (select auth.uid()),
    new.id,
    notice_type,
    notice_title,
    notice_body
  );
  return new;
end;
$$;

revoke all on function public.notify_swap_changes() from public, anon, authenticated;

drop trigger if exists swaps_create_notifications on public.swaps;
create trigger swaps_create_notifications
after insert or update of status on public.swaps
for each row execute function public.notify_swap_changes();

create or replace function public.notify_new_swap_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient_id uuid;
begin
  select case
      when s.requester_id = new.sender_id then s.recipient_id
      else s.requester_id
    end
    into recipient_id
  from public.swaps s
  where s.id = new.swap_id;

  if recipient_id is not null then
    insert into public.notifications (
      user_id, actor_id, related_swap_id, notification_type, title, body
    ) values (
      recipient_id,
      new.sender_id,
      new.swap_id,
      'new_message',
      'Pesan baru',
      'Anda menerima pesan baru tentang swap.'
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_new_swap_message() from public, anon, authenticated;

drop trigger if exists swap_messages_create_notification on public.swap_messages;
create trigger swap_messages_create_notification
after insert on public.swap_messages
for each row execute function public.notify_new_swap_message();

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'swap_messages'
  ) then
    execute 'alter publication supabase_realtime add table public.swap_messages';
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    execute 'alter publication supabase_realtime add table public.notifications';
  end if;
end;
$$;
