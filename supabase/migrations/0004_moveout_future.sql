create or replace function generate_due_charges(p_today date default (now() at time zone 'Australia/Sydney')::date)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  inserted integer := 0;
  n integer;
  r record;
  d date;
begin
  if auth.uid() is not null and not is_member() then
    raise exception 'not allowed';
  end if;
  for r in
    select o.id, o.move_in, o.move_out, p.anchor_date
      from occupancy o
      join room rm on rm.id = o.room_id
      join property p on p.id = rm.property_id
     where o.move_in <= p_today
  loop
    d := r.anchor_date + (ceil((r.move_in - r.anchor_date) / 14.0) * 14)::int;
    if d = r.move_in then
      d := d + 14;
    end if;
    while d <= p_today and (r.move_out is null or d < r.move_out) loop
      if not exists (select 1 from charge c where c.occupancy_id = r.id and c.type = 'adjustment' and c.period_start = d) then
        insert into charge (occupancy_id, date, amount, type, period_start, period_end, created_by)
        values (r.id, d, rent_for_period(r.id, r.anchor_date, d), 'regular', d, d + 13, null)
        on conflict do nothing;
        get diagnostics n = row_count;
        inserted := inserted + n;
      end if;
      d := d + 14;
    end loop;
  end loop;
  return inserted;
end $$;
