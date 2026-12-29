// Avisos que são só pra pousada (não pro hóspede): pedido novo pelo site e
// resumo diário de chegadas/saídas. A Brenda escolheu e-mail como canal
// (mais simples que WhatsApp pago e não mexe no WhatsApp Business dela).
// Enquanto o e-mail não estiver configurado (RESEND_API_KEY + pousada_email
// na tabela config), cai no jeito antigo: fica na caixinha "Mensagens de
// WhatsApp pra enviar" do painel, pra nunca perder o aviso.
import type { createClient } from "@supabase/supabase-js";
import { enviarEmail } from "./email.js";

type ClienteAdmin = ReturnType<typeof createClient>;

export async function avisarPousada(
  admin: ClienteAdmin,
  opts: { reservaId?: string | null; modelo: string; assunto: string; texto: string }
): Promise<void> {
  const { data: configRows } = await admin
    .from("config")
    .select("chave, valor")
    .in("chave", ["pousada_email", "pousada_whatsapp"]);
  const mapa = new Map((configRows || []).map((l: any) => [l.chave as string, l.valor as string]));
  const email = (mapa.get("pousada_email") as string) || "";

  if (email && process.env.RESEND_API_KEY) {
    const resultado = await enviarEmail({ to: email, subject: opts.assunto, texto: opts.texto });
    await admin.from("mensagens_whatsapp").insert({
      reserva_id: opts.reservaId || null,
      modelo: opts.modelo,
      destinatario: email,
      texto: opts.texto,
      status: resultado.enviado ? "enviado" : "erro",
      erro: resultado.erro || null,
      enviado_em: resultado.enviado ? new Date().toISOString() : null,
    });
    return;
  }

  const whatsappPousada = (mapa.get("pousada_whatsapp") as string) || "";
  await admin.from("mensagens_whatsapp").insert({
    reserva_id: opts.reservaId || null,
    modelo: opts.modelo,
    destinatario: whatsappPousada,
    texto: opts.texto,
    status: "manual",
  });
}
