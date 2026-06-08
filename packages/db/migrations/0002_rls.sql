-- 0002_rls.sql — Row Level Security policies
-- NOTE: the API uses the service-role key and bypasses RLS. These policies
-- protect direct client access (Supabase Realtime subscriptions, anon reads,
-- and any future direct-from-app queries).

alter table chanchas           enable row level security;
alter table participants       enable row level security;
alter table aportes            enable row level security;
alter table gastos             enable row level security;
alter table notifications_log  enable row level security;

-- Users can only see chanchas they participate in
create policy "member_access" on chanchas
  for select using (
    id in (
      select chancha_id from participants where user_id = auth.uid()
    )
  );

-- Anyone (incl. anon) can read an active chancha — powers the public invite view
create policy "public_invite_read" on chanchas
  for select using (status = 'activa');

-- Only the creator/admin can update the chancha
create policy "admin_update" on chanchas
  for update using (created_by = auth.uid());

-- Participants can see other participants in their chanchas only
create policy "participant_read" on participants
  for select using (
    chancha_id in (
      select chancha_id from participants where user_id = auth.uid()
    )
  );

-- Members can read aportes within their chanchas
create policy "aporte_read" on aportes
  for select using (
    chancha_id in (
      select chancha_id from participants where user_id = auth.uid()
    )
  );

-- Anyone can insert an aporte for themselves
create policy "self_aporte" on aportes
  for insert with check (
    participant_id in (
      select id from participants where user_id = auth.uid()
    )
  );

-- Admin can insert aportes on behalf of guests
create policy "admin_aporte" on aportes
  for insert with check (
    chancha_id in (
      select id from chanchas where created_by = auth.uid()
    )
  );

-- Members can read gastos within their chanchas
create policy "gasto_read" on gastos
  for select using (
    chancha_id in (
      select chancha_id from participants where user_id = auth.uid()
    )
  );
