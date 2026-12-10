-- =============================================================
-- ÉQUIPE D'AGENTS : dépôt de documents et missions
-- =============================================================
-- agent_id porte l'identifiant du catalogue (AG-01 … AG-57).

create table agent_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  agent_id text not null,
  name text not null,
  storage_path text not null unique,
  mime_type text,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  created_at timestamptz not null default now()
);

create table agent_missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  project_id uuid references projects(id) on delete set null,
  agent_id text not null,
  request text not null,
  status text not null default 'running'
    check (status in ('running', 'to_validate', 'validated', 'failed')),
  document_names text[] not null default '{}',
  result jsonb,
  error text,
  model text,
  input_tokens integer,
  output_tokens integer,
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_agent_documents_owner on agent_documents(user_id, agent_id);
create index idx_agent_missions_owner on agent_missions(user_id, agent_id, created_at desc);

-- La base en ligne n'a pas la fonction update_updated_at() de la migration 001 : on la crée ici.
create function public.update_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger trg_agent_missions_updated
  before update on agent_missions
  for each row execute function update_updated_at();

alter table agent_documents enable row level security;
alter table agent_missions enable row level security;

create policy "agent_documents_own" on agent_documents
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "agent_missions_own" on agent_missions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- =============================================================
-- STOCKAGE : un dossier privé par utilisateur
-- =============================================================
-- Chemin d'un fichier : <user_id>/<agent_id>/<uuid>-<nom>

insert into storage.buckets (id, name, public, file_size_limit)
values ('agent-documents', 'agent-documents', false, 10485760)
on conflict (id) do nothing;

create policy "agent_documents_storage_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'agent-documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "agent_documents_storage_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'agent-documents' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "agent_documents_storage_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'agent-documents' and (storage.foldername(name))[1] = auth.uid()::text);
