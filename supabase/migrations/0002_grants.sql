grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select, insert, update, delete on property, room, tenant, occupancy, rent_change, cash_deposit to authenticated;
grant select on profile to authenticated;
grant update (name) on profile to authenticated;
grant select, insert on charge, payment to authenticated;
grant update (voided, voided_by, voided_at, deposit_id) on payment to authenticated;
grant execute on function generate_due_charges(date), is_member(), rent_for_period(uuid, date, date) to authenticated;
grant execute on all functions in schema public to service_role;
