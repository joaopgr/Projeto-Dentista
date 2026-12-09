-- ============================================================
-- Migração: Plano de tratamento
-- Execute no SQL Editor do Supabase
-- ============================================================

create table if not exists public.treatment_plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  patient_id uuid references public.patients on delete cascade not null,
  title text not null,
  status text default 'draft' not null check (
    status in ('draft', 'approved', 'in_progress', 'completed', 'cancelled')
  ),
  notes text,
  payment_id uuid references public.payments on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table if not exists public.treatment_plan_items (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  plan_id uuid references public.treatment_plans on delete cascade not null,
  procedure_type text not null,
  location_type text default 'tooth',
  tooth text,
  region text,
  surfaces text,
  condition text,
  amount numeric(12, 2) default 0 not null check (amount >= 0),
  status text default 'planned' not null check (
    status in ('planned', 'in_progress', 'done', 'cancelled')
  ),
  notes text,
  sort_order integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index if not exists treatment_plans_user_id_idx on public.treatment_plans (user_id);
create index if not exists treatment_plans_patient_id_idx on public.treatment_plans (patient_id);
create index if not exists treatment_plan_items_plan_id_idx on public.treatment_plan_items (plan_id);

drop trigger if exists treatment_plans_updated_at on public.treatment_plans;
create trigger treatment_plans_updated_at
  before update on public.treatment_plans
  for each row execute function public.handle_updated_at();

drop trigger if exists treatment_plan_items_updated_at on public.treatment_plan_items;
create trigger treatment_plan_items_updated_at
  before update on public.treatment_plan_items
  for each row execute function public.handle_updated_at();

alter table public.treatment_plans enable row level security;
alter table public.treatment_plan_items enable row level security;

drop policy if exists "Usuários veem seus planos" on public.treatment_plans;
create policy "Usuários veem seus planos"
  on public.treatment_plans for select using (auth.uid() = user_id);

drop policy if exists "Usuários inserem planos" on public.treatment_plans;
create policy "Usuários inserem planos"
  on public.treatment_plans for insert with check (auth.uid() = user_id);

drop policy if exists "Usuários atualizam seus planos" on public.treatment_plans;
create policy "Usuários atualizam seus planos"
  on public.treatment_plans for update using (auth.uid() = user_id);

drop policy if exists "Usuários excluem seus planos" on public.treatment_plans;
create policy "Usuários excluem seus planos"
  on public.treatment_plans for delete using (auth.uid() = user_id);

drop policy if exists "Usuários veem itens do plano" on public.treatment_plan_items;
create policy "Usuários veem itens do plano"
  on public.treatment_plan_items for select using (auth.uid() = user_id);

drop policy if exists "Usuários inserem itens do plano" on public.treatment_plan_items;
create policy "Usuários inserem itens do plano"
  on public.treatment_plan_items for insert with check (auth.uid() = user_id);

drop policy if exists "Usuários atualizam itens do plano" on public.treatment_plan_items;
create policy "Usuários atualizam itens do plano"
  on public.treatment_plan_items for update using (auth.uid() = user_id);

drop policy if exists "Usuários excluem itens do plano" on public.treatment_plan_items;
create policy "Usuários excluem itens do plano"
  on public.treatment_plan_items for delete using (auth.uid() = user_id);
