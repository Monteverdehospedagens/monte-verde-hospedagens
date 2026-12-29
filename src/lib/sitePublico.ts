// Acesso aos dados do site público — tudo aqui funciona sem login (o
// visitante do site é anônimo), usando as funções seguras e as políticas de
// leitura criadas na migração 0005_site_publico.sql — seção 7 do prompt.
import { supabase } from "./supabase";
import type { Quarto } from "./reservas";

export interface ConfigPousada {
  nome: string;
  endereco: string;
  whatsapp: string;
  linkMapa: string;
  horaCheckin: string;
  horaCheckout: string;
  prazoPreReservaHoras: number;
}

const CONFIG_PADRAO: ConfigPousada = {
  nome: "Monte Verde Hospedagens",
  endereco: "",
  whatsapp: "",
  linkMapa: "",
  horaCheckin: "14:00",
  horaCheckout: "12:00",
  prazoPreReservaHoras: 24,
};

export async function buscarConfigPousada(): Promise<ConfigPousada> {
  const { data, error } = await supabase.from("config").select("chave, valor");
  if (error) throw error;
  const mapa = new Map((data || []).map((linha) => [linha.chave as string, linha.valor]));
  return {
    nome: (mapa.get("pousada_nome") as string) || CONFIG_PADRAO.nome,
    endereco: (mapa.get("pousada_endereco") as string) || CONFIG_PADRAO.endereco,
    whatsapp: (mapa.get("pousada_whatsapp") as string) || CONFIG_PADRAO.whatsapp,
    linkMapa: (mapa.get("link_mapa") as string) || CONFIG_PADRAO.linkMapa,
    horaCheckin: (mapa.get("hora_checkin") as string) || CONFIG_PADRAO.horaCheckin,
    horaCheckout: (mapa.get("hora_checkout") as string) || CONFIG_PADRAO.horaCheckout,
    prazoPreReservaHoras: (mapa.get("prazo_pre_reserva_horas") as number) || CONFIG_PADRAO.prazoPreReservaHoras,
  };
}

// Catálogo de quartos para a página "Quartos" (vitrine, sem busca de datas).
export async function listarQuartosPublicados(): Promise<Quarto[]> {
  const { data, error } = await supabase
    .from("quartos")
    .select("*")
    .eq("publicado_no_site", true)
    .eq("status", "ativo")
    .order("ordem");
  if (error) throw error;
  return (data || []) as Quarto[];
}

// Busca de disponibilidade por datas e nº de hóspedes — função segura
// "quartos_disponiveis" (não expõe nomes nem valores de outras reservas).
export async function buscarQuartosDisponiveis(
  checkin: string,
  checkout: string,
  numHospedes: number
): Promise<Quarto[]> {
  const { data, error } = await supabase.rpc("quartos_disponiveis", {
    p_checkin: checkin,
    p_checkout: checkout,
    p_hospedes: numHospedes,
  });
  if (error) throw error;
  return (data || []) as Quarto[];
}

export interface PedidoPreReserva {
  quartoId: string;
  checkin: string;
  checkout: string;
  numHospedes: number;
  nome: string;
  whatsapp: string;
  cpf: string;
  email: string;
  cidade: string;
  valor: number;
  calculo: string;
  consentimento: boolean;
}

// Cria o pedido de reserva do hóspede — função segura "criar_pre_reserva",
// que valida tudo de novo no banco (nunca confia só na validação da tela).
export async function pedirPreReserva(pedido: PedidoPreReserva): Promise<string> {
  const { data, error } = await supabase.rpc("criar_pre_reserva", {
    p_quarto_id: pedido.quartoId,
    p_checkin: pedido.checkin,
    p_checkout: pedido.checkout,
    p_num_hospedes: pedido.numHospedes,
    p_nome: pedido.nome,
    p_whatsapp: pedido.whatsapp,
    p_cpf: pedido.cpf,
    p_email: pedido.email,
    p_cidade: pedido.cidade,
    p_valor: pedido.valor,
    p_calculo: pedido.calculo,
    p_consentimento: pedido.consentimento,
  });
  if (error) throw new Error(mensagemAmigavel(error.message));
  return data as string;
}

// Avisa a pousada por WhatsApp que chegou um pedido novo (seção 9 do
// prompt). Nunca deve travar o pedido do hóspede: se falhar (sem internet,
// API ainda não configurada etc.), o pedido de reserva já foi salvo mesmo
// assim — só não chega o aviso.
export async function notificarNovoPedido(reservaId: string): Promise<void> {
  try {
    await fetch("/api/whatsapp/notificar-pedido", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reservaId }),
    });
  } catch {
    // Silencioso de propósito — ver comentário acima.
  }
}

export interface FichaHospedeSite {
  nome: string;
  cpf: string;
  nascimento: string | null;
  whatsapp: string;
  email: string;
  nacionalidade: string;
  profissao: string;
  endereco: string;
  cidade: string;
  dataPrevistaChegada: string | null;
  dataPrevistaSaida: string | null;
  acompanhantes: string;
  placa: string;
  motivoViagem: string;
  comoConheceu: string;
  obs: string;
  consentimento: boolean;
}

// Ficha de cadastro online (sem reserva junto) — função segura
// "criar_ficha_hospede_site".
export async function enviarFichaCadastroSite(ficha: FichaHospedeSite): Promise<string> {
  const { data, error } = await supabase.rpc("criar_ficha_hospede_site", {
    p_nome: ficha.nome,
    p_cpf: ficha.cpf,
    p_nascimento: ficha.nascimento,
    p_whatsapp: ficha.whatsapp,
    p_email: ficha.email,
    p_nacionalidade: ficha.nacionalidade,
    p_profissao: ficha.profissao,
    p_endereco: ficha.endereco,
    p_cidade: ficha.cidade,
    p_data_prevista_chegada: ficha.dataPrevistaChegada,
    p_data_prevista_saida: ficha.dataPrevistaSaida,
    p_acompanhantes: ficha.acompanhantes,
    p_placa: ficha.placa,
    p_motivo_viagem: ficha.motivoViagem,
    p_como_conheceu: ficha.comoConheceu,
    p_obs: ficha.obs,
    p_consentimento: ficha.consentimento,
  });
  if (error) throw new Error(mensagemAmigavel(error.message));
  return data as string;
}

// As funções do banco (RPC) devolvem o erro já em português simples
// (ex.: "Informe seu CPF."), vindo direto da mensagem do "raise exception".
function mensagemAmigavel(mensagem: string): string {
  return mensagem.trim() || "Não foi possível completar o pedido. Tente novamente.";
}
