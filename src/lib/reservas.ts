// Acesso aos dados de quartos, hóspedes e reservas (Supabase).
import { supabase } from "./supabase";

export type TipoQuarto = "diaria" | "mensal" | "kitnete";
export type StatusQuarto = "ativo" | "manutencao" | "inativo";

export interface Quarto {
  id: string;
  nome: string;
  tipo: TipoQuarto;
  capacidade: number;
  precos: Record<string, number>;
  semanal: number;
  mensal: number;
  limpeza: number;
  status: StatusQuarto;
  ordem: number;
  fotos: string[];
  comodidades: string[];
  obs: string | null;
  ical_airbnb_url: string | null;
  publicado_no_site: boolean;
  instrucoes_checkin: string | null;
}

export type CanalReserva =
  | "Direto"
  | "Airbnb"
  | "Booking"
  | "Indicação"
  | "Empresa/convênio"
  | "Site";

export type StatusReserva =
  | "pre_reserva"
  | "confirmada"
  | "hospedado"
  | "finalizada"
  | "cancelada";

export type FormaPagamento = "Pix" | "Dinheiro" | "Cartão" | "Transferência" | "Repasse plataforma";

export interface Reserva {
  id: string;
  quarto_id: string;
  hospede_id: string | null;
  hospede_nome: string;
  whatsapp: string | null;
  documento: string | null;
  checkin: string;
  checkout: string;
  num_hospedes: number;
  canal: CanalReserva;
  valor: number;
  valor_liquido: number;
  comissao_pct: number;
  desconto: number;
  cobra_limpeza: boolean;
  ajuste_manual: boolean;
  calculo: string | null;
  pagamento: "pendente" | "sinal" | "pago";
  valor_pago: number;
  data_pagamento: string | null;
  forma: FormaPagamento | null;
  status: StatusReserva;
  motivo_cancelamento: string | null;
  origem: string;
  expira_em: string | null;
  obs: string | null;
  criado_em: string;
}

export async function listarQuartos(): Promise<Quarto[]> {
  const { data, error } = await supabase.from("quartos").select("*").order("ordem");
  if (error) throw error;
  return (data || []) as Quarto[];
}

export async function salvarQuarto(quarto: Partial<Quarto> & { id?: string }): Promise<void> {
  if (quarto.id) {
    const { id, ...resto } = quarto;
    const { error } = await supabase.from("quartos").update(resto).eq("id", id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("quartos").insert(quarto);
    if (error) throw error;
  }
}

export async function listarReservas(): Promise<Reserva[]> {
  const { data, error } = await supabase
    .from("reservas")
    .select("*")
    .order("checkin", { ascending: false });
  if (error) throw error;
  return (data || []) as Reserva[];
}

export async function buscarReserva(id: string): Promise<Reserva | null> {
  const { data, error } = await supabase.from("reservas").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Reserva | null;
}

// Reservas (não canceladas) que se cruzam com um período — usado para saber
// quais quartos estão livres e para pintar o calendário.
export async function reservasNoPeriodo(
  inicioISO: string,
  fimISO: string
): Promise<Pick<Reserva, "id" | "quarto_id" | "checkin" | "checkout" | "status" | "hospede_nome" | "canal" | "origem">[]> {
  const { data, error } = await supabase
    .from("reservas")
    .select("id, quarto_id, checkin, checkout, status, hospede_nome, canal, origem")
    .neq("status", "cancelada")
    .lt("checkin", fimISO)
    .gt("checkout", inicioISO);
  if (error) throw error;
  return data || [];
}

export function quartoDisponivel(
  quartoId: string,
  checkin: string,
  checkout: string,
  reservasExistentes: { quarto_id: string; checkin: string; checkout: string }[],
  ignorarReservaId?: string,
  idsParaIgnorar?: string[]
): boolean {
  return !reservasExistentes.some((r: any) => {
    if (r.quarto_id !== quartoId) return false;
    if (ignorarReservaId && r.id === ignorarReservaId) return false;
    if (idsParaIgnorar && idsParaIgnorar.includes(r.id)) return false;
    return r.checkin < checkout && r.checkout > checkin;
  });
}

function somenteDigitos(txt: string | null | undefined): string {
  return (txt || "").replace(/\D/g, "");
}

// Procura o hóspede por CPF, depois pelos últimos 9 dígitos do telefone,
// depois pelo nome; se não achar, cria um cadastro novo e simples.
export async function buscarOuCriarHospede(info: {
  nome: string;
  whatsapp?: string | null;
  documento?: string | null;
}): Promise<string> {
  const documento = (info.documento || "").trim();
  const ultimos9 = somenteDigitos(info.whatsapp).slice(-9);

  if (documento) {
    const { data } = await supabase.from("hospedes").select("id").eq("cpf", documento).maybeSingle();
    if (data) return data.id as string;
  }

  if (ultimos9.length === 9) {
    const { data } = await supabase.from("hospedes").select("id, whatsapp");
    const encontrado = (data || []).find(
      (h: any) => somenteDigitos(h.whatsapp).slice(-9) === ultimos9
    );
    if (encontrado) return encontrado.id as string;
  }

  if (info.nome && info.nome.trim()) {
    const { data } = await supabase
      .from("hospedes")
      .select("id")
      .ilike("nome", info.nome.trim())
      .maybeSingle();
    if (data) return data.id as string;
  }

  const { data: novo, error } = await supabase
    .from("hospedes")
    .insert({
      nome: info.nome,
      whatsapp: info.whatsapp || null,
      cpf: documento || null,
      origem: "reserva",
    })
    .select("id")
    .single();
  if (error) throw error;
  return novo.id as string;
}

export interface DadosReserva {
  quarto_id: string;
  hospede_nome: string;
  whatsapp: string | null;
  documento: string | null;
  checkin: string;
  checkout: string;
  num_hospedes: number;
  canal: CanalReserva;
  valor: number;
  valor_liquido: number;
  comissao_pct: number;
  desconto: number;
  cobra_limpeza: boolean;
  ajuste_manual: boolean;
  calculo: string | null;
  pagamento: "pendente" | "sinal" | "pago";
  valor_pago: number;
  forma: FormaPagamento | null;
  status: StatusReserva;
  obs: string | null;
}

export async function criarReserva(dados: DadosReserva): Promise<string> {
  const hospedeId = await buscarOuCriarHospede({
    nome: dados.hospede_nome,
    whatsapp: dados.whatsapp,
    documento: dados.documento,
  });
  const { data: sessao } = await supabase.auth.getUser();
  const { data: nova, error } = await supabase
    .from("reservas")
    .insert({
      ...dados,
      hospede_id: hospedeId,
      criado_por: sessao.user?.id ?? null,
      origem: "painel",
    })
    .select("id")
    .single();
  if (error) throw error;
  return nova.id as string;
}

// Mantém o lançamento do financeiro em dia com o pagamento da reserva
// (seção 5.3 do prompt): cria, atualiza ou remove conforme o caso.
export async function sincronizarLancamentoReserva(params: {
  reservaId: string;
  descricao: string;
  valorRecebido: number;
  canal: CanalReserva;
  data: string;
  temPagamento: boolean;
}): Promise<void> {
  const { reservaId, descricao, valorRecebido, canal, data, temPagamento } = params;
  const { data: existente } = await supabase
    .from("lancamentos")
    .select("id")
    .eq("reserva_id", reservaId)
    .maybeSingle();

  if (!temPagamento || valorRecebido <= 0) {
    if (existente) {
      await supabase.from("lancamentos").delete().eq("id", existente.id);
    }
    return;
  }

  const campos = {
    data,
    descricao,
    valor: valorRecebido,
    tipo: "entrada" as const,
    categoria: null,
    canal,
    reserva_id: reservaId,
    origem: "app" as const,
  };

  if (existente) {
    const { error } = await supabase.from("lancamentos").update(campos).eq("id", existente.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("lancamentos").insert(campos);
    if (error) throw error;
  }
}

export async function atualizarReserva(id: string, dados: Partial<DadosReserva>): Promise<void> {
  const { error } = await supabase.from("reservas").update(dados).eq("id", id);
  if (error) throw error;
}

export async function fazerCheckin(id: string): Promise<void> {
  await atualizarReserva(id, { status: "hospedado" });
}

export async function fazerCheckout(id: string): Promise<void> {
  await atualizarReserva(id, { status: "finalizada" });
}

export async function marcarComoPago(
  id: string,
  valorPago: number,
  forma: FormaPagamento
): Promise<void> {
  const { error } = await supabase
    .from("reservas")
    .update({
      pagamento: "pago",
      valor_pago: valorPago,
      data_pagamento: new Date().toISOString().slice(0, 10),
      forma,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function cancelarReserva(id: string, motivo: string): Promise<void> {
  const { error } = await supabase
    .from("reservas")
    .update({ status: "cancelada", motivo_cancelamento: motivo })
    .eq("id", id);
  if (error) throw error;
}

// Confirma uma pré-reserva vinda do site (pedida pelo hóspede) — some o
// prazo de validade, já que ela não corre mais risco de expirar sozinha.
export async function confirmarPreReserva(id: string): Promise<void> {
  const { error } = await supabase
    .from("reservas")
    .update({ status: "confirmada", expira_em: null })
    .eq("id", id);
  if (error) throw error;
}

// Cancela sozinho qualquer pré-reserva do site cujo prazo (seção 7 do
// prompt: "segura as datas por 24 horas") já passou — libera as datas pra
// outro hóspede pedir. Chamado quando o Painel/Reservas carrega.
export async function cancelarPreReservasExpiradas(): Promise<void> {
  const { error } = await supabase
    .from("reservas")
    .update({ status: "cancelada", motivo_cancelamento: "Pré-reserva expirou sem confirmação" })
    .eq("status", "pre_reserva")
    .lt("expira_em", new Date().toISOString());
  if (error) throw error;
}

export function linkWhatsApp(telefone: string | null | undefined, mensagem: string): string {
  const digitos = somenteDigitos(telefone);
  const comDDI = digitos.length > 0 && digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${comDDI}?text=${encodeURIComponent(mensagem)}`;
}

export interface MensagemWhatsApp {
  id: string;
  reserva_id: string | null;
  modelo: string;
  destinatario: string | null;
  texto: string;
  status: "pendente" | "enviado" | "erro" | "manual";
  criado_em: string;
}

// Mensagens que o sistema preparou (chegada, despedida, aviso de novo
// pedido...) mas que ainda não têm uma API do WhatsApp configurada pra
// mandar sozinho — aparecem aqui pra você abrir manualmente e não perder
// nenhuma (seção 9 do prompt).
export async function listarMensagensPendentes(): Promise<MensagemWhatsApp[]> {
  const { data, error } = await supabase
    .from("mensagens_whatsapp")
    .select("id, reserva_id, modelo, destinatario, texto, status, criado_em, reservas(status)")
    .eq("status", "manual")
    .order("criado_em", { ascending: false })
    .limit(15);
  if (error) throw error;
  return ((data || []) as any[])
    .filter((m) => {
      // O aviso de "novo pedido" é um lembrete de que uma pré-reserva
      // precisa de uma decisão (confirmar ou recusar). Depois que ela for
      // decidida (deixar de ser "pre_reserva"), o aviso não serve mais de
      // nada — some sozinho, sem precisar marcar como enviado na mão.
      if (m.modelo === "aviso_novo_pedido") {
        return m.reservas?.status === "pre_reserva";
      }
      return true;
    })
    .map((m) => ({
      id: m.id,
      reserva_id: m.reserva_id,
      modelo: m.modelo,
      destinatario: m.destinatario,
      texto: m.texto,
      status: m.status,
      criado_em: m.criado_em,
    })) as MensagemWhatsApp[];
}

export async function marcarMensagemEnviada(id: string): Promise<void> {
  const { error } = await supabase
    .from("mensagens_whatsapp")
    .update({ status: "enviado", enviado_em: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export interface ResultadoNotificacaoWhatsApp {
  enviado: boolean;
  link: string;
  texto: string;
}

// Pede pro servidor montar a mensagem (seção 9 do prompt) e, se já tiver a
// API do WhatsApp configurada na Vercel, enviar automaticamente. Sempre
// devolve também o link "Abrir no WhatsApp", pra funcionar mesmo sem API.
export async function notificarWhatsApp(
  reservaId: string,
  modelo: "confirmacao" | "chegada" | "despedida" | "recusa"
): Promise<ResultadoNotificacaoWhatsApp> {
  const { data: sessao } = await supabase.auth.getSession();
  const token = sessao.session?.access_token;
  const resposta = await fetch("/api/whatsapp/notificar", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ reservaId, modelo }),
  });
  const corpo = await resposta.json();
  if (!resposta.ok) throw new Error(corpo.erro || "Não foi possível preparar a mensagem de WhatsApp.");
  return corpo as ResultadoNotificacaoWhatsApp;
}
