// Mensagens automáticas do dia (seção 9 do prompt, pedido da Brenda): no
// dia da chegada, boas-vindas com instruções de check-in; na véspera da
// chegada, lembrete de pagamento pendente com a chave Pix; no dia da
// saída, agradecimento com instruções da chave. Roda uma vez por dia (de
// madrugada) pela Vercel Cron — ver nota no vercel.json sobre o plano
// gratuito. Roda sozinho todo dia, sem botão manual.
import { avisarPousada } from "../_lib/avisosAdmin.js";
import { criarClienteAdmin } from "../_lib/supabaseAdmin.js";
import { buscarConfigs, enviarOuRegistrar, formatarDataBR, jaEnviada, preencherModelo } from "../_lib/whatsapp.js";

async function autorizado(req: any, supabase: ReturnType<typeof criarClienteAdmin>): Promise<boolean> {
  const cabecalho = req.headers.authorization || req.headers.Authorization || "";
  const token = String(cabecalho).replace(/^Bearer\s+/i, "").trim();
  if (!token) return false;

  if (process.env.CRON_SECRET && token === process.env.CRON_SECRET) return true;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    return !error && !!data.user;
  } catch {
    return false;
  }
}

export default async function handler(req: any, res: any) {
  let supabase;
  try {
    supabase = criarClienteAdmin();
  } catch (erro: any) {
    res.status(500).json({ erro: erro.message || "Erro de configuração no servidor." });
    return;
  }

  if (!(await autorizado(req, supabase))) {
    res.status(401).json({ erro: "Não autorizado." });
    return;
  }

  const hoje = new Date().toISOString().slice(0, 10);
  const amanha = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const resumo = { chegadas: 0, despedidas: 0, lembretes: 0, erros: [] as string[] };

  const configs = await buscarConfigs(supabase, [
    "modelo_whatsapp_chegada",
    "modelo_whatsapp_despedida",
    "modelo_whatsapp_resumo_diario",
    "modelo_whatsapp_lembrete_pagamento",
    "pousada_endereco",
    "pousada_whatsapp",
    "pousada_pix",
    "hora_checkin",
  ]);

  const { data: chegadasHoje, error: erroChegadas } = await supabase
    .from("reservas")
    .select("id, hospede_nome, whatsapp, quarto_id, quartos(nome, instrucoes_checkin)")
    .eq("checkin", hoje)
    .in("status", ["confirmada", "hospedado"]);

  if (erroChegadas) {
    resumo.erros.push(`Não consegui buscar as chegadas de hoje: ${erroChegadas.message}`);
  }

  for (const reserva of chegadasHoje || []) {
    if (!reserva.whatsapp) continue;
    if (await jaEnviada(supabase, reserva.id as string, "chegada")) continue;

    let texto = preencherModelo(configs.get("modelo_whatsapp_chegada") || "", {
      nome: ((reserva.hospede_nome as string) || "").split(" ")[0] || "",
      quarto: ((reserva as any).quartos?.nome as string) || "quarto",
      hora_checkin: configs.get("hora_checkin") || "14:00",
      endereco: configs.get("pousada_endereco") || "",
    });

    // Instruções de check-in cadastradas no quarto (senha do cofre, Wi-Fi
    // etc.) — pedido da Brenda, pra não precisar mais mandar isso na mão.
    const instrucoes = (((reserva as any).quartos?.instrucoes_checkin as string) || "").trim();
    if (instrucoes) {
      texto += `\n\n🔑 ${instrucoes}`;
    }

    const resultado = await enviarOuRegistrar(supabase, {
      reservaId: reserva.id as string,
      modelo: "chegada",
      telefone: reserva.whatsapp as string,
      texto,
    });
    if (resultado.erro) resumo.erros.push(`Chegada de ${reserva.hospede_nome}: ${resultado.erro}`);
    resumo.chegadas++;
  }

  // Lembrete de pagamento pendente na véspera do check-in (pedido da
  // Brenda): só pra reservas confirmadas, com check-in amanhã, cujo
  // pagamento ainda está "pendente" (nenhum valor registrado). Some
  // sozinho assim que ela marcar "sinal" ou "pago" na reserva.
  const { data: chegadasAmanha, error: erroLembrete } = await supabase
    .from("reservas")
    .select("id, hospede_nome, whatsapp, checkin, pagamento")
    .eq("checkin", amanha)
    .eq("status", "confirmada")
    .eq("pagamento", "pendente");

  if (erroLembrete) {
    resumo.erros.push(`Não consegui buscar as chegadas de amanhã: ${erroLembrete.message}`);
  }

  for (const reserva of chegadasAmanha || []) {
    if (!reserva.whatsapp) continue;
    if (await jaEnviada(supabase, reserva.id as string, "lembrete_pagamento")) continue;

    const texto = preencherModelo(configs.get("modelo_whatsapp_lembrete_pagamento") || "", {
      nome: ((reserva.hospede_nome as string) || "").split(" ")[0] || "",
      checkin: formatarDataBR(reserva.checkin as string),
      pix: configs.get("pousada_pix") || "",
    });

    const resultado = await enviarOuRegistrar(supabase, {
      reservaId: reserva.id as string,
      modelo: "lembrete_pagamento",
      telefone: reserva.whatsapp as string,
      texto,
    });
    if (resultado.erro) resumo.erros.push(`Lembrete de ${reserva.hospede_nome}: ${resultado.erro}`);
    resumo.lembretes++;
  }

  const { data: despedidasHoje, error: erroDespedidas } = await supabase
    .from("reservas")
    .select("id, hospede_nome, whatsapp, quarto_id, quartos(nome)")
    .eq("checkout", hoje)
    .in("status", ["confirmada", "hospedado"]);

  if (erroDespedidas) {
    resumo.erros.push(`Não consegui buscar as saídas de hoje: ${erroDespedidas.message}`);
  }

  for (const reserva of despedidasHoje || []) {
    if (!reserva.whatsapp) continue;
    if (await jaEnviada(supabase, reserva.id as string, "despedida")) continue;

    const texto = preencherModelo(configs.get("modelo_whatsapp_despedida") || "", {
      nome: ((reserva.hospede_nome as string) || "").split(" ")[0] || "",
    });

    const resultado = await enviarOuRegistrar(supabase, {
      reservaId: reserva.id as string,
      modelo: "despedida",
      telefone: reserva.whatsapp as string,
      texto,
    });
    if (resultado.erro) resumo.erros.push(`Despedida de ${reserva.hospede_nome}: ${resultado.erro}`);
    resumo.despedidas++;
  }

  // Resumo do dia pra pousada (pedido da Brenda): quem chega hoje, quem
  // sai hoje e quantas reservas confirmadas tem no total aguardando
  // chegada. Vira uma mensagem única, mandada (ou deixada pendente) pro
  // WhatsApp da própria pousada — nunca pro hóspede.
  const { data: jaMandouHoje } = await supabase
    .from("mensagens_whatsapp")
    .select("id")
    .eq("modelo", "resumo_diario")
    .gte("criado_em", `${hoje}T00:00:00Z`)
    .limit(1);

  if (!jaMandouHoje || jaMandouHoje.length === 0) {
    const nomeComQuarto = (lista: typeof chegadasHoje) =>
      (lista || []).length
        ? (lista || [])
            .map((r: any) => `• ${r.hospede_nome} — ${r.quartos?.nome || "quarto"}`)
            .join("\n")
        : "Ninguém.";

    const { count: totalConfirmadas } = await supabase
      .from("reservas")
      .select("id", { count: "exact", head: true })
      .eq("status", "confirmada");

    const textoResumo = preencherModelo(configs.get("modelo_whatsapp_resumo_diario") || "", {
      lista_chegadas: nomeComQuarto(chegadasHoje),
      lista_saidas: nomeComQuarto(despedidasHoje),
      total_confirmadas: String(totalConfirmadas ?? 0),
    });

    await avisarPousada(supabase, {
      modelo: "resumo_diario",
      assunto: "🌞 Resumo do dia — Monte Verde Hospedagens",
      texto: textoResumo,
    });
  }

  res.status(200).json(resumo);
}
