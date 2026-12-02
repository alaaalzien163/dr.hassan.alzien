-- ============================================================================
-- Dr. Hassan Clinic — Working Hours removal: read-only dependency inspection
-- ============================================================================
-- Purpose : capture EVERY database object that still depends on the working
--           hours feature before `supabase/migrations/*_remove_clinic_working_hours.sql`
--           is applied.
-- Safety  : SELECT statements only. No INSERT / UPDATE / DELETE / DDL, and no
--           patient or appointment rows are read.
-- Run in  : Supabase Dashboard -> SQL Editor -> Run (runs as the postgres role).
-- Output  : one JSON cell named "inspection". Copy the whole value back.
--
-- Keep this output with the migration. If `routine_bodies` shows an appointment
-- RPC or another routine that still reads `clinic_working_hours` directly, stop:
-- the guarded migration will deliberately abort instead of leaving a broken RPC.
-- ============================================================================

with
  working_hours_table as (
    select c.oid, n.nspname as schema_name, c.relname as table_name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'clinic_working_hours'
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
      and c.relname = 'clinic_working_hours'
    order by a.attnum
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
      and rel.relname = 'clinic_working_hours'
    order by con.conname
  ),

  indexes as (
    select indexname as name, indexdef as definition
    from pg_indexes
    where schemaname = 'public'
      and tablename = 'clinic_working_hours'
    order by indexname
  ),

  triggers as (
    select
      tg.tgname as name,
      tg.tgenabled::text as enabled,
      pg_get_triggerdef(tg.oid, true) as definition
    from pg_trigger tg
    join pg_class rel on rel.oid = tg.tgrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where not tg.tgisinternal
      and n.nspname = 'public'
      and rel.relname = 'clinic_working_hours'
    order by tg.tgname
  ),

  policies as (
    select
      policyname as name,
      permissive,
      roles::text as roles,
      cmd as command,
      qual as using_expression,
      with_check as with_check_expression
    from pg_policies
    where schemaname = 'public'
      and tablename = 'clinic_working_hours'
    order by policyname
  ),

  -- Every routine whose body mentions the feature. This is the authoritative
  -- check because plpgsql body references are not tracked in pg_depend.
  routine_bodies as (
    select
      n.nspname as schema_name,
      p.proname as name,
      p.prokind::text as kind,
      pg_get_function_identity_arguments(p.oid) as identity_arguments,
      pg_get_function_result(p.oid) as result_type,
      pg_get_functiondef(p.oid) as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname not in ('pg_catalog', 'information_schema')
      and (
        p.prosrc ilike '%clinic_working_hours%'
        or p.prosrc ilike '%assert_appointment_within_hours%'
        or p.prosrc ilike '%prevent_overlapping_working_hours%'
        or p.proname ilike '%working_hours%'
        or p.proname ilike '%assert_appointment%'
      )
    order by n.nspname, p.proname
  ),

  -- Objects tracked by PostgreSQL as depending on the table itself
  -- (views, foreign keys, other relations).
  table_dependencies as (
    select
      case d.refclassid
        when 'pg_class'::regclass then 'relation'
        when 'pg_proc'::regclass then 'routine'
        when 'pg_constraint'::regclass then 'constraint'
        else d.refclassid::text
      end as referenced_kind,
      coalesce(
        (
          select n.nspname || '.' || c.relname
          from pg_class c
          join pg_namespace n on n.oid = c.relnamespace
          where c.oid = d.refobjid
        ),
        (
          select n.nspname || '.' || p.proname
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
          where p.oid = d.refobjid
        ),
        d.refobjid::text
      ) as referenced_object,
      (
        select n.nspname || '.' || p.proname
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where p.oid = d.objid
      ) as dependent_object
    from pg_depend d
    where d.refobjid in (select oid from working_hours_table)
      and d.deptype = 'n'
  ),

  dependent_views as (
    select schemaname as schema_name, viewname as name, definition
    from pg_views
    where definition ilike '%clinic_working_hours%'
    union all
    select schemaname, matviewname, definition
    from pg_matviews
    where definition ilike '%clinic_working_hours%'
  )

select jsonb_pretty(
  jsonb_build_object(
    'generated_at', now(),
    'current_user', current_user,
    'table_exists', exists (select 1 from working_hours_table),
    'columns', (select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from columns c),
    'constraints', (select coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) from constraints k),
    'indexes', (select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from indexes i),
    'triggers', (select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from triggers t),
    'rls_policies', (select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from policies p),
    'routine_bodies', (select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) from routine_bodies r),
    'table_dependencies', (select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from table_dependencies d),
    'dependent_views', (select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) from dependent_views v)
  )
) as inspection;
