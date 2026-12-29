-- Instruções de check-in por quarto (senha do cofre de chaves, Wi-Fi, como
-- chegar etc.) — pedido da Brenda: hoje ela manda isso na mão pelo
-- WhatsApp; a partir de agora entra sozinho na mensagem automática do dia
-- da chegada (seção 9 do prompt, "instruções de chegada").
-- Idempotente — pode rodar mais de uma vez sem dar erro.

alter table public.quartos add column if not exists instrucoes_checkin text;

-- E-mail da pousada (pra onde vão os avisos de pedido novo e o resumo
-- diário, agora que a Brenda escolheu e-mail em vez de WhatsApp pago pra
-- esses avisos).
insert into public.config (chave, valor) values
  ('pousada_email', '"monteverde487@gmail.com"')
on conflict (chave) do nothing;
