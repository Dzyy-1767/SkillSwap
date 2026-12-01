-- Sprint 03 RLS and grants. Apply after sprint-03-schema.sql.

alter table public.swap_messages enable row level security;
alter table public.notifications enable row level security;

revoke all on table public.swap_messages from anon, authenticated;
revoke all on table public.notifications from anon, authenticated;

grant select, insert on public.swap_messages to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant update (status, meeting_mode, meeting_detail, scheduled_at)
  on public.swaps to authenticated;

drop policy if exists swap_messages_read_accepted_participants on public.swap_messages;
create policy swap_messages_read_accepted_participants
  on public.swap_messages for select to authenticated
  using (
    exists (
      select 1
      from public.swaps s
      where s.id = swap_messages.swap_id
        and s.status in ('accepted', 'completed')
        and (s.requester_id = (select auth.uid()) or s.recipient_id = (select auth.uid()))
    )
  );

drop policy if exists swap_messages_insert_sender on public.swap_messages;
create policy swap_messages_insert_sender
  on public.swap_messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1
      from public.swaps s
      where s.id = swap_messages.swap_id
        and s.status in ('accepted', 'completed')
        and (s.requester_id = (select auth.uid()) or s.recipient_id = (select auth.uid()))
    )
  );

drop policy if exists notifications_read_owner on public.notifications;
create policy notifications_read_owner
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists notifications_update_owner on public.notifications;
create policy notifications_update_owner
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
