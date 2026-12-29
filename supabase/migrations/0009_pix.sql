-- Chave Pix da pousada (pedido da Brenda): aparece na mensagem de
-- confirmação pro hóspede saber pra onde mandar o pagamento. O sistema
-- continua sem cobrar pagamento online — a Brenda confirma ou recusa o
-- pedido na mão, e marca "Marcar como pago" na reserva quando o Pix cair.
-- Idempotente — pode rodar mais de uma vez sem dar erro.

insert into public.config (chave, valor) values
  ('pousada_pix', '"52214677000126"')
on conflict (chave) do nothing;

-- Acrescenta a linha do Pix na mensagem de confirmação, só se ela ainda
-- não tiver o {pix} (evita duplicar se a migração rodar de novo, ou se a
-- Brenda já tiver editado esse texto na mão).
update public.config
set valor = '"Olá, {nome}! 🌿 Sua reserva na *Monte Verde Hospedagens* está confirmada.\n🏡 {quarto} · 👥 {hospedes} hóspede(s)\n📅 Check-in: {checkin} a partir das {hora_checkin}\n📅 Check-out: {checkout} até as {hora_checkout}\n💰 Valor total: {valor}\n💳 Pix: {pix}\n📍 {endereco}\nQualquer dúvida, é só responder esta mensagem. Será um prazer receber você!"'
where chave = 'modelo_whatsapp_confirmacao'
  and (valor #>> '{}') not like '%{pix}%';
