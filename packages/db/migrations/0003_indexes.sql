-- 0003_indexes.sql — query performance indexes

create index if not exists idx_participants_chancha_id on participants(chancha_id);
create index if not exists idx_participants_user_id    on participants(user_id);
create index if not exists idx_aportes_chancha_id      on aportes(chancha_id);
create index if not exists idx_gastos_chancha_id       on gastos(chancha_id);
create index if not exists idx_chanchas_invite_slug    on chanchas(invite_slug);
create index if not exists idx_chanchas_created_by     on chanchas(created_by);
create index if not exists idx_chanchas_status         on chanchas(status);
