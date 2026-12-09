-- ============================================================
-- Migração: documentos emitidos (atestado, comparecimento, declaração)
-- Execute no SQL Editor do Supabase
-- ============================================================

create table if not exists public.patient_documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  patient_id uuid references public.patients on delete cascade not null,
  kind text not null check (kind in ('atestado', 'comparecimento', 'declaracao')),
  title text not null,
  body text not null,
  issued_on date not null,
  created_at timestamptz default now() not null
);

create index if not exists patient_documents_patient_id_idx
  on public.patient_documents (patient_id, issued_on desc);

alter table public.patient_documents enable row level security;

drop policy if exists "Usuários veem seus documentos" on public.patient_documents;
create policy "Usuários veem seus documentos"
  on public.patient_documents for select using (auth.uid() = user_id);

drop policy if exists "Usuários inserem documentos" on public.patient_documents;
create policy "Usuários inserem documentos"
  on public.patient_documents for insert with check (auth.uid() = user_id);

drop policy if exists "Usuários excluem seus documentos" on public.patient_documents;
create policy "Usuários excluem seus documentos"
  on public.patient_documents for delete using (auth.uid() = user_id);
