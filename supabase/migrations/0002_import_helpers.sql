-- Used by scripts/import-laravel-backup.mjs: after rows are inserted with explicit ids,
-- move the identity counters past the highest id. Only callable with the service-role key.
create or replace function public.sync_sequences()
returns void
language plpgsql security definer
set search_path = public
as $$
declare t text;
begin
  foreach t in array array['profiles', 'bars', 'payment_sessions', 'session_attendees', 'session_payments'] loop
    execute format(
      'select setval(pg_get_serial_sequence(%L, %L), coalesce((select max(id) from public.%I), 0) + 1, false)',
      'public.' || t, 'id', t
    );
  end loop;
end;
$$;

revoke all on function public.sync_sequences() from public, anon, authenticated;
grant execute on function public.sync_sequences() to service_role;
