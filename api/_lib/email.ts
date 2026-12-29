// Envio de e-mail pela API da Resend (resend.com) — usado pros avisos que
// são só pra pousada (resumo do dia, pedido novo pelo site), já que a
// Brenda preferiu e-mail ao WhatsApp pago pra esses avisos (seção 9 do
// prompt trata isso como canal alternativo). Sem domínio próprio
// configurado, a Resend só entrega pro e-mail que criou a conta — por isso
// o "to" tem que ser sempre o e-mail da própria Brenda.
export interface ResultadoEmail {
  enviado: boolean;
  erro?: string;
}

export async function enviarEmail(dados: { to: string; subject: string; texto: string }): Promise<ResultadoEmail> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { enviado: false, erro: "RESEND_API_KEY não configurada." };
  if (!dados.to) return { enviado: false, erro: "E-mail de destino não configurado (pousada_email)." };

  try {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Monte Verde Hospedagens <onboarding@resend.dev>",
        to: [dados.to],
        subject: dados.subject,
        text: dados.texto,
      }),
    });
    if (!resposta.ok) {
      return { enviado: false, erro: (await resposta.text()).slice(0, 500) };
    }
    return { enviado: true };
  } catch (e) {
    return { enviado: false, erro: e instanceof Error ? e.message : String(e) };
  }
}
