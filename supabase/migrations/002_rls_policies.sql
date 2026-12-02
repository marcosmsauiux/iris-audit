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
