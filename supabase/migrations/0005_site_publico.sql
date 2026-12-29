-- Etapa 6: site público de reservas — acesso anônimo (sem login) para ver
-- quartos publicados, consultar disponibilidade, pedir pré-reserva e
-- preencher a ficha de cadastro online. Seção 7 do prompt.
-- Este script pode ser rodado mais de uma vez sem dar erro (idempotente).

-- ============================================================
-- 1) Prazo da pré-reserva: quando ela "expira" se a pousada não confirmar.
-- ============================================================
alter table public.reservas add column if not exists expira_em timestamptz;

-- Configurações usadas pelo site público (seção 4 do prompt: a tabela
-- "config" também guarda link_mapa, hora_checkin e hora_checkout — valores
-- a conferir com a Brenda, mas já deixa algo padrão em vez de ficar vazio).
insert into public.config (chave, valor) values
  ('link_mapa', '"https://maps.google.com/?q=Rua+Roraima,+69+-+Monte+Verde,+Itabirito/MG"'),
  ('hora_checkin', '"14:00"'),
  ('hora_checkout', '"12:00"')
on conflict (chave) do nothing;

-- ============================================================
-- 2) Visitante do site (sem login) pode ver quartos publicados e as
--    configurações gerais (endereço, WhatsApp, nome da pousada).
-- ============================================================
drop policy if exists "quartos_select_publico" on public.quartos;
create policy "quartos_select_publico" on public.quartos
  for select to anon
  using (publicado_no_site = true);

drop policy if exists "config_select_publico" on public.config;
create policy "config_select_publico" on public.config
  for select to anon
  using (true);

-- ============================================================
-- 3) Disponibilidade: função segura que devolve, para um período e nº de
--    hóspedes, os quartos publicados e livres — sem expor nomes nem valores
--    de outras reservas. Roda com privilégio de dono (security definer)
--    porque precisa olhar a tabela "reservas", que o visitante não acessa
--    diretamente.
-- ============================================================
create or replace function public.quartos_disponiveis(
  p_checkin date,
  p_checkout date,
  p_hospedes int default 1
)
returns setof public.quartos
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_checkin is null or p_checkout is null or p_checkout <= p_checkin then
    raise exception 'Período inválido.';
  end if;

  return query
    select q.*
    from public.quartos q
    where q.publicado_no_site = true
      and q.status = 'ativo'
      and q.capacidade >= coalesce(p_hospedes, 1)
      and not exists (
        select 1 from public.reservas r
        where r.quarto_id = q.id
          and r.status <> 'cancelada'
          and r.checkin < p_checkout
          and r.checkout > p_checkin
      )
    order by q.ordem;
end;
$$;

grant execute on function public.quartos_disponiveis(date, date, int) to anon, authenticated;

-- ============================================================
-- 4) Pedido de pré-reserva vindo do site — valida os dados, cria ou
--    atualiza a ficha do hóspede (por CPF ou WhatsApp) e cria a reserva
--    com status "pre_reserva". O preço já vem calculado do site (mesma
--    regra da seção 5.2, usada também no painel) — a pousada confere e
--    pode ajustar ao confirmar.
-- ============================================================
create or replace function public.criar_pre_reserva(
  p_quarto_id uuid,
  p_checkin date,
  p_checkout date,
  p_num_hospedes int,
  p_nome text,
  p_whatsapp text,
  p_cpf text,
  p_email text,
  p_cidade text,
  p_valor numeric,
  p_calculo text,
  p_consentimento boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_quarto public.quartos;
  v_hospede_id uuid;
  v_nova_reserva_id uuid;
  v_prazo_horas int;
  v_pedidos_recentes int;
  v_whatsapp_so_numeros text;
begin
  if p_consentimento is not true then
    raise exception 'É preciso aceitar o uso dos dados (LGPD) para continuar.';
  end if;
  if p_nome is null or array_length(regexp_split_to_array(trim(p_nome), '\s+'), 1) < 2 then
    raise exception 'Informe seu nome completo (nome e sobrenome).';
  end if;
  v_whatsapp_so_numeros := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  if length(v_whatsapp_so_numeros) < 10 then
    raise exception 'Informe um WhatsApp válido, com DDD.';
  end if;
  if p_cidade is null or trim(p_cidade) = '' then
    raise exception 'Informe sua cidade.';
  end if;
  if p_cpf is null or trim(p_cpf) = '' then
    raise exception 'Informe seu CPF.';
  end if;
  if p_checkin is null or p_checkout is null or p_checkout <= p_checkin or p_checkin < current_date then
    raise exception 'Período inválido.';
  end if;

  -- Limite de envios: evita spam/abuso pelo mesmo WhatsApp.
  select count(*) into v_pedidos_recentes
  from public.reservas
  where origem = 'site' and whatsapp = p_whatsapp and criado_em > now() - interval '1 hour';
  if v_pedidos_recentes >= 5 then
    raise exception 'Muitos pedidos em pouco tempo. Tente novamente mais tarde ou fale com a gente pelo WhatsApp.';
  end if;

  select * into v_quarto from public.quartos
    where id = p_quarto_id and publicado_no_site = true and status = 'ativo';
  if not found then
    raise exception 'Quarto não encontrado ou indisponível.';
  end if;

  -- Acha ou cria a ficha do hóspede (por CPF, senão por WhatsApp).
  select id into v_hospede_id from public.hospedes where cpf = p_cpf and p_cpf is not null and trim(p_cpf) <> '';
  if v_hospede_id is null then
    select id into v_hospede_id from public.hospedes where whatsapp = p_whatsapp;
  end if;

  if v_hospede_id is not null then
    update public.hospedes
      set nome = p_nome, email = coalesce(nullif(trim(p_email), ''), email),
          cidade = p_cidade, whatsapp = p_whatsapp,
          cpf = coalesce(nullif(trim(p_cpf), ''), cpf)
      where id = v_hospede_id;
  else
    insert into public.hospedes (nome, cpf, whatsapp, email, cidade, origem, consentimento_lgpd_em)
    values (p_nome, nullif(trim(p_cpf), ''), p_whatsapp, nullif(trim(p_email), ''), p_cidade, 'site', now())
    returning id into v_hospede_id;
  end if;

  select (valor #>> '{}')::int into v_prazo_horas from public.config where chave = 'prazo_pre_reserva_horas';
  v_prazo_horas := coalesce(v_prazo_horas, 24);

  begin
    insert into public.reservas (
      quarto_id, hospede_id, hospede_nome, whatsapp, documento,
      checkin, checkout, num_hospedes, canal, valor, valor_liquido,
      calculo, pagamento, status, origem, expira_em
    ) values (
      p_quarto_id, v_hospede_id, p_nome, p_whatsapp, p_cpf,
      p_checkin, p_checkout, coalesce(p_num_hospedes, 1), 'Site', coalesce(p_valor, 0), coalesce(p_valor, 0),
      p_calculo, 'pendente', 'pre_reserva', 'site', now() + (v_prazo_horas || ' hours')::interval
    ) returning id into v_nova_reserva_id;
  exception when exclusion_violation then
    raise exception 'Essas datas acabaram de ser reservadas por outra pessoa. Escolha outras datas.';
  end;

  return v_nova_reserva_id;
end;
$$;

grant execute on function public.criar_pre_reserva(
  uuid, date, date, int, text, text, text, text, text, numeric, text, boolean
) to anon, authenticated;

-- ============================================================
-- 5) Ficha de cadastro online (sem reserva junto) — mesma ideia da seção 7:
--    "se o CPF ou o telefone já existir, atualiza a ficha".
-- ============================================================
create or replace function public.criar_ficha_hospede_site(
  p_nome text,
  p_cpf text,
  p_nascimento date,
  p_whatsapp text,
  p_email text,
  p_nacionalidade text,
  p_profissao text,
  p_endereco text,
  p_cidade text,
  p_data_prevista_chegada date,
  p_data_prevista_saida date,
  p_acompanhantes text,
  p_placa text,
  p_motivo_viagem text,
  p_como_conheceu text,
  p_obs text,
  p_consentimento boolean
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hospede_id uuid;
  v_whatsapp_so_numeros text;
  v_envios_recentes int;
begin
  if p_consentimento is not true then
    raise exception 'É preciso aceitar o uso dos dados (LGPD) para continuar.';
  end if;
  if p_nome is null or array_length(regexp_split_to_array(trim(p_nome), '\s+'), 1) < 2 then
    raise exception 'Informe o nome completo (nome e sobrenome).';
  end if;
  if p_cpf is null or trim(p_cpf) = '' then
    raise exception 'Informe o CPF.';
  end if;
  v_whatsapp_so_numeros := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  if length(v_whatsapp_so_numeros) < 10 then
    raise exception 'Informe um WhatsApp válido, com DDD.';
  end if;
  if p_cidade is null or trim(p_cidade) = '' then
    raise exception 'Informe a cidade.';
  end if;

  select count(*) into v_envios_recentes
  from public.hospedes
  where (cpf = p_cpf or whatsapp = p_whatsapp) and criado_em > now() - interval '1 hour';
  if v_envios_recentes >= 10 then
    raise exception 'Muitos envios em pouco tempo. Tente novamente mais tarde.';
  end if;

  select id into v_hospede_id from public.hospedes where cpf = p_cpf;
  if v_hospede_id is null then
    select id into v_hospede_id from public.hospedes where whatsapp = p_whatsapp;
  end if;

  if v_hospede_id is not null then
    update public.hospedes set
      nome = p_nome, cpf = coalesce(nullif(trim(p_cpf), ''), cpf), nascimento = coalesce(p_nascimento, nascimento),
      whatsapp = p_whatsapp, email = coalesce(nullif(trim(p_email), ''), email),
      nacionalidade = coalesce(nullif(trim(p_nacionalidade), ''), nacionalidade),
      profissao = coalesce(nullif(trim(p_profissao), ''), profissao),
      endereco = coalesce(nullif(trim(p_endereco), ''), endereco),
      cidade = p_cidade,
      data_prevista_chegada = coalesce(p_data_prevista_chegada, data_prevista_chegada),
      data_prevista_saida = coalesce(p_data_prevista_saida, data_prevista_saida),
      acompanhantes = coalesce(nullif(trim(p_acompanhantes), ''), acompanhantes),
      placa = coalesce(nullif(trim(p_placa), ''), placa),
      motivo_viagem = coalesce(nullif(trim(p_motivo_viagem), ''), motivo_viagem),
      como_conheceu = coalesce(nullif(trim(p_como_conheceu), ''), como_conheceu),
      obs = coalesce(nullif(trim(p_obs), ''), obs)
    where id = v_hospede_id;
  else
    insert into public.hospedes (
      nome, cpf, nascimento, whatsapp, email, nacionalidade, profissao, endereco, cidade,
      data_prevista_chegada, data_prevista_saida, acompanhantes, placa, motivo_viagem, como_conheceu, obs,
      origem, consentimento_lgpd_em
    ) values (
      p_nome, nullif(trim(p_cpf), ''), p_nascimento, p_whatsapp, nullif(trim(p_email), ''), p_nacionalidade,
      p_profissao, p_endereco, p_cidade, p_data_prevista_chegada, p_data_prevista_saida, p_acompanhantes,
      p_placa, p_motivo_viagem, p_como_conheceu, p_obs, 'formulario', now()
    ) returning id into v_hospede_id;
  end if;

  return v_hospede_id;
end;
$$;

grant execute on function public.criar_ficha_hospede_site(
  text, text, date, text, text, text, text, text, text, date, date, text, text, text, text, text, boolean
) to anon, authenticated;
