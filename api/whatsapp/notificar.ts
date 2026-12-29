// Mensagens de WhatsApp disparadas pelo painel (admin logado): confirmação
// da reserva, principalmente. Seção 9 do prompt. O botão "Abrir no
// WhatsApp" continua funcionando mesmo sem a API configurada — este
// endpoint só tenta o envio automático e sempre devolve o link manual.
import { criarClienteAdmin } from "../_lib/supabaseAdmin.js";
import { buscarConfigs, enviarOuRegistrar, formatarDataBR, formatarMoedaBR, preencherModelo } from "../_lib/whatsapp.js";

const MODELOS_PERMITIDOS = new Set(["confirmacao", "chegada", "despedida", "recusa"]);

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ erro: "Método não permitido." });
    return;
  }

  const { reservaId, modelo } = req.body || {};
  if (!reservaId || !modelo || !MODELOS_PERMITIDOS.has(modelo)) {
    res.status(400).json({ erro: "Dados inválidos." });
    return;
  }

  let admin;
  try {
    admin = criarClienteAdmin();
  } catch (erro: any) {
    res.status(500).json({ erro: erro.message || "Erro de configuração no servidor." });
    return;
  }

  const cabecalho = req.headers.authorization || req.headers.Authorization || "";
  const token = String(cabecalho).replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    res.status(401).json({ erro: "Não autorizado." });
    return;
  }
  const { data: sessao, error: erroAuth } = await admin.auth.getUser(token);
  if (erroAuth || !sessao.user) {
    res.status(401).json({ erro: "Não autorizado." });
    return;
  }

  const { data: reserva } = await admin
    .from("reservas")
    .select(
      "id, hospede_nome, whatsapp, checkin, checkout, num_hospedes, valor, status, quarto_id, quartos(nome, instrucoes_checkin)"
    )
    .eq("id", reservaId)
    .maybeSingle();

  if (!reserva) {
    res.status(404).json({ erro: "Reserva não encontrada." });
    return;
  }
  if (modelo === "confirmacao" && reserva.status !== "confirmada") {
    res.status(400).json({ erro: "Essa reserva ainda não está confirmada." });
    return;
  }
  if (modelo === "recusa" && reserva.status !== "cancelada") {
    res.status(400).json({ erro: "Essa reserva não está cancelada." });
    return;
  }

  const configs = await buscarConfigs(admin, [
    "modelo_whatsapp_confirmacao",
    "modelo_whatsapp_chegada",
    "modelo_whatsapp_despedida",
    "modelo_whatsapp_recusa",
    "pousada_endereco",
    "pousada_pix",
    "hora_checkin",
    "hora_checkout",
  ]);

  const quartoNome = ((reserva as any).quartos?.nome as string) || "quarto";
  const nomeCompleto = (reserva.hospede_nome as string) || "";

  let texto = preencherModelo(configs.get(`modelo_whatsapp_${modelo}`) || "", {
    nome: nomeCompleto.split(" ")[0] || "",
    nome_completo: nomeCompleto,
    quarto: quartoNome,
    hospedes: String(reserva.num_hospedes ?? 1),
    checkin: formatarDataBR(reserva.checkin as string),
    checkout: formatarDataBR(reserva.checkout as string),
    hora_checkin: configs.get("hora_checkin") || "14:00",
    hora_checkout: configs.get("hora_checkout") || "12:00",
    valor: formatarMoedaBR(Number(reserva.valor || 0)),
    endereco: configs.get("pousada_endereco") || "",
    pix: configs.get("pousada_pix") || "",
  });

  // Instruções de check-in cadastradas no quarto (senha do cofre, Wi-Fi
  // etc.) — só entram na mensagem do dia da chegada.
  if (modelo === "chegada") {
    const instrucoes = (((reserva as any).quartos?.instrucoes_checkin as string) || "").trim();
    if (instrucoes) {
      texto += `\n\n🔑 ${instrucoes}`;
    }
  }

  const resultado = await enviarOuRegistrar(admin, {
    reservaId: reserva.id as string,
    modelo,
    telefone: reserva.whatsapp as string,
    texto,
  });

  res.status(200).json({ ok: true, enviado: resultado.enviado, link: resultado.link, texto });
}
