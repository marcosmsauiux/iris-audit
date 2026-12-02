-- Iris — bootstrap completo (migrations 001..008) para projeto Supabase novo
-- Gerado em ordem. Cole TUDO no SQL Editor do Supabase e clique Run.


-- ═══════════════════════════════════════════════════════════
-- 001_initial_schema.sql
-- ═══════════════════════════════════════════════════════════
-- Iris: Auditoria Visual em Tempo Real
-- Migration: 001_initial_schema.sql

-- Perfis de usuário (vinculado ao Supabase Auth)
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz default now()
);

-- Sites monitorados
create table if not exists sites (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short text not null,
  url text not null,
  color text not null,
  active boolean default true,
  created_at timestamptz default now()
);

-- URLs cadastradas manualmente por site
create table if not exists site_urls (
  id uuid primary key default gen_random_uuid(),
  site_id uuid references sites on delete cascade,
  url text not null,
  label text,
  is_blog_sample boolean default false,
  active boolean default true,
  created_at timestamptz default now()
);

-- Auditorias executadas
create table if not exists audits (
  id uuid primary key default gen_random_uuid(),
  site_id uuid references sites,
  triggered_by uuid references profiles,
  started_at timestamptz default now(),
  finished_at timestamptz,
  status text default 'running' check (status in ('running', 'completed', 'failed')),
  total_urls int default 0,
  total_links int default 0,
  total_issues int default 0,
  error_message text
);

-- Issues detectados (viram cards no Kanban)
create table if not exists issues (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references audits,
  site_id uuid references sites,
  title text not null,
  description text,
  category text check (category in ('link', 'layout', 'image', 'console', 'render', 'content')),
  severity text check (severity in ('critical', 'medium', 'low')),
  page_url text,
  affected_url text,
  evidence_url text,
  status text default 'todo' check (status in ('todo', 'in_progress', 'done')),
  days_open int default 0,
  detected_at timestamptz default now(),
  started_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz default now()
);

-- Comentários nos cards
create table if not exists issue_comments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid references issues on delete cascade,
  author_id uuid references profiles,
  content text not null,
  created_at timestamptz default now()
);

-- Histórico de movimentações no Kanban
create table if not exists issue_history (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid references issues,
  from_status text,
  to_status text,
  moved_by uuid references profiles,
  moved_at timestamptz default now()
);

-- Índices de performance
create index if not exists idx_issues_site_id on issues(site_id);
create index if not exists idx_issues_status on issues(status);
create index if not exists idx_issues_severity on issues(severity);
create index if not exists idx_issues_detected_at on issues(detected_at);
create index if not exists idx_site_urls_site_id on site_urls(site_id);
create index if not exists idx_audits_site_id on audits(site_id);
create index if not exists idx_issue_comments_issue_id on issue_comments(issue_id);

-- Enable Realtime nas tabelas críticas
alter publication supabase_realtime add table issues;
alter publication supabase_realtime add table audits;


-- ═══════════════════════════════════════════════════════════
-- 002_rls_policies.sql
-- ═══════════════════════════════════════════════════════════
-- Migration: 002_rls_policies.sql
-- Row Level Security: admin tem tudo, viewer só lê

-- profiles
alter table profiles enable row level security;
create policy "users_select_own" on profiles for select using (true);
create policy "users_update_own" on profiles for update using (auth.uid() = id);

-- sites: todos leem, só admin escreve
alter table sites enable row level security;
create policy "all_select_sites" on sites for select using (true);
create policy "admin_insert_sites" on sites for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_update_sites" on sites for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_delete_sites" on sites for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- site_urls
alter table site_urls enable row level security;
create policy "all_select_site_urls" on site_urls for select using (true);
create policy "admin_insert_site_urls" on site_urls for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_update_site_urls" on site_urls for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_delete_site_urls" on site_urls for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- audits
alter table audits enable row level security;
create policy "all_select_audits" on audits for select using (true);
create policy "admin_insert_audits" on audits for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_update_audits" on audits for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- issues
alter table issues enable row level security;
create policy "all_select_issues" on issues for select using (true);
create policy "admin_insert_issues" on issues for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_update_issues" on issues for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_delete_issues" on issues for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- issue_comments
alter table issue_comments enable row level security;
create policy "all_select_comments" on issue_comments for select using (true);
create policy "admin_insert_comments" on issue_comments for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

-- issue_history
alter table issue_history enable row level security;
create policy "all_select_history" on issue_history for select using (true);
create policy "admin_insert_history" on issue_history for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));


-- ═══════════════════════════════════════════════════════════
-- 003_seed_sites.sql
-- ═══════════════════════════════════════════════════════════
-- Migration: 003_seed_sites.sql
-- Sites de exemplo. Uma instalação real cadastra os seus em /admin/sites.

insert into sites (name, short, url, color, active) values
  ('Site Alfa',  'ALF', 'https://alfa.example.com',  '#a78bfa', true),
  ('Site Beta',  'BET', 'https://beta.example.com',  '#f472b6', true),
  ('Site Gama',  'GAM', 'https://gama.example.com',  '#fb923c', true),
  ('Site Delta', 'DEL', 'https://delta.example.com', '#22d3ee', true)
on conflict do nothing;


-- ═══════════════════════════════════════════════════════════
-- 004_suppressions.sql
-- ═══════════════════════════════════════════════════════════
-- Audit suppressions: URLs that should be silenced in future audits (false positives)
CREATE TABLE IF NOT EXISTS audit_suppressions (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id     uuid        NOT NULL REFERENCES sites ON DELETE CASCADE,
  affected_url text       NOT NULL,
  reason      text,
  created_by  uuid        REFERENCES profiles,
  created_at  timestamp   DEFAULT now(),
  UNIQUE (site_id, affected_url)
);

ALTER TABLE audit_suppressions ENABLE ROW LEVEL SECURITY;

-- Admin: full access
CREATE POLICY "admin_all_suppressions" ON audit_suppressions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Viewer: read only
CREATE POLICY "viewer_read_suppressions" ON audit_suppressions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'viewer'
    )
  );


-- ═══════════════════════════════════════════════════════════
-- 005_audit_link_results.sql
-- ═══════════════════════════════════════════════════════════
-- Migration: 005_audit_link_results.sql
-- Armazena todos os links verificados por auditoria (não só os com problema)

create table if not exists audit_link_results (
  id uuid primary key default gen_random_uuid(),
  audit_id uuid references audits on delete cascade,
  page_url text,
  url text not null,
  status int,
  ok boolean,
  response_time_ms int,
  is_image boolean default false,
  is_menu boolean default false,
  is_social boolean default false,
  is_skipped boolean default false,
  error text,
  created_at timestamptz default now()
);

create index if not exists idx_link_results_audit_id on audit_link_results(audit_id);

alter table audit_link_results enable row level security;
create policy "all_select_link_results" on audit_link_results for select using (true);


-- ═══════════════════════════════════════════════════════════
-- 006_site_expected_links.sql
-- ═══════════════════════════════════════════════════════════
-- Migration: 006_site_expected_links.sql
-- "Gabarito" de links importantes por site — usado para comparar com o que a auditoria encontra

create table if not exists site_expected_links (
  id uuid primary key default gen_random_uuid(),
  site_id uuid references sites on delete cascade,
  type text not null check (type in ('whatsapp', 'instagram', 'youtube', 'facebook', 'custom')),
  label text not null,
  expected_url text not null,
  active boolean default true,
  created_at timestamptz default now()
);

create index if not exists idx_expected_links_site_id on site_expected_links(site_id);

alter table site_expected_links enable row level security;
create policy "all_select_expected_links" on site_expected_links for select using (true);
create policy "admin_insert_expected_links" on site_expected_links for insert
  with check (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_update_expected_links" on site_expected_links for update
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));
create policy "admin_delete_expected_links" on site_expected_links for delete
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));


-- ═══════════════════════════════════════════════════════════
-- 007_site_url_layout.sql
-- ═══════════════════════════════════════════════════════════
-- Layout parameters per URL: baseline screenshot + CSS selectors
create table if not exists site_url_layout (
  id                      uuid primary key default gen_random_uuid(),
  site_url_id             uuid references site_urls on delete cascade not null unique,
  baseline_screenshot_url text,
  selectors               jsonb not null default '[]'::jsonb,
  last_audit_screenshot   text,
  created_at              timestamp default now(),
  updated_at              timestamp default now()
);

-- Auto-update updated_at
create or replace function update_site_url_layout_timestamp()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger site_url_layout_updated_at
  before update on site_url_layout
  for each row execute function update_site_url_layout_timestamp();

-- RLS
alter table site_url_layout enable row level security;

create policy "admin full access on site_url_layout"
  on site_url_layout for all
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "viewer read site_url_layout"
  on site_url_layout for select
  using (exists (select 1 from profiles where id = auth.uid() and role = 'viewer'));


-- ═══════════════════════════════════════════════════════════
-- 008_projetos.sql
-- ═══════════════════════════════════════════════════════════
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





