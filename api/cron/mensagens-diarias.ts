// Mensagens automáticas do dia (seção 9 do prompt, pedido da Brenda): no
// dia da chegada, boas-vindas com instruções de check-in; no dia da saída,
// agradecimento com instruções da chave. Roda uma vez por dia (de
// madrugada) pela Vercel Cron — ver nota no vercel.json sobre o plano
// gratuito — ou pelo botão "Sincronizar Airbnb"... não, este daqui não tem
// botão manual ainda: roda sozinho todo dia.
import { criarClienteAdmin } from "../_lib/supabaseAdmin.js";
import { buscarConfigs, enviarOuRegistrar, jaEnviada, preencherModelo } from "../_lib/whatsapp.js";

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
  const resumo = { chegadas: 0, despedidas: 0, erros: [] as string[] };

  const configs = await buscarConfigs(supabase, [
    "modelo_whatsapp_chegada",
    "modelo_whatsapp_despedida",
    "pousada_endereco",
    "hora_checkin",
  ]);

  const { data: chegadasHoje, error: erroChegadas } = await supabase
    .from("reservas")
    .select("id, hospede_nome, whatsapp, quarto_id, quartos(nome)")
    .eq("checkin", hoje)
    .in("status", ["confirmada", "hospedado"]);

  if (erroChegadas) {
    resumo.erros.push(`Não consegui buscar as chegadas de hoje: ${erroChegadas.message}`);
  }

  for (const reserva of chegadasHoje || []) {
    if (!reserva.whatsapp) continue;
    if (await jaEnviada(supabase, reserva.id as string, "chegada")) continue;

    const texto = preencherModelo(configs.get("modelo_whatsapp_chegada") || "", {
      nome: ((reserva.hospede_nome as string) || "").split(" ")[0] || "",
      quarto: ((reserva as any).quartos?.nome as string) || "quarto",
      hora_checkin: configs.get("hora_checkin") || "14:00",
      endereco: configs.get("pousada_endereco") || "",
    });

    const resultado = await enviarOuRegistrar(supabase, {
      reservaId: reserva.id as string,
      modelo: "chegada",
      telefone: reserva.whatsapp as string,
      texto,
    });
    if (resultado.erro) resumo.erros.push(`Chegada de ${reserva.hospede_nome}: ${resultado.erro}`);
    resumo.chegadas++;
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

  res.status(200).json(resumo);
}
