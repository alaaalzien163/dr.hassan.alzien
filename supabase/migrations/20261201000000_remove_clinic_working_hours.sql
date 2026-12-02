-- ============================================================================
-- Dr. Hassan Clinic — remove the clinic Working Hours feature
-- ============================================================================
-- Status  : PREPARED ONLY. This migration has NOT been applied to the project
--           database, and no Supabase change is claimed until it is applied and
--           verified manually.
--
-- Goal    : appointments can be created/edited on any date and any time, while
--           keeping every other DB rule untouched:
--             * appointments_valid_time  (end_at > start_at)
--             * appointments_no_overlap  (EXCLUDE USING gist ...)
--             * patient foreign key
--             * status transitions inside set_appointment_status
--             * clinic_settings.time_zone (still used for display/conversion)
--             * the non-hours checks that live inside the private assertion
--
-- Verified source: `docs/sql/08-inspect-working-hours-dependencies.sql` was run
-- on the live project on 2026-12-01 and returned the exact definitions below.
-- Store that JSON output with the applied migration (it contains object
-- definitions only, no patient data).
--
-- What the live assertion did (verified body):
--   1. rejects NULL or end <= start                     -> ERRCODE 22007
--   2. requires clinic_settings.time_zone to be a real
--      IANA zone from pg_timezone_names                 -> ERRCODE 22023
--   3. rejects appointments that cross the local
--      midnight (start date <> end date)                -> ERRCODE 22023
--   4. rejects appointments outside clinic_working_hours -> ERRCODE 22023
--
-- This migration removes ONLY step 4. Steps 1-3 are preserved verbatim, with
-- the same signature, language, SECURITY DEFINER and `SET search_path TO ''`.
-- Both create_appointment and update_appointment call this function, so their
-- signatures and bodies stay untouched.
--
-- Safety  : the migration refuses to run when the assertion does not match the
--           verified definition (missing, overloaded, different argument names,
--           or a different return type), because a blind rewrite could silently
--           drop a check. It also refuses to drop the table while any other
--           routine still mentions `clinic_working_hours` in its body: plpgsql
--           body references are not tracked by pg_depend, so a plain DROP could
--           break such a routine silently.
--
--           The three appointment RPCs are NOT rewritten here. Only the private
--           assertion they call is replaced, and only its hours step is gone.
--
-- Atomicity: everything runs inside one DO statement, which PostgreSQL executes
--           as a single transaction. Any raised exception rolls back every step.
--           No explicit BEGIN/COMMIT is used, to avoid committing early when a
--           runner already opened a transaction.
--
-- Residual: the function keeps its historical name (it no longer checks hours)
-- to avoid touching the RPCs. Existing audit rows that mention the old table are
-- historical records and are intentionally left in place. Dropping the table
-- also drops its rows, indexes, policies, constraints and two triggers:
-- `audit_row_change` (function stays, it is generic) and
-- `prevent_overlapping_working_hours` (function dropped below if unused).
-- ============================================================================

do $migration$
declare
  v_has_expected_assertion boolean;
  v_assertion_count integer;
  v_trigger_function record;
  v_leftover record;
begin
  if to_regclass('public.clinic_working_hours') is null then
    raise notice 'public.clinic_working_hours is already absent; nothing to do.';
    return;
  end if;

  -- 1. Require the verified assertion before touching anything. Comparison uses
  --    argument names + types (what CREATE OR REPLACE needs) and the result type.
  select count(*) into v_assertion_count
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'private'
    and p.proname = 'assert_appointment_within_hours';

  select exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = 'assert_appointment_within_hours'
      and pg_get_function_arguments(p.oid) =
          'p_start_at timestamp with time zone, p_end_at timestamp with time zone'
      and pg_get_function_result(p.oid) = 'void'
  ) into v_has_expected_assertion;

  if v_assertion_count = 0 then
    raise exception
      'private.assert_appointment_within_hours was not found. create_appointment and update_appointment call it, so the schema is not the verified one. Inspect with docs/sql/08-inspect-working-hours-dependencies.sql before migrating.';
  end if;

  if v_assertion_count > 1 or not v_has_expected_assertion then
    raise exception
      'private.assert_appointment_within_hours does not match the verified definition (expected one function with p_start_at timestamp with time zone, p_end_at timestamp with time zone returning void). Inspect with docs/sql/08-inspect-working-hours-dependencies.sql and rewrite it explicitly.';
  end if;

  -- 2. Replace the assertion with the verified body minus the working-hours
  --    step. Everything else is byte-for-byte the same logic.
  create or replace function private.assert_appointment_within_hours(
    p_start_at timestamptz,
    p_end_at timestamptz
  ) returns void
  language plpgsql
  security definer
  set search_path to ''
  as $body$
declare
  v_time_zone text;
  v_start_local timestamp without time zone;
  v_end_local timestamp without time zone;
begin
  if p_start_at is null or p_end_at is null or p_end_at <= p_start_at then
    raise exception 'Appointment end time must be later than its start time.'
      using errcode = '22007';
  end if;

  select cs.time_zone
    into v_time_zone
  from public.clinic_settings as cs
  where cs.id = true;

  if v_time_zone is null or not exists (
    select 1
    from pg_catalog.pg_timezone_names as tz
    where tz.name = v_time_zone
  ) then
    raise exception 'Configure a valid clinic time zone before creating appointments.'
      using errcode = '22023';
  end if;

  v_start_local := p_start_at at time zone v_time_zone;
  v_end_local := p_end_at at time zone v_time_zone;

  -- Unchanged business rule: an appointment must stay inside one local day.
  if v_start_local::date <> v_end_local::date then
    raise exception 'An appointment must start and end on the same local clinic day.'
      using errcode = '22023';
  end if;

  -- Working-hours lookup removed here.
end;
$body$;

  raise notice 'Rewrote private.assert_appointment_within_hours without the working-hours check';

  -- 3. Guard: refuse to drop the table while a routine body still reads it.
  --    The assertion no longer matches; the overlap trigger function is excluded
  --    because its trigger is dropped with the table and the function is dropped
  --    in step 5.
  for v_leftover in
    select
      n.nspname as schema_name,
      p.proname as function_name,
      pg_get_function_identity_arguments(p.oid) as identity_arguments
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname not in ('pg_catalog', 'information_schema')
      and p.prosrc ilike '%clinic_working_hours%'
      and p.proname <> 'prevent_overlapping_working_hours'
  loop
    raise exception
      'Routine %.%(%) still references clinic_working_hours. Capture its definition with docs/sql/08-inspect-working-hours-dependencies.sql and rewrite it explicitly before applying this migration.',
      v_leftover.schema_name,
      v_leftover.function_name,
      v_leftover.identity_arguments;
  end loop;

  -- 4. Drop the table. RLS policies, indexes, constraints and triggers on it go
  --    with it; a tracked dependent object makes this fail and roll back.
  drop table public.clinic_working_hours;
  raise notice 'Dropped public.clinic_working_hours';

  -- 5. Drop the overlap trigger function now that its trigger is gone, but only
  --    if no other table still uses it.
  for v_trigger_function in
    select
      p.oid as function_oid,
      n.nspname as schema_name,
      p.proname as function_name,
      pg_get_function_identity_arguments(p.oid) as identity_arguments
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = 'prevent_overlapping_working_hours'
  loop
    if exists (
      select 1
      from pg_trigger tg
      where tg.tgfoid = v_trigger_function.function_oid
        and not tg.tgisinternal
    ) then
      raise exception
        'Function %.% is still used by another trigger; refusing to drop it.',
        v_trigger_function.schema_name,
        v_trigger_function.function_name;
    end if;

    execute format(
      'drop function if exists %I.%I(%s)',
      v_trigger_function.schema_name,
      v_trigger_function.function_name,
      v_trigger_function.identity_arguments
    );

    raise notice 'Dropped working-hours trigger function %.%',
      v_trigger_function.schema_name, v_trigger_function.function_name;
  end loop;
end
$migration$;
