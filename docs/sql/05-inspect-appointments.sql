-- ============================================================================
-- Dr. Hassan Clinic — Phase 5 (Appointments) read-only inspection
-- ============================================================================
-- Purpose : capture the EXACT definitions of the appointment write RPCs and the
--           constraints/indexes/triggers they rely on, before any write
--           integration is written.
-- Safety  : SELECT statements only. No INSERT / UPDATE / DELETE / DDL, and no
--           patient or appointment rows are read.
-- Run in  : Supabase Dashboard -> SQL Editor -> Run (runs as the postgres role).
-- Output  : one JSON cell named "inspection". Copy the whole value back.
-- ============================================================================

with
  appointment_functions as (
    select
      p.proname as name,
      pg_get_function_identity_arguments(p.oid) as identity_arguments,
      pg_get_function_arguments(p.oid) as arguments_with_defaults,
      pg_get_function_result(p.oid) as result,
      p.prosecdef as security_definer,
      p.provolatile::text as volatility,
      p.proconfig as function_settings,
      coalesce(array_to_string(p.proacl, ','), '') as execute_grants,
      pg_get_userbyid(p.proowner) as owner,
      pg_get_functiondef(p.oid) as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and (
        p.proname in (
          'create_appointment',
          'update_appointment',
          'set_appointment_status',
          'get_available_slots'
        )
        or p.proname ilike '%appointment%'
        or p.proname ilike '%slot%'
      )
  ),

  columns as (
    select
      c.relname as table_name,
      a.attname as column_name,
      format_type(a.atttypid, a.atttypmod) as data_type,
      not a.attnotnull as nullable,
      pg_get_expr(d.adbin, d.adrelid) as column_default
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a
      on a.attrelid = c.oid
     and a.attnum > 0
     and not a.attisdropped
    left join pg_attrdef d
      on d.adrelid = c.oid
     and d.adnum = a.attnum
    where n.nspname = 'public'
      and c.relname in ('appointments', 'clinic_working_hours', 'clinic_settings')
    order by c.relname, a.attnum
  ),

  constraints as (
    select
      rel.relname as table_name,
      con.conname as name,
      con.contype::text as type,
      pg_get_constraintdef(con.oid, true) as definition
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where n.nspname = 'public'
      and rel.relname in ('appointments', 'clinic_working_hours')
    order by rel.relname, con.conname
  ),

  indexes as (
    select
      tablename as table_name,
      indexname as name,
      indexdef as definition
    from pg_indexes
    where schemaname = 'public'
      and tablename in ('appointments', 'clinic_working_hours', 'patients')
    order by tablename, indexname
  ),

  triggers as (
    select
      rel.relname as table_name,
      tg.tgname as name,
      tg.tgenabled::text as enabled,
      pg_get_triggerdef(tg.oid, true) as definition
    from pg_trigger tg
    join pg_class rel on rel.oid = tg.tgrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where not tg.tgisinternal
      and n.nspname = 'public'
      and rel.relname in ('appointments', 'clinic_working_hours')
    order by rel.relname, tg.tgname
  ),

  policies as (
    select
      schemaname as schema_name,
      tablename as table_name,
      policyname as name,
      permissive,
      roles::text as roles,
      cmd as command,
      qual as using_expression,
      with_check as with_check_expression
    from pg_policies
    where schemaname = 'public'
      and tablename in ('appointments', 'clinic_working_hours')
    order by tablename, policyname
  )

select jsonb_pretty(
  jsonb_build_object(
    'generated_at', now(),
    'current_user', current_user,
    'functions', (
      select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from appointment_functions f
    ),
    'columns', (
      select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from columns c
    ),
    'constraints', (
      select coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) from constraints k
    ),
    'indexes', (
      select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from indexes i
    ),
    'triggers', (
      select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from triggers t
    ),
    'rls_policies', (
      select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from policies p
    )
  )
) as inspection;
