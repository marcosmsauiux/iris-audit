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
