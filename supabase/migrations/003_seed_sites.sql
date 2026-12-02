-- Migration: 003_seed_sites.sql
-- Sites de exemplo. Uma instalação real cadastra os seus em /admin/sites.

insert into sites (name, short, url, color, active) values
  ('Site Alfa',  'ALF', 'https://alfa.example.com',  '#a78bfa', true),
  ('Site Beta',  'BET', 'https://beta.example.com',  '#f472b6', true),
  ('Site Gama',  'GAM', 'https://gama.example.com',  '#fb923c', true),
  ('Site Delta', 'DEL', 'https://delta.example.com', '#22d3ee', true)
on conflict do nothing;
