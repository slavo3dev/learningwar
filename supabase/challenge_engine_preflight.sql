-- Read-only inspection for the Challenge Engine.
-- Run in the Supabase SQL Editor before applying any challenge migration.
-- Share schema metadata only; do not share credentials or personal records.
-- Results are a single result set so every section appears in the SQL Editor.

with expected(name) as (
  values ('challenges'), ('challenge_goals'), ('challenge_milestones'),
    ('challenge_routines'), ('challenge_tasks'), ('challenge_task_events'),
    ('challenge_create_requests'), ('challenge_status_events')
),
objects as (
  select e.name, c.oid, c.relkind, c.relrowsecurity, c.relforcerowsecurity,
    pg_get_userbyid(c.relowner) as owner
  from expected e
  left join pg_namespace n on n.nspname = 'public'
  left join pg_class c on c.relnamespace = n.oid and c.relname = e.name
),
results as (
  -- Missing history can mean migrations were run manually.
  select 'migration_history' as section, '' as object_name,
    jsonb_build_object('relation', to_regclass('supabase_migrations.schema_migrations')) as details
  union all
  select 'object', o.name,
    jsonb_build_object('kind', o.relkind, 'rls_enabled', o.relrowsecurity,
      'rls_forced', o.relforcerowsecurity, 'owner', o.owner)
  from objects o
  union all
  select 'column', c.table_name,
    jsonb_build_object('position', c.ordinal_position, 'name', c.column_name,
      'type', c.data_type, 'udt', c.udt_name, 'nullable', c.is_nullable,
      'default', c.column_default)
  from information_schema.columns c
  join expected e on e.name = c.table_name
  where c.table_schema = 'public'
  union all
  -- Includes foreign keys that refer to an existing catalogue.
  select 'constraint', conrelid::regclass::text,
    jsonb_build_object('name', conname, 'type', contype,
      'definition', pg_get_constraintdef(oid))
  from pg_constraint
  where connamespace = 'public'::regnamespace
    and (conrelid in (select oid from objects where oid is not null)
      or confrelid = to_regclass('public.challenges'))
  union all
  select 'index', i.tablename,
    jsonb_build_object('name', i.indexname, 'definition', i.indexdef)
  from pg_indexes i
  join expected e on e.name = i.tablename
  where i.schemaname = 'public'
  union all
  select 'policy', p.tablename,
    jsonb_build_object('name', p.policyname, 'permissive', p.permissive,
      'roles', p.roles, 'command', p.cmd, 'using', p.qual, 'check', p.with_check)
  from pg_policies p
  join expected e on e.name = p.tablename
  where p.schemaname = 'public'
  union all
  select 'trigger', c.relname,
    jsonb_build_object('name', t.tgname, 'definition', pg_get_triggerdef(t.oid))
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join objects o on o.oid = c.oid
  where not t.tgisinternal
  union all
  select 'table_privileges', o.name,
    jsonb_build_object('role', r.rolname,
      'select', has_table_privilege(r.oid, o.oid, 'SELECT'),
      'insert', has_table_privilege(r.oid, o.oid, 'INSERT'),
      'update', has_table_privilege(r.oid, o.oid, 'UPDATE'),
      'delete', has_table_privilege(r.oid, o.oid, 'DELETE'))
  from objects o
  cross join pg_roles r
  where o.relkind in ('r', 'p', 'v', 'm', 'f')
    and r.rolname in ('anon', 'authenticated')
  union all
  select 'function', p.proname,
    jsonb_build_object('arguments', pg_get_function_identity_arguments(p.oid),
      'security_definer', p.prosecdef, 'configuration', p.proconfig,
      'anon_execute', has_function_privilege('anon', p.oid, 'EXECUTE'),
      'authenticated_execute', has_function_privilege('authenticated', p.oid, 'EXECUTE'))
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in ('create_challenge', 'set_challenge_status',
      'generate_challenge_tasks', 'record_challenge_task')
)
select section, object_name, details from results
order by section, object_name, details::text;
