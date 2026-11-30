-- ============================================================================
-- Dr. Hassan Clinic — Phase 7 (Invoices & Payments) read-only inspection
-- ============================================================================
-- Purpose : capture the EXACT invoice/payment schema, constraints, generated
--           columns, triggers, RLS, grants, enums, sequences, the
--           invoice_balances view (reloptions / security_invoker) and the FULL
--           body of every invoice/payment RPC before any Phase 7 code exists.
-- Safety  : SELECT statements only. No INSERT / UPDATE / DELETE / DDL.
--           No invoice, item, payment, patient or appointment ROWS are read;
--           only catalog metadata and function definitions.
-- Run in  : Supabase Dashboard -> SQL Editor -> Run (runs as the postgres role).
-- Output  : one JSON cell named "inspection". Copy the whole value back.
-- ============================================================================

with
  target_tables as (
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
      c.reloptions as reloptions,
      c.reltuples::bigint as estimated_rows,
      obj_description(c.oid, 'pg_class') as comment
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and (
        c.relname in (
          'invoices',
          'invoice_items',
          'payments',
          'services',
          'patients',
          'appointments',
          'clinic_settings',
          'invoice_balances'
        )
        or c.relname ilike '%invoice%'
        or c.relname ilike '%payment%'
        or c.relname ilike '%discount%'
        or c.relname ilike '%receipt%'
      )
    order by c.relname
  ),

  target_columns as (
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
        c.relname in (
          'invoices',
          'invoice_items',
          'payments',
          'services',
          'patients',
          'appointments',
          'clinic_settings',
          'invoice_balances'
        )
        or c.relname ilike '%invoice%'
        or c.relname ilike '%payment%'
        or c.relname ilike '%discount%'
        or c.relname ilike '%receipt%'
      )
    order by c.relname, a.attnum
  ),

  target_constraints as (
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
        rel.relname in (
          'invoices',
          'invoice_items',
          'payments',
          'services',
          'patients',
          'appointments',
          'clinic_settings'
        )
        or rel.relname ilike '%invoice%'
        or rel.relname ilike '%payment%'
        or rel.relname ilike '%discount%'
        or rel.relname ilike '%receipt%'
      )
    order by rel.relname, con.conname
  ),

  target_indexes as (
    select
      schemaname as schema_name,
      tablename as table_name,
      indexname as name,
      indexdef as definition
    from pg_indexes
    where schemaname = 'public'
      and (
        tablename in (
          'invoices',
          'invoice_items',
          'payments',
          'services',
          'patients',
          'appointments',
          'clinic_settings'
        )
        or tablename ilike '%invoice%'
        or tablename ilike '%payment%'
        or tablename ilike '%discount%'
        or tablename ilike '%receipt%'
      )
    order by tablename, indexname
  ),

  target_triggers as (
    select
      rel.relname as table_name,
      tg.tgname as name,
      tg.tgenabled::text as enabled,
      pg_get_triggerdef(tg.oid, true) as definition,
      fn_ns.nspname as function_schema,
      p.proname as function_name
    from pg_trigger tg
    join pg_class rel on rel.oid = tg.tgrelid
    join pg_namespace n on n.oid = rel.relnamespace
    join pg_proc p on p.oid = tg.tgfoid
    join pg_namespace fn_ns on fn_ns.oid = p.pronamespace
    where not tg.tgisinternal
      and n.nspname = 'public'
      and (
        rel.relname in (
          'invoices',
          'invoice_items',
          'payments',
          'services',
          'patients',
          'appointments',
          'clinic_settings'
        )
        or rel.relname ilike '%invoice%'
        or rel.relname ilike '%payment%'
        or rel.relname ilike '%discount%'
        or rel.relname ilike '%receipt%'
      )
    order by rel.relname, tg.tgname
  ),

  target_policies as (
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
        tablename in (
          'invoices',
          'invoice_items',
          'payments',
          'services',
          'patients',
          'appointments',
          'clinic_settings',
          'invoice_balances'
        )
        or tablename ilike '%invoice%'
        or tablename ilike '%payment%'
        or tablename ilike '%discount%'
        or tablename ilike '%receipt%'
      )
    order by tablename, policyname
  ),

  target_grants as (
    select
      table_schema as schema_name,
      table_name,
      grantee,
      privilege_type,
      is_grantable
    from information_schema.role_table_grants
    where table_schema = 'public'
      and (
        table_name in (
          'invoices',
          'invoice_items',
          'payments',
          'services',
          'patients',
          'appointments',
          'clinic_settings',
          'invoice_balances'
        )
        or table_name ilike '%invoice%'
        or table_name ilike '%payment%'
        or table_name ilike '%discount%'
        or table_name ilike '%receipt%'
      )
    order by table_name, grantee, privilege_type
  ),

  view_definitions as (
    select
      c.relname as view_name,
      c.reloptions,
      pg_get_viewdef(c.oid, true) as definition
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('v', 'm')
      and (
        c.relname in ('invoice_balances')
        or c.relname ilike '%invoice%'
        or c.relname ilike '%payment%'
        or c.relname ilike '%balance%'
      )
    order by c.relname
  ),

  relevant_functions as (
    select distinct p.oid
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and (
        p.proname in (
          'create_draft_invoice',
          'update_draft_invoice',
          'add_invoice_item',
          'update_invoice_item',
          'remove_invoice_item',
          'set_invoice_discount',
          'issue_invoice',
          'void_invoice',
          'record_cash_payment',
          'reverse_payment',
          'get_dashboard_summary'
        )
        or p.proname ilike '%invoice%'
        or p.proname ilike '%payment%'
        or p.proname ilike '%discount%'
        or p.proname ilike '%receipt%'
        or p.proname ilike '%balance%'
        or p.proname ilike '%tax%'
        or p.proname ilike '%void%'
        or p.proname ilike '%reverse%'
        or p.proname ilike '%issue%'
        or p.prosrc ilike '%invoices%'
        or p.prosrc ilike '%invoice_items%'
        or p.prosrc ilike '%payments%'
        or p.prosrc ilike '%invoice_balances%'
      )
  ),

  function_details as (
    select
      p.proname as name,
      pg_get_function_identity_arguments(p.oid) as identity_arguments,
      pg_get_function_arguments(p.oid) as arguments_with_defaults,
      pg_get_function_result(p.oid) as result,
      p.prosecdef as security_definer,
      p.provolatile::text as volatility,
      p.proconfig as function_settings,
      coalesce(array_to_string(p.proacl, ','), '') as acl,
      pg_get_userbyid(p.proowner) as owner,
      l.lanname as language,
      case
        when l.lanname in ('sql', 'plpgsql') then pg_get_functiondef(p.oid)
        else p.prosrc
      end as definition
    from relevant_functions r
    join pg_proc p on p.oid = r.oid
    join pg_language l on l.oid = p.prolang
    order by p.proname
  ),

  function_grants as (
    select
      p.proname as function_name,
      pg_get_function_identity_arguments(p.oid) as identity_arguments,
      case
        when a.grantee = 0 then 'PUBLIC'
        else pg_get_userbyid(a.grantee)
      end as grantee,
      a.privilege_type,
      a.is_grantable
    from relevant_functions r
    join pg_proc p on p.oid = r.oid
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    order by p.proname, grantee, a.privilege_type
  ),

  public_enums as (
    select
      t.typname as name,
      array_agg(e.enumlabel order by e.enumsortorder) as values
    from pg_type t
    join pg_enum e on e.enumtypid = t.oid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
    group by t.typname
    order by t.typname
  ),

  target_sequences as (
    select
      schemaname as schema_name,
      sequencename as name,
      data_type,
      start_value,
      increment_by,
      cycle,
      cache_size,
      last_value
    from pg_sequences
    where schemaname = 'public'
      and (
        sequencename ilike '%invoice%'
        or sequencename ilike '%payment%'
        or sequencename ilike '%receipt%'
      )
    order by sequencename
  ),

  target_foreign_keys as (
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
        src.relname in ('invoices', 'invoice_items', 'payments', 'appointments', 'patients')
        or dst.relname in ('invoices', 'invoice_items', 'payments', 'services', 'patients')
        or src.relname ilike '%invoice%'
        or src.relname ilike '%payment%'
        or dst.relname ilike '%invoice%'
        or dst.relname ilike '%payment%'
      )
    order by src.relname, con.conname
  ),

  rls_helpers as (
    select
      p.proname as name,
      pg_get_function_identity_arguments(p.oid) as identity_arguments,
      p.prosecdef as security_definer,
      p.proconfig as function_settings,
      pg_get_functiondef(p.oid) as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname in ('is_active_dentist', 'current_dentist_id')
    order by p.proname
  )

select jsonb_pretty(
  jsonb_build_object(
    'generated_at', now(),
    'current_user', current_user,
    'tables', (
      select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) from target_tables t
    ),
    'columns', (
      select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from target_columns c
    ),
    'constraints', (
      select coalesce(jsonb_agg(to_jsonb(k)), '[]'::jsonb) from target_constraints k
    ),
    'indexes', (
      select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from target_indexes i
    ),
    'triggers', (
      select coalesce(jsonb_agg(to_jsonb(tr)), '[]'::jsonb) from target_triggers tr
    ),
    'rls_policies', (
      select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from target_policies p
    ),
    'grants', (
      select coalesce(jsonb_agg(to_jsonb(g)), '[]'::jsonb) from target_grants g
    ),
    'views', (
      select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) from view_definitions v
    ),
    'functions', (
      select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb) from function_details f
    ),
    'function_grants', (
      select coalesce(jsonb_agg(to_jsonb(fg)), '[]'::jsonb) from function_grants fg
    ),
    'enums', (
      select coalesce(jsonb_agg(to_jsonb(e)), '[]'::jsonb) from public_enums e
    ),
    'sequences', (
      select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb) from target_sequences s
    ),
    'foreign_keys', (
      select coalesce(jsonb_agg(to_jsonb(fk)), '[]'::jsonb) from target_foreign_keys fk
    ),
    'rls_helpers', (
      select coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb) from rls_helpers h
    )
  )
) as inspection;
