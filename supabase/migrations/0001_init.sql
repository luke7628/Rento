create extension if not exists pg_cron;

create type user_role as enum ('admin', 'collector', 'viewer');
create type room_kind as enum ('room', 'common');
create type charge_type as enum ('regular', 'prorata', 'refund', 'adjustment');
create type payment_method as enum ('cash', 'transfer');

create table profile (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  role user_role not null default 'collector',
  created_at timestamptz not null default now()
);

create table property (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null default '',
  collect_weekday smallint not null default 0 check (collect_weekday between 0 and 6),
  anchor_date date not null,
  created_at timestamptz not null default now(),
  check (extract(dow from anchor_date) = collect_weekday)
);

create table room (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references property on delete cascade,
  label text not null,
  kind room_kind not null default 'room',
  floor smallint not null default 0,
  x smallint not null default 0,
  y smallint not null default 0,
  w smallint not null default 1 check (w > 0),
  h smallint not null default 1 check (h > 0),
  default_rent integer check (default_rent >= 0),
  created_at timestamptz not null default now()
);

create table tenant (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  requirements text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table occupancy (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenant,
  room_id uuid not null references room,
  move_in date not null,
  move_out date check (move_out is null or move_out > move_in),
  rent_fortnight integer not null check (rent_fortnight >= 0),
  bond_weeks smallint not null default 2 check (bond_weeks > 0),
  bond_amount integer not null default 0 check (bond_amount >= 0),
  bond_lodged boolean not null default false,
  agreed_terms text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table rent_change (
  id uuid primary key default gen_random_uuid(),
  occupancy_id uuid not null references occupancy on delete cascade,
  effective_date date not null,
  new_rent integer not null check (new_rent >= 0),
  created_by uuid default auth.uid() references profile,
  created_at timestamptz not null default now()
);

create table cash_deposit (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references property,
  amount integer not null check (amount > 0),
  date date not null,
  created_by uuid default auth.uid() references profile,
  created_at timestamptz not null default now()
);

create table charge (
  id uuid primary key default gen_random_uuid(),
  occupancy_id uuid not null references occupancy,
  date date not null,
  amount integer not null,
  type charge_type not null,
  period_start date,
  period_end date,
  note text not null default '',
  created_by uuid default auth.uid() references profile,
  created_at timestamptz not null default now()
);

create unique index charge_one_per_period on charge (occupancy_id, period_start)
  where type in ('regular', 'prorata');

create table payment (
  id uuid primary key default gen_random_uuid(),
  occupancy_id uuid not null references occupancy,
  amount integer not null check (amount > 0),
  method payment_method not null default 'cash',
  paid_at date not null,
  note text not null default '',
  recorded_by uuid not null default auth.uid() references profile,
  recorded_at timestamptz not null default now(),
  voided boolean not null default false,
  voided_by uuid references profile,
  voided_at timestamptz,
  deposit_id uuid references cash_deposit
);

create index on room (property_id);
create index on occupancy (room_id);
create index on occupancy (tenant_id);
create index on charge (occupancy_id);
create index on payment (occupancy_id);
create index on rent_change (occupancy_id);

-- Signups are disabled in Auth settings; family members are invited, so every auth user gets a profile.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profile (id, name, role)
  values (
    new.id,
    split_part(new.email, '@', 1),
    case when exists (select 1 from profile) then 'collector'::user_role else 'admin'::user_role end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profile where id = auth.uid());
$$;

alter table profile enable row level security;
alter table property enable row level security;
alter table room enable row level security;
alter table tenant enable row level security;
alter table occupancy enable row level security;
alter table rent_change enable row level security;
alter table cash_deposit enable row level security;
alter table charge enable row level security;
alter table payment enable row level security;

create policy member_read on profile for select to authenticated using (is_member());
create policy self_update on profile for update to authenticated using (id = auth.uid());
revoke update on profile from authenticated, anon;
grant update (name) on profile to authenticated;

do $$
declare t text;
begin
  foreach t in array array['property', 'room', 'tenant', 'occupancy', 'rent_change', 'cash_deposit'] loop
    execute format('create policy member_all on %I for all to authenticated using (is_member()) with check (is_member())', t);
  end loop;
  foreach t in array array['charge', 'payment'] loop
    execute format('create policy member_read on %I for select to authenticated using (is_member())', t);
    execute format('create policy member_insert on %I for insert to authenticated with check (is_member())', t);
  end loop;
end $$;

-- Ledger is append-only: payments may only be voided or linked to a deposit.
create policy member_void on payment for update to authenticated using (is_member()) with check (is_member());
revoke update, delete on charge, payment from authenticated, anon;
grant update (voided, voided_by, voided_at, deposit_id) on payment to authenticated;

create function rent_for_period(p_occupancy uuid, p_anchor date, p_period_start date) returns integer
language sql stable as $$
  select coalesce(
    (select rc.new_rent
       from rent_change rc
      where rc.occupancy_id = p_occupancy
        and p_anchor + (ceil((rc.effective_date - p_anchor) / 14.0) * 14)::int <= p_period_start
      order by p_anchor + (ceil((rc.effective_date - p_anchor) / 14.0) * 14)::int desc, rc.created_at desc
      limit 1),
    (select rent_fortnight from occupancy where id = p_occupancy)
  );
$$;

create function generate_due_charges(p_today date default (now() at time zone 'Australia/Sydney')::date)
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
      insert into charge (occupancy_id, date, amount, type, period_start, period_end, created_by)
      values (r.id, d, rent_for_period(r.id, r.anchor_date, d), 'regular', d, d + 13, null)
      on conflict do nothing;
      get diagnostics n = row_count;
      inserted := inserted + n;
      d := d + 14;
    end loop;
  end loop;
  return inserted;
end $$;

revoke execute on function generate_due_charges(date) from anon, public;
grant execute on function generate_due_charges(date) to authenticated;

select cron.schedule('generate-due-charges', '5 * * * *', $$select generate_due_charges()$$);
