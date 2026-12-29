// Funções comuns para o envio de mensagens de WhatsApp (seção 9 do prompt).
//
// Enquanto a pousada não tiver uma conta configurada na WhatsApp Business
// Cloud API (Meta), as mensagens ficam só "preparadas": o sistema monta o
// texto e um link pronto pra abrir no WhatsApp manualmente. Assim que as
// variáveis de ambiente WHATSAPP_API_TOKEN e WHATSAPP_PHONE_NUMBER_ID forem
// configuradas na Vercel, o envio passa a ser automático, sem mudar mais
// nada no código.
import type { createClient } from "@supabase/supabase-js";

type ClienteAdmin = ReturnType<typeof createClient>;

export function somenteDigitos(valor: string | null | undefined): string {
  return (valor || "").replace(/\D/g, "");
}

// Mesma regra usada no painel (src/lib/reservas.ts): telefone com 10 ou 11
// dígitos recebe o 55 (Brasil) na frente.
export function linkWhatsApp(telefone: string | null | undefined, mensagem: string): string {
  const digitos = somenteDigitos(telefone);
  const comDDI = digitos.length > 0 && digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${comDDI}?text=${encodeURIComponent(mensagem)}`;
}

export function formatarMoedaBR(valor: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor || 0);
}

export function formatarDataBR(iso: string | null | undefined): string {
  if (!iso) return "";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

// Troca {chave} pelo valor correspondente. Chave que não existir vira texto
// vazio (melhor que quebrar a mensagem toda).
export function preencherModelo(modelo: string, campos: Record<string, string>): string {
  return modelo.replace(/\{(\w+)\}/g, (_match, chave) => campos[chave] ?? "");
}

export async function buscarConfigs(admin: ClienteAdmin, chaves: string[]): Promise<Map<string, string>> {
  const { data } = await admin.from("config").select("chave, valor").in("chave", chaves);
  return new Map((data || []).map((linha: any) => [linha.chave as string, linha.valor as string]));
}

export interface DadosEnvio {
  reservaId: string | null;
  modelo: string;
  telefone: string | null;
  texto: string;
}

export interface ResultadoEnvio {
  enviado: boolean;
  link: string;
  erro?: string;
}

// Registra a mensagem em "mensagens_whatsapp" e tenta enviar de verdade pela
// API do WhatsApp, se os segredos estiverem configurados. Sempre devolve o
// link "wa.me" também, pra servir de botão manual no painel.
export async function enviarOuRegistrar(admin: ClienteAdmin, dados: DadosEnvio): Promise<ResultadoEnvio> {
  const link = linkWhatsApp(dados.telefone, dados.texto);
  const token = process.env.WHATSAPP_API_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const digitos = somenteDigitos(dados.telefone);
  const numeroDestino = digitos.length > 0 && digitos.length <= 11 ? `55${digitos}` : digitos;

  let status: "enviado" | "erro" | "manual" = "manual";
  let erro: string | undefined;

  if (token && phoneId && numeroDestino) {
    try {
      const resposta = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: numeroDestino,
          type: "text",
          text: { body: dados.texto },
        }),
      });
      if (resposta.ok) {
        status = "enviado";
      } else {
        status = "erro";
        erro = (await resposta.text()).slice(0, 500);
      }
    } catch (e) {
      status = "erro";
      erro = e instanceof Error ? e.message : String(e);
    }
  }

  await admin.from("mensagens_whatsapp").insert({
    reserva_id: dados.reservaId,
    modelo: dados.modelo,
    destinatario: dados.telefone,
    texto: dados.texto,
    status,
    erro: erro || null,
    enviado_em: status === "enviado" ? new Date().toISOString() : null,
  });

  return { enviado: status === "enviado", link, erro };
}

// Evita mandar a mesma mensagem duas vezes pra mesma reserva.
export async function jaEnviada(admin: ClienteAdmin, reservaId: string, modelo: string): Promise<boolean> {
  const { data } = await admin
    .from("mensagens_whatsapp")
    .select("id")
    .eq("reserva_id", reservaId)
    .eq("modelo", modelo)
    .in("status", ["enviado", "manual"])
    .limit(1);
  return !!(data && data.length > 0);
}
