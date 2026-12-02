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
