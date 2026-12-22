-- Etapa 2: quartos, hóspedes (mínimo) e reservas, com cálculo automático,
-- bloqueio de sobreposição e atualização em tempo real.
-- Este script pode ser rodado mais de uma vez sem dar erro (idempotente).

create extension if not exists btree_gist;

-- ============================================================
-- QUARTOS
-- ============================================================
create table if not exists public.quartos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo text not null check (tipo in ('diaria', 'mensal', 'kitnete')),
  capacidade int not null default 2,
  precos jsonb not null default '{}'::jsonb,
  semanal numeric not null default 0,
  mensal numeric not null default 0,
  limpeza numeric not null default 0,
  status text not null default 'ativo' check (status in ('ativo', 'manutencao', 'inativo')),
  ordem int not null default 0,
  fotos jsonb not null default '[]'::jsonb,
  comodidades jsonb not null default '[]'::jsonb,
  obs text,
  ical_airbnb_url text,
  publicado_no_site boolean not null default false,
  criado_em timestamptz not null default now()
);

alter table public.quartos enable row level security;

drop policy if exists "quartos_select_logado" on public.quartos;
create policy "quartos_select_logado" on public.quartos
  for select to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid()));

drop policy if exists "quartos_insert_logado" on public.quartos;
create policy "quartos_insert_logado" on public.quartos
  for insert to authenticated
  with check (exists (select 1 from public.perfis where id = auth.uid()));

drop policy if exists "quartos_update_logado" on public.quartos;
create policy "quartos_update_logado" on public.quartos
  for update to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid()))
  with check (exists (select 1 from public.perfis where id = auth.uid()));

drop policy if exists "quartos_delete_admin" on public.quartos;
create policy "quartos_delete_admin" on public.quartos
  for delete to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid() and papel = 'admin'));

-- ============================================================
-- HÓSPEDES (versão mínima; a ficha completa vem na Etapa 4)
-- ============================================================
create table if not exists public.hospedes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  cpf text,
  nascimento date,
  whatsapp text,
  email text,
  nacionalidade text,
  profissao text,
  endereco text,
  cidade text,
  placa text,
  como_conheceu text,
  obs text,
  origem text not null default 'manual' check (origem in ('manual', 'reserva', 'formulario', 'site')),
  consentimento_lgpd_em timestamptz,
  criado_em timestamptz not null default now()
);

alter table public.hospedes enable row level security;

drop policy if exists "hospedes_select_logado" on public.hospedes;
create policy "hospedes_select_logado" on public.hospedes
  for select to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid()));

drop policy if exists "hospedes_insert_logado" on public.hospedes;
create policy "hospedes_insert_logado" on public.hospedes
  for insert to authenticated
  with check (exists (select 1 from public.perfis where id = auth.uid()));

drop policy if exists "hospedes_update_logado" on public.hospedes;
create policy "hospedes_update_logado" on public.hospedes
  for update to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid()))
  with check (exists (select 1 from public.perfis where id = auth.uid()));

-- ============================================================
-- RESERVAS
-- ============================================================
create table if not exists public.reservas (
  id uuid primary key default gen_random_uuid(),
  quarto_id uuid not null references public.quartos(id) on delete restrict,
  hospede_id uuid references public.hospedes(id) on delete set null,
  hospede_nome text not null,
  whatsapp text,
  documento text,
  checkin date not null,
  checkout date not null,
  num_hospedes int not null default 1,
  canal text not null default 'Direto'
    check (canal in ('Direto', 'Airbnb', 'Booking', 'Indicação', 'Empresa/convênio', 'Site')),
  valor numeric not null default 0,
  valor_liquido numeric not null default 0,
  comissao_pct numeric not null default 0,
  desconto numeric not null default 0,
  cobra_limpeza boolean not null default false,
  ajuste_manual boolean not null default false,
  calculo text,
  pagamento text not null default 'pendente' check (pagamento in ('pendente', 'sinal', 'pago')),
  valor_pago numeric not null default 0,
  data_pagamento date,
  forma text check (forma in ('Pix', 'Dinheiro', 'Cartão', 'Transferência', 'Repasse plataforma')),
  status text not null default 'confirmada'
    check (status in ('pre_reserva', 'confirmada', 'hospedado', 'finalizada', 'cancelada')),
  motivo_cancelamento text,
  origem text not null default 'painel' check (origem in ('painel', 'site', 'airbnb_ical')),
  uid_externo text,
  obs text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  criado_por uuid references auth.users(id),
  constraint reservas_checkout_depois_checkin check (checkout > checkin)
);

-- Impede duas reservas no mesmo quarto em datas que se cruzam
-- (o dia do check-out pode ser o check-in de outra reserva).
alter table public.reservas drop constraint if exists reservas_sem_sobreposicao;
alter table public.reservas
  add constraint reservas_sem_sobreposicao
  exclude using gist (
    quarto_id with =,
    daterange(checkin, checkout, '[)') with &&
  ) where (status <> 'cancelada');

alter table public.reservas enable row level security;

drop policy if exists "reservas_select_logado" on public.reservas;
create policy "reservas_select_logado" on public.reservas
  for select to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid()));

drop policy if exists "reservas_insert_logado" on public.reservas;
create policy "reservas_insert_logado" on public.reservas
  for insert to authenticated
  with check (exists (select 1 from public.perfis where id = auth.uid()));

drop policy if exists "reservas_update_logado" on public.reservas;
create policy "reservas_update_logado" on public.reservas
  for update to authenticated
  using (exists (select 1 from public.perfis where id = auth.uid()))
  with check (exists (select 1 from public.perfis where id = auth.uid()));

-- Mantém "atualizado_em" em dia sozinho
create or replace function public.tg_atualiza_timestamp()
returns trigger language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

drop trigger if exists trg_reservas_atualizado on public.reservas;
create trigger trg_reservas_atualizado
  before update on public.reservas
  for each row execute function public.tg_atualiza_timestamp();

-- ============================================================
-- TEMPO REAL (as telas atualizam sozinhas)
-- ============================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'quartos'
  ) then
    alter publication supabase_realtime add table public.quartos;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reservas'
  ) then
    alter publication supabase_realtime add table public.reservas;
  end if;
end $$;

-- ============================================================
-- QUARTOS INICIAIS (modelo a conferir com os donos — seção 5.1 do prompt)
-- ============================================================
do $$
begin
  if not exists (select 1 from public.quartos) then
    insert into public.quartos (nome, tipo, capacidade, precos, semanal, mensal, limpeza, status, ordem, obs)
    values
      ('Quarto 1', 'diaria', 2, '{"1":70,"2":140}'::jsonb, 0, 0, 0, 'ativo', 1, 'Confira capacidade e preços'),
      ('Quarto 2', 'diaria', 3, '{"1":70,"2":140,"3":180}'::jsonb, 0, 0, 0, 'ativo', 2, 'Confira capacidade e preços'),
      ('Quarto 3', 'mensal', 2, '{"1":70,"2":140}'::jsonb, 350, 950, 0, 'ativo', 3, 'Confira capacidade e preços'),
      ('Quarto 4', 'diaria', 4, '{"1":70,"2":140,"3":180,"4":220}'::jsonb, 0, 0, 0, 'ativo', 4, 'Confira capacidade e preços'),
      ('Quarto 5', 'mensal', 2, '{"1":70,"2":140}'::jsonb, 350, 1000, 0, 'ativo', 5, 'Confira capacidade e preços'),
      ('Kitnete 1', 'kitnete', 2, '{"1":70,"2":140}'::jsonb, 0, 800, 0, 'ativo', 6, 'Confira capacidade e preços'),
      ('Kitnete 2', 'kitnete', 2, '{"1":70,"2":140}'::jsonb, 0, 800, 0, 'ativo', 7, 'Confira capacidade e preços'),
      ('Kitnete 3', 'kitnete', 2, '{"1":70,"2":140}'::jsonb, 0, 800, 0, 'ativo', 8, 'Confira capacidade e preços'),
      ('Kitnete 4', 'kitnete', 2, '{"1":70,"2":140}'::jsonb, 0, 800, 0, 'ativo', 9, 'Confira capacidade e preços'),
      ('Kitnete 5', 'kitnete', 2, '{"1":70,"2":140}'::jsonb, 0, 800, 0, 'ativo', 10, 'Confira capacidade e preços'),
      ('Kitnete 6', 'kitnete', 2, '{"1":70,"2":140}'::jsonb, 0, 800, 0, 'ativo', 11, 'Confira capacidade e preços');
  end if;
end $$;
