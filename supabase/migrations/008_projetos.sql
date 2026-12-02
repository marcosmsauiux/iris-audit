-- Iris: Módulo Projetos
-- Migration: 008_projetos.sql
-- Gestão de projetos internos (Kanban, briefing, atividade). Admin escreve, viewer só lê.

-- ─── Workspaces (gerenciáveis pelo admin) ──────────────────────────────
create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  color text not null,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- ─── Projetos ──────────────────────────────────────────────────────────
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces on delete restrict,
  title text not null,
  subtitle text,
  status text default 'planejamento' check (status in ('planejamento','em_execucao','pausado','concluido')),
  priority text default 'normal' check (priority in ('urgent','normal','low')),
  owner_id uuid references profiles,
  tags text[] default '{}',
  description text,
  objective text,
  justification text,
  time_estimate text,
  expected_impact text,
  state_current text,
  state_desired text,
  last_activity_at timestamptz default now(),
  created_at timestamptz default now()
);

-- ─── Colunas do kanban por projeto ─────────────────────────────────────
create table if not exists project_columns (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  name text not null,
  sort_order int not null,
  created_at timestamptz default now()
);

-- ─── Tarefas (cards do kanban) ─────────────────────────────────────────
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  column_id uuid references project_columns on delete cascade,
  title text not null,
  priority text default 'normal' check (priority in ('urgent','normal','low')),
  due_date date,
  assignee_id uuid references profiles,
  sort_order int default 0,
  completed_at timestamptz,
  created_at timestamptz default now()
);

-- ─── Subtarefas (dirigem o cálculo de progresso) ───────────────────────
create table if not exists subtasks (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks on delete cascade,
  title text not null,
  done boolean default false,
  sort_order int default 0,
  created_at timestamptz default now()
);

-- ─── Comentários de tarefa (só admin cria) ─────────────────────────────
create table if not exists task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks on delete cascade,
  author_id uuid references profiles,
  content text not null,
  created_at timestamptz default now()
);

-- ─── Atividade / timeline por projeto ──────────────────────────────────
create table if not exists project_activity (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  actor_id uuid references profiles,
  type text not null,
  payload jsonb default '{}',
  created_at timestamptz default now()
);

-- ─── Insights do Concierge de IA (VAZIA — usada só na próxima iteração) ─
create table if not exists project_insights (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects on delete cascade,
  period text,
  content text,
  created_at timestamptz default now()
);

-- ─── Índices ───────────────────────────────────────────────────────────
create index if not exists idx_projects_workspace on projects(workspace_id);
create index if not exists idx_columns_project on project_columns(project_id);
create index if not exists idx_tasks_project on tasks(project_id);
create index if not exists idx_tasks_column on tasks(column_id);
create index if not exists idx_subtasks_task on subtasks(task_id);
create index if not exists idx_comments_task on task_comments(task_id);
create index if not exists idx_activity_project on project_activity(project_id);

-- ─── RLS: admin = tudo, viewer = só SELECT (espelha 002_rls_policies.sql) ─
do $$
declare t text;
begin
  foreach t in array array[
    'workspaces','projects','project_columns','tasks',
    'subtasks','task_comments','project_activity','project_insights'
  ]
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists "all_select_%1$s" on %1$s', t);
    execute format('create policy "all_select_%1$s" on %1$s for select using (true)', t);

    execute format('drop policy if exists "admin_insert_%1$s" on %1$s', t);
    execute format($f$create policy "admin_insert_%1$s" on %1$s for insert
      with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'))$f$, t);

    execute format('drop policy if exists "admin_update_%1$s" on %1$s', t);
    execute format($f$create policy "admin_update_%1$s" on %1$s for update
      using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'))$f$, t);

    execute format('drop policy if exists "admin_delete_%1$s" on %1$s', t);
    execute format($f$create policy "admin_delete_%1$s" on %1$s for delete
      using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'))$f$, t);
  end loop;
end $$;

-- ─── Seed dos 3 workspaces ─────────────────────────────────────────────
insert into workspaces (name, color, sort_order)
select * from (values
  ('Trabalho', '#a78bfa', 0),
  ('Freelas', '#fbbf24', 1),
  ('Pessoal', '#22d3ee', 2)
) as v(name, color, sort_order)
where not exists (select 1 from workspaces);
