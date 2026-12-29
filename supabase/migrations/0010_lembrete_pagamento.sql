-- Pedido da Brenda: mandar um lembrete pro hóspede na véspera do check-in
-- quando o pagamento ainda está "pendente" (nenhum valor registrado na
-- reserva), já com a chave Pix, pra não deixar passar batido. Some sozinho
-- assim que ela marca "pago" ou "sinal" na reserva, ou quando a reserva é
-- cancelada (a mesma lógica do cron só busca reservas confirmadas).
insert into public.config (chave, valor) values
  ('modelo_whatsapp_lembrete_pagamento', '"Oi, {nome}! 🌿 Passando pra lembrar que sua reserva na *Monte Verde Hospedagens* é amanhã, dia {checkin}.\nAinda não identificamos o seu pagamento — se puder, já faz o Pix pra deixar tudo certinho pra sua chegada:\n💳 Pix: {pix}\nQualquer dúvida, é só responder esta mensagem. Até amanhã!"')
on conflict (chave) do nothing;
