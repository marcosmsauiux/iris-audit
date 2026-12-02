-- Iris: Permissões granulares por usuário
-- Migration: 011_granular_permissions.sql
--
-- Admin = acesso total sempre. Demais usuários só veem o que o admin liberar
-- (profiles.permissions), e os Projetos são escopados pelos workspaces
-- permitidos (profiles.allowed_workspace_ids). O RLS abaixo espelha lib/permissions.ts
-- para travar o acesso inclusive via API direta.

-- ─── Colunas de permissão em profiles ──────────────────────────────────
alter table profiles add column if not exists permissions jsonb default '{}'::jsonb;
alter table profiles add column if not exists allowed_workspace_ids uuid[] default '{}'::uuid[];

-- ─── Helper: usuário atual pode ver este workspace? ────────────────────
create or replace function iris_can_see_workspace(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles p
    where p.id = auth.uid()
      and (
        p.role = 'admin'
        or (
          coalesce((p.permissions->>'projetos')::boolean, false)
          and ws = any(coalesce(p.allowed_workspace_ids, '{}'::uuid[]))
        )
      )
  );
$$;

-- ─── Reescrever SELECT das tabelas de Projetos ─────────────────────────
-- (INSERT/UPDATE/DELETE seguem admin-only, herdados de 008_projetos.sql)

-- workspaces
drop policy if exists "all_select_workspaces" on workspaces;
create policy "scoped_select_workspaces" on workspaces
  for select using (iris_can_see_workspace(id));

-- projects
drop policy if exists "all_select_projects" on projects;
create policy "scoped_select_projects" on projects
  for select using (iris_can_see_workspace(workspace_id));

-- project_columns (escopa pelo projeto pai)
drop policy if exists "all_select_project_columns" on project_columns;
create policy "scoped_select_project_columns" on project_columns
  for select using (
    exists (select 1 from projects pr where pr.id = project_columns.project_id
            and iris_can_see_workspace(pr.workspace_id))
  );

-- tasks
drop policy if exists "all_select_tasks" on tasks;
create policy "scoped_select_tasks" on tasks
  for select using (
    exists (select 1 from projects pr where pr.id = tasks.project_id
            and iris_can_see_workspace(pr.workspace_id))
  );

-- subtasks (task -> project -> workspace)
drop policy if exists "all_select_subtasks" on subtasks;
create policy "scoped_select_subtasks" on subtasks
  for select using (
    exists (
      select 1 from tasks tk
      join projects pr on pr.id = tk.project_id
      where tk.id = subtasks.task_id and iris_can_see_workspace(pr.workspace_id)
    )
  );

-- task_comments (task -> project -> workspace)
drop policy if exists "all_select_task_comments" on task_comments;
create policy "scoped_select_task_comments" on task_comments
  for select using (
    exists (
      select 1 from tasks tk
      join projects pr on pr.id = tk.project_id
      where tk.id = task_comments.task_id and iris_can_see_workspace(pr.workspace_id)
    )
  );

-- project_activity
drop policy if exists "all_select_project_activity" on project_activity;
create policy "scoped_select_project_activity" on project_activity
  for select using (
    exists (select 1 from projects pr where pr.id = project_activity.project_id
            and iris_can_see_workspace(pr.workspace_id))
  );

-- project_insights
drop policy if exists "all_select_project_insights" on project_insights;
create policy "scoped_select_project_insights" on project_insights
  for select using (
    exists (select 1 from projects pr where pr.id = project_insights.project_id
            and iris_can_see_workspace(pr.workspace_id))
  );
