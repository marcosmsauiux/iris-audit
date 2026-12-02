-- Iris: PWA push subscriptions and per-user notification preferences.

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  endpoint text not null unique,
  keys jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists notification_preferences (
  user_id uuid not null references profiles(id) on delete cascade,
  event_type text not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (user_id, event_type)
);

create index if not exists idx_push_subscriptions_user
  on push_subscriptions(user_id);
create index if not exists idx_notification_preferences_user
  on notification_preferences(user_id);

alter table push_subscriptions enable row level security;
alter table notification_preferences enable row level security;

create policy "users_select_own_push_subscriptions"
  on push_subscriptions for select using (auth.uid() = user_id);
create policy "users_insert_own_push_subscriptions"
  on push_subscriptions for insert with check (auth.uid() = user_id);
create policy "users_update_own_push_subscriptions"
  on push_subscriptions for update using (auth.uid() = user_id);
create policy "users_delete_own_push_subscriptions"
  on push_subscriptions for delete using (auth.uid() = user_id);

create policy "users_select_own_notification_preferences"
  on notification_preferences for select using (auth.uid() = user_id);
create policy "users_insert_own_notification_preferences"
  on notification_preferences for insert with check (auth.uid() = user_id);
create policy "users_update_own_notification_preferences"
  on notification_preferences for update using (auth.uid() = user_id);
create policy "users_delete_own_notification_preferences"
  on notification_preferences for delete using (auth.uid() = user_id);
