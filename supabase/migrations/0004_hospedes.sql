-- Etapa 4: ficha completa de hóspedes, frequência e mesclagem de cadastros.
-- Idempotente — pode rodar mais de uma vez sem dar erro.

alter table public.hospedes add column if not exists data_prevista_chegada date;
alter table public.hospedes add column if not exists data_prevista_saida date;
alter table public.hospedes add column if not exists acompanhantes text;
alter table public.hospedes add column if not exists motivo_viagem text;
-- Outros nomes já usados pra essa pessoa (ex.: "Rafafel" quando o cadastro é
-- "Rafael Fioravante") — preenchido pelo botão "Mesclar hóspedes".
alter table public.hospedes add column if not exists apelidos text[] not null default '{}';

drop policy if exists "hospedes_delete_admin" on public.hospedes;
create policy "hospedes_delete_admin" on public.hospedes
  for delete to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid() and papel = 'admin'));

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hospedes'
  ) then
    alter publication supabase_realtime add table public.hospedes;
  end if;
end $$;
