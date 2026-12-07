-- Apply after 20261109_short_invitations.sql, before deploying the updated app.
begin;

-- Possession of a short invitation code permits responding only to that invitation.
-- Ignore client IDs/groups; do not identify guests by their (non-unique) names.
create or replace function public.wedding_respond_to_invitation(
  p_code text, p_kind text, payload jsonb
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_guest_id uuid;
  v_name text := btrim(payload->>'name');
  v_blessing text := nullif(btrim(payload->>'blessing'), '');
  v_count integer;
begin
  if p_code is null or p_code !~ '^[A-Za-z0-9_-]{8}$'
    or p_kind is null or p_kind not in ('rsvp', 'blessing')
    or v_name is null or char_length(v_name) not between 1 and 150
    or char_length(v_blessing) > 2000 then
    raise exception 'Invalid invitation response';
  end if;

  -- Serialize RSVP and wish updates for the same invitation.
  select g.id into v_guest_id
    from public.wedding_invitation_links l
    join public.wedding_guests g on g.id = l.guest_id
    where l.code = p_code for update of g;
  if not found then raise exception 'Invitation not found'; end if;

  if p_kind = 'blessing' then
    if v_blessing is null then raise exception 'Empty blessing'; end if;
    update public.wedding_guests
      set name = v_name, blessing = v_blessing, "updatedAt" = now()
      where id = v_guest_id;
  else
    if coalesce(payload->>'rsvpStatus', '') not in ('ATTENDING', 'DECLINED')
      or coalesce(payload->>'relation', '') not in ('BRIDE', 'GROOM', 'NONE') then
      raise exception 'Invalid RSVP';
    end if;
    v_count := (payload->>'guestsCount')::integer;
    if v_count is null or v_count not between 0 and 20
      or (payload->>'rsvpStatus' = 'ATTENDING' and v_count = 0)
      or (payload->>'rsvpStatus' = 'DECLINED' and v_count <> 0) then
      raise exception 'Invalid attendee count';
    end if;
    update public.wedding_guests
      set name = v_name, status = 'CONFIRMED',
        "rsvpStatus" = payload->>'rsvpStatus', "guestsCount" = v_count,
        relation = payload->>'relation',
        -- An empty optional RSVP message must not erase a previously sent wish.
        blessing = coalesce(v_blessing, blessing), "updatedAt" = now()
      where id = v_guest_id;
  end if;
end;
$$;
revoke all on function public.wedding_respond_to_invitation(text, text, jsonb) from public;
grant execute on function public.wedding_respond_to_invitation(text, text, jsonb) to anon, authenticated;

commit;
