-- ============================================================================
-- Dr. Hassan Clinic - read-only database inspection
-- ============================================================================
-- Purpose : capture the real schema, enums, RPC signatures, triggers, RLS
--           policies, grants, and storage configuration before any database
--           integration is written.
-- Safety  : this script contains SELECT statements only. It performs no
--           INSERT, UPDATE, DELETE, DDL, or privilege changes.
-- Output  : one JSON document (inspection_report) that can be copied back to
--           the development session.
-- Run in  : Supabase Dashboard -> SQL Editor (runs as the postgres role).
-- ============================================================================

with
  tables as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', c.relname,
          'kind',
            case c.relkind
              when 'r' then 'table'
              when 'p' then 'partitioned_table'
              when 'v' then 'view'
              when 'm' then 'materialized_view'
              when 'f' then 'foreign_table'
              else c.relkind::text
            end,
          'rls_enabled', c.relrowsecurity,
          'rls_forced', c.relforcerowsecurity,
          'estimated_rows', c.reltuples::bigint,
          'comment', obj_description(c.oid, 'pg_class')
        )
        order by n.nspname, c.relname
      ),
      '[]'::jsonb
    ) as data
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'v', 'm', 'f')
  ),

  columns as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'table', table_name,
          'position', ordinal_position,
          'name', column_name,
          'data_type', data_type,
          'udt_schema', udt_schema,
          'udt_name', udt_name,
          'nullable', is_nullable,
          'default', column_default,
          'identity', is_identity,
          'identity_generation', identity_generation,
          'generated', is_generated,
          'generation_expression', generation_expression
        )
        order by table_name, ordinal_position
      ),
      '[]'::jsonb
    ) as data
    from information_schema.columns
    where table_schema = 'public'
  ),

  constraints as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'table', rel.relname,
          'name', con.conname,
          'type', con.contype::text,
          'definition', pg_get_constraintdef(con.oid, true)
        )
        order by rel.relname, con.conname
      ),
      '[]'::jsonb
    ) as data
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where n.nspname = 'public'
  ),

  indexes as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'table', tablename,
          'name', indexname,
          'definition', indexdef
        )
        order by tablename, indexname
      ),
      '[]'::jsonb
    ) as data
    from pg_indexes
    where schemaname = 'public'
  ),

  enums as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', t.typname,
          'values', (
            select coalesce(
              jsonb_agg(e.enumlabel order by e.enumsortorder),
              '[]'::jsonb
            )
            from pg_enum e
            where e.enumtypid = t.oid
          )
        )
        order by n.nspname, t.typname
      ),
      '[]'::jsonb
    ) as data
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typtype = 'e'
      and n.nspname in ('public', 'auth', 'storage')
  ),

  views as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', table_name,
          'definition', view_definition,
          'check_option', check_option,
          'is_updatable', is_updatable
        )
        order by table_name
      ),
      '[]'::jsonb
    ) as data
    from information_schema.views
    where table_schema = 'public'
  ),

  functions as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'name', p.proname,
          'kind', p.prokind::text,
          'identity_arguments', pg_get_function_identity_arguments(p.oid),
          'arguments', pg_get_function_arguments(p.oid),
          'result', pg_get_function_result(p.oid),
          'security_definer', p.prosecdef,
          'volatility', p.provolatile::text,
          'owner', pg_get_userbyid(p.proowner),
          'definition',
            case
              when p.prokind in ('f', 'p') then pg_get_functiondef(p.oid)
              else null
            end
        )
        order by n.nspname, p.proname,
          pg_get_function_identity_arguments(p.oid)
      ),
      '[]'::jsonb
    ) as data
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'auth')
      and p.prokind in ('f', 'p')
  ),

  triggers as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'schema', n.nspname,
          'table', rel.relname,
          'name', tg.tgname,
          'enabled', tg.tgenabled::text,
          'definition', pg_get_triggerdef(tg.oid, true)
        )
        order by n.nspname, rel.relname, tg.tgname
      ),
      '[]'::jsonb
    ) as data
    from pg_trigger tg
    join pg_class rel on rel.oid = tg.tgrelid
    join pg_namespace n on n.oid = rel.relnamespace
    where not tg.tgisinternal
      and n.nspname in ('public', 'auth')
  ),

  policies as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'schema', schemaname,
          'table', tablename,
          'name', policyname,
          'permissive', permissive,
          'roles', roles,
          'command', cmd,
          'using', qual,
          'with_check', with_check
        )
        order by schemaname, tablename, policyname
      ),
      '[]'::jsonb
    ) as data
    from pg_policies
    where schemaname in ('public', 'storage')
  ),

  grants as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'table', table_name,
          'grantee', grantee,
          'privilege', privilege_type,
          'grantable', is_grantable
        )
        order by table_name, grantee, privilege_type
      ),
      '[]'::jsonb
    ) as data
    from information_schema.role_table_grants
    where table_schema = 'public'
  ),

  sequences as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', sequence_name,
          'data_type', data_type,
          'start', start_value,
          'increment', increment,
          'cycle', cycle_option
        )
        order by sequence_name
      ),
      '[]'::jsonb
    ) as data
    from information_schema.sequences
    where sequence_schema = 'public'
  ),

  storage_buckets as (
    select coalesce(
      jsonb_agg(to_jsonb(b) order by b.name),
      '[]'::jsonb
    ) as data
    from storage.buckets b
  ),

  auth_user_columns as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'column', column_name,
          'type', data_type,
          'nullable', is_nullable,
          'default', column_default
        )
        order by ordinal_position
      ),
      '[]'::jsonb
    ) as data
    from information_schema.columns
    where table_schema = 'auth'
      and table_name = 'users'
  ),

  extensions as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', e.extname,
          'schema', n.nspname,
          'version', e.extversion
        )
        order by e.extname
      ),
      '[]'::jsonb
    ) as data
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
  )

select jsonb_pretty(
  jsonb_build_object(
    'generated_at', now(),
    'database', current_database(),
    'server_version', current_setting('server_version'),
    'current_user', current_user,
    'public_tables', (select data from tables),
    'columns', (select data from columns),
    'constraints', (select data from constraints),
    'indexes', (select data from indexes),
    'enums', (select data from enums),
    'views', (select data from views),
    'functions', (select data from functions),
    'triggers', (select data from triggers),
    'rls_policies', (select data from policies),
    'grants', (select data from grants),
    'sequences', (select data from sequences),
    'storage_buckets', (select data from storage_buckets),
    'auth_user_columns', (select data from auth_user_columns),
    'extensions', (select data from extensions)
  )
) as inspection_report;

-- Optional: run separately only if the project uses the Supabase CLI.
-- select version, name, inserted_at
-- from supabase_migrations.schema_migrations
-- order by version;
