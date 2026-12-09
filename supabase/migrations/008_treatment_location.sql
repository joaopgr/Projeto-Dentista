-- ============================================================
-- Migração: local do procedimento (dente, arcada, tecidos etc.)
-- Execute no SQL Editor do Supabase
-- ============================================================

alter table public.treatment_plan_items
  add column if not exists location_type text default 'tooth';

alter table public.treatment_plan_items
  add column if not exists region text;

update public.treatment_plan_items
set location_type = 'tooth'
where location_type is null;
