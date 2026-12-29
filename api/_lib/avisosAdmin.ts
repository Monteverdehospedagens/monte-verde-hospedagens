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
  opts: {
    reservaId?: string | null;
    modelo: string;
    assunto: string;
    texto: string;
    // Pedido da Brenda: o aviso de pedido novo é algo que ela precisa agir
    // (confirmar ou recusar), então além do e-mail ele também aparece
    // sempre na caixinha do painel — fica mais fácil de ver do que ir
    // procurar a reserva no meio da lista.
    tambemNaCaixinha?: boolean;
  }
): Promise<void> {
  const { data: configRows } = await admin
    .from("config")
    .select("chave, valor")
    .in("chave", ["pousada_email", "pousada_whatsapp"]);
  const mapa = new Map((configRows || []).map((l: any) => [l.chave as string, l.valor as string]));
  const email = (mapa.get("pousada_email") as string) || "";
  const whatsappPousada = (mapa.get("pousada_whatsapp") as string) || "";

  const emailConfigurado = !!(email && process.env.RESEND_API_KEY);

  if (emailConfigurado) {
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
  }

  // Sem e-mail configurado, cai sempre na caixinha (senão o aviso se
  // perderia). Com e-mail configurado, só duplica na caixinha quando foi
  // pedido explicitamente (aviso de pedido novo).
  if (!emailConfigurado || opts.tambemNaCaixinha) {
    await admin.from("mensagens_whatsapp").insert({
      reserva_id: opts.reservaId || null,
      modelo: opts.modelo,
      destinatario: whatsappPousada,
      texto: opts.texto,
      status: "manual",
    });
  }
}
