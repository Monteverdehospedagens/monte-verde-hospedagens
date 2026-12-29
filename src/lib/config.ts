// Leitura/escrita da tabela "config" pelo painel (admin): dados da pousada
// (WhatsApp, e-mail, Pix, endereço) e os textos das mensagens automáticas
// de WhatsApp. A tabela já tinha RLS liberando update/insert só pra quem é
// admin (migração 0001) — aqui é só o lado do front-end.
import { supabase } from "./supabase";

// Chaves que a tela de Mensagens mostra e deixa editar.
export const CHAVES_DADOS_POUSADA = [
  "pousada_whatsapp",
  "pousada_email",
  "pousada_pix",
  "pousada_endereco",
] as const;

export const CHAVES_MODELOS_WHATSAPP = [
  "modelo_whatsapp_confirmacao",
  "modelo_whatsapp_recusa",
  "modelo_whatsapp_chegada",
  "modelo_whatsapp_despedida",
  "modelo_whatsapp_aviso_novo_pedido",
  "modelo_whatsapp_resumo_diario",
  "modelo_whatsapp_lembrete_pagamento",
] as const;

export async function listarConfigs(chaves: readonly string[]): Promise<Record<string, string>> {
  const { data, error } = await supabase.from("config").select("chave, valor").in("chave", chaves as string[]);
  if (error) throw error;
  const mapa: Record<string, string> = {};
  for (const linha of data || []) {
    mapa[linha.chave as string] = (linha.valor as string) || "";
  }
  return mapa;
}

export async function salvarConfig(chave: string, valor: string): Promise<void> {
  const { error } = await supabase.from("config").upsert({ chave, valor }, { onConflict: "chave" });
  if (error) throw error;
}
