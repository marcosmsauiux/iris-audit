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
