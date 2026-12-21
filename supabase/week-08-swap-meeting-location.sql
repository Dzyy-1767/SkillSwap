-- Optional map pin for offline swap meetings. Apply after Sprint 03 schema and RLS.

alter table public.swaps
  add column if not exists meeting_latitude double precision,
  add column if not exists meeting_longitude double precision;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'swaps_meeting_coordinates_valid'
      and conrelid = 'public.swaps'::regclass
  ) then
    alter table public.swaps
      add constraint swaps_meeting_coordinates_valid
      check (
        (meeting_latitude is null and meeting_longitude is null)
        or (
          meeting_mode = 'Offline'
          and meeting_latitude is not null
          and meeting_longitude is not null
          and meeting_latitude between -90 and 90
          and meeting_longitude between -180 and 180
        )
      );
  end if;
end;
$$;

grant update (meeting_latitude, meeting_longitude)
  on public.swaps to authenticated;
