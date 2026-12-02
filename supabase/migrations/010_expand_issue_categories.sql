-- Aceita as categorias emitidas pelas checagens visuais recentes.
alter table issues drop constraint if exists issues_category_check;

alter table issues
  add constraint issues_category_check
  check (category in ('link', 'layout', 'image', 'console', 'render', 'content'));
