// Sincronização de calendário com o Airbnb (seção 8 do prompt, "Importar
// do Airbnb"). Busca o link .ics de cada quarto, cria ou atualiza as
// reservas (usando o UID do evento pra não duplicar) e cancela (sem
// apagar) as que sumiram do calendário do Airbnb, desde que não tenham
// pagamento lançado.
//
// Pode ser chamado de duas formas:
// 1) Pela Vercel Cron (uma vez por dia — ver nota no vercel.json sobre o
//    plano gratuito), que manda "Authorization: Bearer <CRON_SECRET>".
// 2) Pelo botão "Sincronizar agora" no painel, mandando o token de login
//    de quem está logado (conferido direto no Supabase).
import { criarClienteAdmin } from "../_lib/supabaseAdmin.js";
import { lerEventosICS } from "../_lib/ical.js";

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

  const resumo = {
    quartosVerificados: 0,
    novas: 0,
    atualizadas: 0,
    canceladas: 0,
    conflitos: 0,
    avisos: [] as string[],
    erros: [] as string[],
  };

  const { data: quartos, error: erroQuartos } = await supabase
    .from("quartos")
    .select("id, nome, ical_airbnb_url")
    .not("ical_airbnb_url", "is", null);

  if (erroQuartos) {
    res.status(500).json({ erro: "Não foi possível ler os quartos." });
    return;
  }

  for (const quarto of quartos || []) {
    const link = (quarto.ical_airbnb_url || "").trim();
    if (!link) continue;
    resumo.quartosVerificados++;

    let texto: string;
    try {
      const resposta = await fetch(link);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      texto = await resposta.text();
    } catch (erro: any) {
      resumo.erros.push(`${quarto.nome}: não consegui baixar o calendário do Airbnb (${erro.message || erro}).`);
      continue;
    }

    const eventos = lerEventosICS(texto);
    const uidsAtuais = new Set(eventos.map((e) => e.uid));

    const { data: existentes } = await supabase
      .from("reservas")
      .select("id, uid_externo, checkin, checkout, status, pagamento, valor_pago")
      .eq("quarto_id", quarto.id)
      .eq("origem", "airbnb_ical");

    const mapaExistentes = new Map((existentes || []).map((r: any) => [r.uid_externo, r]));

    for (const evento of eventos) {
      const existente = mapaExistentes.get(evento.uid);
      if (existente) {
        const precisaAtualizar =
          existente.status === "confirmada" &&
          (existente.checkin !== evento.inicio || existente.checkout !== evento.fim);
        if (precisaAtualizar) {
          const { error } = await supabase
            .from("reservas")
            .update({ checkin: evento.inicio, checkout: evento.fim })
            .eq("id", existente.id);
          if (error) {
            resumo.conflitos++;
            resumo.avisos.push(
              `${quarto.nome}: não consegui atualizar as datas de uma reserva do Airbnb (pode já existir outra reserva nessas datas).`
            );
          } else {
            resumo.atualizadas++;
          }
        }
      } else {
        const { error } = await supabase.from("reservas").insert({
          quarto_id: quarto.id,
          hospede_nome: "Reserva Airbnb",
          checkin: evento.inicio,
          checkout: evento.fim,
          num_hospedes: 1,
          canal: "Airbnb",
          valor: 0,
          valor_liquido: 0,
          pagamento: "pendente",
          status: "confirmada",
          origem: "airbnb_ical",
          uid_externo: evento.uid,
        });
        if (error) {
          resumo.conflitos++;
          resumo.avisos.push(
            `${quarto.nome}: uma reserva do Airbnb (${evento.inicio} a ${evento.fim}) não entrou porque já existe outra reserva nessas datas.`
          );
        } else {
          resumo.novas++;
        }
      }
    }

    for (const existente of existentes || []) {
      if (existente.status === "cancelada") continue;
      if (uidsAtuais.has(existente.uid_externo)) continue;

      const semPagamento = existente.pagamento === "pendente" && Number(existente.valor_pago || 0) === 0;
      if (semPagamento) {
        await supabase
          .from("reservas")
          .update({ status: "cancelada", motivo_cancelamento: "Reserva removida do calendário do Airbnb" })
          .eq("id", existente.id);
        resumo.canceladas++;
      } else {
        resumo.avisos.push(
          `${quarto.nome}: uma reserva do Airbnb (${existente.checkin} a ${existente.checkout}) sumiu do calendário, mas já tinha pagamento lançado — confira na mão.`
        );
      }
    }
  }

  res.status(200).json(resumo);
}
