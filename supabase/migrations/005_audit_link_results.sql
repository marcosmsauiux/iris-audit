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
