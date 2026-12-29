// Endpoint público (sem login) — seção 8 do prompt: "cada quarto tem um
// link público https://<domínio>/api/ical/<quarto>.ics com as reservas
// do painel e do site (sem dados pessoais, só 'Reservado')". Esse link é
// colado no Airbnb em "Importar calendário".
import { criarClienteAdmin } from "../_lib/supabaseAdmin.js";
import { gerarICS, type EventoICS } from "../_lib/ical.js";

export default async function handler(req: any, res: any) {
  try {
    const bruto = String(req.query.quarto || "");
    const quartoId = bruto.replace(/\.ics$/i, "");

    const supabase = criarClienteAdmin();
    const { data: quarto } = await supabase
      .from("quartos")
      .select("nome")
      .eq("id", quartoId)
      .maybeSingle();

    const { data: reservas, error } = await supabase
      .from("reservas")
      .select("id, checkin, checkout")
      .eq("quarto_id", quartoId)
      .neq("status", "cancelada");

    if (error) {
      res.status(200).setHeader("Content-Type", "text/calendar; charset=utf-8");
      res.send(gerarICS([], "Monte Verde Hospedagens"));
      return;
    }

    const eventos: EventoICS[] = (reservas || []).map((r: any) => ({
      uid: `mv-${r.id}@monteverdehospedagens`,
      inicio: r.checkin,
      fim: r.checkout,
    }));

    const nomeCalendario = quarto?.nome
      ? `Monte Verde — ${quarto.nome}`
      : "Monte Verde Hospedagens";

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=300");
    res.status(200).send(gerarICS(eventos, nomeCalendario));
  } catch (erro: any) {
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.status(200).send(gerarICS([], "Monte Verde Hospedagens"));
  }
}
