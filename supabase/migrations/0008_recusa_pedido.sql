-- Mensagem de recusa (seção 9 do prompt, pedido da Brenda): quando ela
-- recusa/cancela um pedido de pré-reserva vindo do site, o hóspede recebe
-- um aviso explicando que a reserva não foi aceita, em vez de ficar sem
-- resposta nenhuma.
-- Idempotente — pode rodar mais de uma vez sem dar erro.

insert into public.config (chave, valor) values
  ('modelo_whatsapp_recusa', '"Oi, {nome}! Infelizmente não conseguimos confirmar o seu pedido de reserva na Monte Verde Hospedagens para {checkin} a {checkout}. Qualquer dúvida ou se quiser tentar outras datas, é só chamar por aqui 🙏"')
on conflict (chave) do nothing;
