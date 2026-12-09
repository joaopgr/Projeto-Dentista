-- ============================================================
-- Migração: faces e problema do dente no plano
-- Execute no SQL Editor se o 006 já tiver sido rodado antes
-- ============================================================

alter table public.treatment_plan_items
  add column if not exists surfaces text;

alter table public.treatment_plan_items
  add column if not exists condition text;
