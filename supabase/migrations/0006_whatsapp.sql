-- Etapa 8: WhatsApp automático — mensagens de confirmação, dia da chegada,
-- dia da saída e aviso de novo pedido pelo site. Seção 9 do prompt.
-- Idempotente — pode rodar mais de uma vez sem dar erro.

-- ============================================================
-- 1) Registro de cada mensagem (enviada de verdade, ou só preparada para
--    abrir no WhatsApp manualmente, enquanto não houver API configurada).
-- ============================================================
create table if not exists public.mensagens_whatsapp (
  id uuid primary key default gen_random_uuid(),
  reserva_id uuid references public.reservas (id) on delete cascade,
  modelo text not null,
  destinatario text,
  texto text not null,
  status text not null default 'pendente' check (status in ('pendente', 'enviado', 'erro', 'manual')),
  erro text,
  enviado_em timestamptz,
  criado_em timestamptz not null default now()
);

create index if not exists mensagens_whatsapp_reserva_modelo_idx
  on public.mensagens_whatsapp (reserva_id, modelo);

alter table public.mensagens_whatsapp enable row level security;

-- Só quem está logado no painel vê o histórico de mensagens. Quem grava é
-- sempre a função do servidor (com a chave de administrador, que não passa
-- pelo RLS), nunca o navegador do hóspede nem o painel diretamente.
drop policy if exists "mensagens_whatsapp_select_logado" on public.mensagens_whatsapp;
create policy "mensagens_whatsapp_select_logado" on public.mensagens_whatsapp
  for select to authenticated
  using (true);

-- Quem está logado pode marcar uma mensagem como "já enviei manualmente"
-- (botão "Marquei como enviada" no painel, pra sumir da lista de pendentes).
drop policy if exists "mensagens_whatsapp_update_logado" on public.mensagens_whatsapp;
create policy "mensagens_whatsapp_update_logado" on public.mensagens_whatsapp
  for update to authenticated
  using (true)
  with check (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mensagens_whatsapp'
  ) then
    alter publication supabase_realtime add table public.mensagens_whatsapp;
  end if;
end $$;

-- ============================================================
-- 2) Modelos de mensagem editáveis (seção 6.6/9 do prompt). Trocados na hora
--    de enviar: {nome}, {quarto}, {hospedes}, {checkin}, {checkout},
--    {hora_checkin}, {hora_checkout}, {valor}, {endereco}.
-- ============================================================
insert into public.config (chave, valor) values
  ('modelo_whatsapp_confirmacao',
   '"Olá, {nome}! 🌿 Sua reserva na *Monte Verde Hospedagens* está confirmada.\n🏡 {quarto} · 👥 {hospedes} hóspede(s)\n📅 Check-in: {checkin} a partir das {hora_checkin}\n📅 Check-out: {checkout} até as {hora_checkout}\n💰 Valor total: {valor}\n📍 {endereco}\nQualquer dúvida, é só responder esta mensagem. Será um prazer receber você!"'),
  ('modelo_whatsapp_chegada',
   '"Olá, {nome}! 🌿 Hoje é o dia da sua chegada na Monte Verde Hospedagens.\n🏡 {quarto} — check-in a partir das {hora_checkin}.\n📍 {endereco}\nQualquer dúvida sobre como chegar ou sobre a chave, é só chamar por aqui. Te esperamos!"'),
  ('modelo_whatsapp_despedida',
   '"Muito obrigada por ficar com a gente, {nome}! 🌿 Esperamos que tenha aproveitado bastante.\nSe puder, deixe a chave no local combinado no check-in.\nVolte sempre! 💚"'),
  ('modelo_whatsapp_aviso_novo_pedido',
   '"🔔 Novo pedido de reserva pelo site!\n{nome} pediu {quarto} de {checkin} a {checkout} ({hospedes} hóspede(s)).\nEntre no painel para confirmar."'),
  ('modelo_whatsapp_resumo_diario',
   '"🌞 Bom dia! Resumo de hoje na Monte Verde Hospedagens:\n\n🛬 Chegando hoje:\n{lista_chegadas}\n\n🛫 Saindo hoje:\n{lista_saidas}\n\n✅ {total_confirmadas} reserva(s) confirmada(s) no total (aguardando chegada)."')
on conflict (chave) do nothing;
