// Avisa a pousada por WhatsApp assim que um hóspede pede uma reserva pelo
// site (seção 9 do prompt — pedido explícito da Brenda). É chamado direto
// pelo site público, logo depois que o pedido de pré-reserva é criado com
// sucesso (sem exigir login, por isso confere tudo de novo aqui dentro).
import { criarClienteAdmin } from "../_lib/supabaseAdmin.js";
import { buscarConfigs, enviarOuRegistrar, formatarDataBR, preencherModelo } from "../_lib/whatsapp.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ erro: "Método não permitido." });
    return;
  }

  const reservaId = req.body?.reservaId;
  if (!reservaId || typeof reservaId !== "string") {
    res.status(400).json({ erro: "reservaId é obrigatório." });
    return;
  }

  let admin;
  try {
    admin = criarClienteAdmin();
  } catch (erro: any) {
    res.status(500).json({ erro: erro.message || "Erro de configuração no servidor." });
    return;
  }

  // Só manda aviso se for mesmo um pedido novo e recente vindo do site —
  // evita que alguém chame este link direto pra gastar a cota de WhatsApp.
  const { data: reserva } = await admin
    .from("reservas")
    .select("id, hospede_nome, checkin, checkout, num_hospedes, status, origem, criado_em, quarto_id, quartos(nome)")
    .eq("id", reservaId)
    .maybeSingle();

  const criadoHaPouco =
    !!reserva?.criado_em && Date.now() - new Date(reserva.criado_em as string).getTime() < 10 * 60 * 1000;

  if (!reserva || reserva.origem !== "site" || reserva.status !== "pre_reserva" || !criadoHaPouco) {
    res.status(200).json({ ok: true, ignorado: true });
    return;
  }

  const configs = await buscarConfigs(admin, ["pousada_whatsapp", "modelo_whatsapp_aviso_novo_pedido"]);
  const whatsappPousada = configs.get("pousada_whatsapp") || "";
  const modelo =
    configs.get("modelo_whatsapp_aviso_novo_pedido") ||
    "🔔 Novo pedido de reserva pelo site!\n{nome} pediu {quarto} de {checkin} a {checkout} ({hospedes} hóspede(s)).\nEntre no painel para confirmar.";

  const quartoNome = ((reserva as any).quartos?.nome as string) || "um quarto";
  const texto = preencherModelo(modelo, {
    nome: (reserva.hospede_nome as string) || "",
    quarto: quartoNome,
    checkin: formatarDataBR(reserva.checkin as string),
    checkout: formatarDataBR(reserva.checkout as string),
    hospedes: String(reserva.num_hospedes ?? 1),
  });

  const resultado = await enviarOuRegistrar(admin, {
    reservaId: reserva.id as string,
    modelo: "aviso_novo_pedido",
    telefone: whatsappPousada,
    texto,
  });

  res.status(200).json({ ok: true, enviado: resultado.enviado });
}
