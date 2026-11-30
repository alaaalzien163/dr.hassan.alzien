-- ============================================================================
-- Dr. Hassan Clinic — Phase 6 (Services) read-only inspection
-- ============================================================================
-- Purpose : capture the EXACT services schema, category tables/enums, grants,
--           RLS, triggers, service-related RPCs, and storage configuration
--           before any service code is written.
-- Safety  : SELECT statements only. No INSERT / UPDATE / DELETE / DDL, and no
--           service, invoice, or patient rows are read.
-- Run in  : Supabase Dashboard -> SQL Editor -> Run (runs as the postgres role).
-- Output  : one JSON cell named "inspection". Copy the whole value back.
-- ============================================================================

with
  service_tables as (
    select
      n.nspname as schema_name,
      c.relname as table_name,
      case c.relkind
        when 'r' then 'table'
        when 'p' then 'partitioned_table'
        when 'v' then 'view'
        when 'm' then 'materialized_view'
        when 'f' then 'foreign_table'
        else c.relkind::text
      end as kind,
      c.relrowsecurity as rls_enabled,
      c.relforcerowsecurity as rls_forced,
      c.reltuples::bigint as estimated_rows,
      obj_description(c.oid, 'pg_class') as comment
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and (
        c.relname ilike '%service%'
        or c.relname ilike '%categor%'
        or c.relname in ('invoices', 'invoice_items')
      )
    order by c.relname
  ),

  service_columns as (
    select
      c.relname as table_name,
      a.attnum as position,
      a.attname as column_name,
      format_type(a.atttypid, a.atttypmod) as data_type,
      not a.attnotnull as nullable,
      pg_get_expr(d.adbin, d.adrelid) as column_default,
      a.attidentity::text as identity,
      a.attgenerated::text as generated,
      col_description(c.oid, a.attnum) as comment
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
      and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and (
        c.relname ilike '%service%'
        or c.relname ilike '%categor%'
        or c.relname in ('invoices', 'invoice_items')
      )
    order by c.relname, a.attnum
  ),

  service_constraints as (
    select
      rel.relname as table_name,
      con.conname as name,
      con.contype::text as type,
      pg_get_constraintdef(con.oid, true) as definition
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where n.nspname = 'public'
      and (
        rel.relname ilike '%service%'
        or rel.relname ilike '%categor%'
        or rel.relname in ('invoices', 'invoice_items')
      )
    order by rel.relname, con.conname
  ),

  service_indexes as (
    select
      schemaname as schema_name,
      tablename as table_name,
      indexname as name,
      indexdef as definition
    from pg_indexes
    where schemaname = 'public'
      and (
        tablename ilike '%service%'
        or tablename ilike '%categor%'
        or tablename in ('invoices', 'invoice_items')
      )
    order by tablename, indexname
  ),

  service_triggers as (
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
      and (
        rel.relname ilike '%service%'
        or rel.relname ilike '%categor%'
        or rel.relname in ('invoices', 'invoice_items')
      )
    order by rel.relname, tg.tgname
  ),

  service_policies as (
    select
      schemaname as schema_name,
      tablename as table_name,
      policyname as name,
      permissive,
      array_to_string(roles, ',') as roles,
      cmd as command,
      qual as using_expression,
      with_check as with_check_expression
    from pg_policies
    where schemaname = 'public'
      and (
        tablename ilike '%service%'
        or tablename ilike '%categor%'
        or tablename in ('invoices', 'invoice_items')
      )
    order by tablename, policyname
  ),

  service_grants as (
    select
      table_schema as schema_name,
      table_name,
      grantee,
      privilege_type,
      is_grantable
    from information_schema.role_table_grants
    where table_schema = 'public'
      and (
        table_name ilike '%service%'
        or table_name ilike '%categor%'
        or table_name in ('invoices', 'invoice_items')
      )
    order by table_name, grantee, privilege_type
  ),

  service_functions as (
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
      case
        when l.lanname in ('sql', 'plpgsql') then pg_get_functiondef(p.oid)
        else null
      end as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_language l on l.oid = p.prolang
    where n.nspname = 'public'
      and p.prokind = 'f'
      and (
        p.proname ilike '%service%'
        or p.proname ilike '%categor%'
        or p.proname ilike '%price%'
      )
    order by p.proname
  ),

  service_enums as (
    select
      t.typname as name,
      array_agg(e.enumlabel order by e.enumsortorder) as values
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and (
        t.typname ilike '%service%'
        or t.typname ilike '%categor%'
        or t.typname ilike '%price%'
      )
    group by t.typname
    order by t.typname
  ),

  service_foreign_keys as (
    select
      src.relname as source_table,
      dst.relname as target_table,
      con.conname as name,
      pg_get_constraintdef(con.oid, true) as definition
    from pg_constraint con
    join pg_class src on src.oid = con.conrelid
    join pg_class dst on dst.oid = con.confrelid
    join pg_namespace n on n.oid = src.relnamespace
    where con.contype = 'f'
      and n.nspname = 'public'
      and (
        src.relname ilike '%service%'
        or dst.relname ilike '%service%'
        or src.relname ilike '%categor%'
        or dst.relname ilike '%categor%'
      )
    order by src.relname, con.conname
  ),

  storage_buckets as (
    select
      id,
      name,
      public,
      file_size_limit,
      allowed_mime_types,
      created_at,
      updated_at
    from storage.buckets
    order by name
  ),

  storage_policies as (
    select
      schemaname as schema_name,
      tablename as table_name,
      policyname as name,
      permissive,
      array_to_string(roles, ',') as roles,
      cmd as command,
      qual as using_expression,
      with_check as with_check_expression
    from pg_policies
    where schemaname = 'storage'
    order by tablename, policyname
  )

select jsonb_pretty(
  jsonb_build_object(
    'generated_at', now(),
    'current_user', current_user,
    'tables', (
      select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from service_tables t
    ),
    'columns', (
      select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from service_columns c
    ),
    'constraints', (
      select coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) from service_constraints k
    ),
    'indexes', (
      select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from service_indexes i
    ),
    'triggers', (
      select coalesce(jsonb_agg(to_jsonb(tr)), '[]'::jsonb) from service_triggers tr
    ),
    'rls_policies', (
      select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from service_policies p
    ),
    'grants', (
      select coalesce(jsonb_agg(to_jsonb(g)), '[]'::jsonb) from service_grants g
    ),
    'functions', (
      select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from service_functions f
    ),
    'enums', (
      select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) from service_enums e
    ),
    'foreign_keys', (
      select coalesce(jsonb_agg(to_jsonb(fk)), '[]'::jsonb) from service_foreign_keys fk
    ),
    'storage_buckets', (
      select coalesce(jsonb_agg(to_jsonb(b)), '[]'::jsonb) from storage_buckets b
    ),
    'storage_policies', (
      select coalesce(jsonb_agg(to_jsonb(sp)), '[]'::jsonb) from storage_policies sp
    )
  )
) as inspection;
