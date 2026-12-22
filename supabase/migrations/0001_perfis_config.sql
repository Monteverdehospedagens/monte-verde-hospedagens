-- ============================================================================
-- Etapa 1 — Estrutura inicial: perfis (quem acessa e qual papel tem) e
-- config (ajustes gerais do sistema, como endereço e WhatsApp da pousada).
--
-- Como aplicar: cole este arquivo inteiro no SQL Editor do painel do Supabase
-- (seu projeto -> SQL Editor -> New query -> colar -> Run).
-- ============================================================================

-- Tabela de perfis: liga cada usuário do login (auth.users) a um nome e um
-- papel. "admin" vê tudo (inclusive financeiro/indicadores). "recepcao" não
-- vê valores de lucro, retiradas, poupança nem indicadores.
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  papel text not null default 'recepcao' check (papel in ('admin', 'recepcao')),
  criado_em timestamptz not null default now()
);

alter table public.perfis enable row level security;

-- Cada pessoa só enxerga o próprio perfil (nome e papel).
drop policy if exists "perfis_select_proprio" on public.perfis;
create policy "perfis_select_proprio"
  on public.perfis for select
  using (auth.uid() = id);

-- Ninguém edita o próprio papel pelo app (isso evita que a recepção se
-- promova sozinha a administrador). Mudança de papel é feita direto no
-- Supabase, por enquanto.

-- Quando uma nova pessoa é criada no login (Authentication -> Users do
-- Supabase), este gatilho cria automaticamente uma linha em "perfis" com
-- papel "recepcao". Depois, a Brenda ajusta manualmente para "admin" quando
-- for o caso (ela mesma, e o Fernando).
create or replace function public.criar_perfil_para_novo_usuario()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.perfis (id, nome, papel)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)),
    'recepcao'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_para_novo_usuario();

-- ----------------------------------------------------------------------------
-- Tabela de configurações gerais (chave/valor) — endereço, WhatsApp da
-- pousada, regras de preço editáveis, prazo da pré-reserva, etc.
-- ----------------------------------------------------------------------------
create table if not exists public.config (
  chave text primary key,
  valor jsonb not null,
  atualizado_em timestamptz not null default now()
);

alter table public.config enable row level security;

-- Qualquer pessoa logada pode ler as configurações (precisa, por exemplo,
-- para montar a mensagem de WhatsApp ou calcular preço).
drop policy if exists "config_select_logado" on public.config;
create policy "config_select_logado"
  on public.config for select
  using (auth.role() = 'authenticated');

-- Só administrador pode alterar configurações.
drop policy if exists "config_update_admin" on public.config;
create policy "config_update_admin"
  on public.config for update
  using (
    exists (
      select 1 from public.perfis
      where perfis.id = auth.uid() and perfis.papel = 'admin'
    )
  );

drop policy if exists "config_insert_admin" on public.config;
create policy "config_insert_admin"
  on public.config for insert
  with check (
    exists (
      select 1 from public.perfis
      where perfis.id = auth.uid() and perfis.papel = 'admin'
    )
  );

-- Dados iniciais de configuração (edite os valores aqui se precisar, e rode
-- de novo o "insert" só das linhas que faltarem).
insert into public.config (chave, valor) values
  ('pousada_nome', '"Monte Verde Hospedagens"'),
  ('pousada_endereco', '"Rua Roraima, 69 - Bairro Monte Verde, Itabirito/MG - CEP 35456-042"'),
  ('pousada_whatsapp', '"5531995671829"'),
  ('prazo_pre_reserva_horas', '24')
on conflict (chave) do nothing;
