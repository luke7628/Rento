create table allowed_email (
  email text primary key check (email = lower(email)),
  role user_role not null default 'collector',
  invited_by uuid default auth.uid() references profile,
  created_at timestamptz not null default now()
);

insert into allowed_email (email, role, invited_by) values ('luke7628@gmail.com', 'admin', null);

create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profile where id = auth.uid() and role = 'admin');
$$;

alter table allowed_email enable row level security;
create policy admin_read on allowed_email for select to authenticated using (is_admin());
create policy admin_invite on allowed_email for insert to authenticated with check (is_admin() and role <> 'admin');
create policy admin_remove on allowed_email for delete to authenticated using (is_admin() and role <> 'admin');
grant select, insert, delete on allowed_email to authenticated;
grant all on allowed_email to service_role;
grant execute on function is_admin() to authenticated;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r user_role;
begin
  select role into r from allowed_email where email = lower(new.email);
  if r is not null then
    insert into profile (id, name, role) values (new.id, split_part(new.email, '@', 1), r)
    on conflict (id) do nothing;
  end if;
  return new;
end $$;

create function grant_invited_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profile (id, name, role)
  select u.id, split_part(u.email, '@', 1), new.role from auth.users u where lower(u.email) = new.email
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_allowed_email_added after insert on allowed_email
  for each row execute function grant_invited_user();

create or replace function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from profile p
      join auth.users u on u.id = p.id
      join allowed_email a on a.email = lower(u.email)
     where p.id = auth.uid()
  );
$$;
