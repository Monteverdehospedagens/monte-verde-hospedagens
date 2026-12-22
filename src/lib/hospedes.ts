// Acesso aos dados da ficha de hóspedes (Supabase).
import { supabase } from "./supabase";

export interface Hospede {
  id: string;
  nome: string;
  cpf: string | null;
  nascimento: string | null;
  whatsapp: string | null;
  email: string | null;
  nacionalidade: string | null;
  profissao: string | null;
  endereco: string | null;
  cidade: string | null;
  placa: string | null;
  como_conheceu: string | null;
  obs: string | null;
  origem: "manual" | "reserva" | "formulario" | "site";
  data_prevista_chegada: string | null;
  data_prevista_saida: string | null;
  acompanhantes: string | null;
  motivo_viagem: string | null;
  apelidos: string[];
  consentimento_lgpd_em: string | null;
  criado_em: string;
}

export async function listarHospedes(): Promise<Hospede[]> {
  const { data, error } = await supabase.from("hospedes").select("*").order("nome", { ascending: true });
  if (error) throw error;
  return (data || []) as Hospede[];
}

export interface DadosHospede {
  nome: string;
  cpf?: string | null;
  nascimento?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  nacionalidade?: string | null;
  profissao?: string | null;
  endereco?: string | null;
  cidade?: string | null;
  placa?: string | null;
  como_conheceu?: string | null;
  obs?: string | null;
  data_prevista_chegada?: string | null;
  data_prevista_saida?: string | null;
  acompanhantes?: string | null;
  motivo_viagem?: string | null;
}

export async function criarHospede(dados: DadosHospede): Promise<string> {
  const { data, error } = await supabase
    .from("hospedes")
    .insert({ ...dados, origem: "manual" })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function atualizarHospede(id: string, dados: Partial<DadosHospede>): Promise<void> {
  const { error } = await supabase.from("hospedes").update(dados).eq("id", id);
  if (error) throw error;
}

// Junta dois cadastros do mesmo hóspede (ex.: "Rafafel" e "Rafael
// Fioravante"): todas as reservas passam a apontar pro cadastro mantido,
// o nome antigo vira um apelido (pra continuar batendo com o histórico
// da planilha) e o cadastro duplicado é apagado.
export async function mesclarHospedes(manterId: string, descartarId: string): Promise<void> {
  const { data: descartar, error: erroLeitura } = await supabase
    .from("hospedes")
    .select("nome, apelidos")
    .eq("id", descartarId)
    .single();
  if (erroLeitura) throw erroLeitura;

  const { data: manter, error: erroLeitura2 } = await supabase
    .from("hospedes")
    .select("apelidos")
    .eq("id", manterId)
    .single();
  if (erroLeitura2) throw erroLeitura2;

  const novosApelidos = Array.from(
    new Set([...(manter.apelidos || []), descartar.nome, ...(descartar.apelidos || [])])
  );

  const { error: erroReservas } = await supabase
    .from("reservas")
    .update({ hospede_id: manterId })
    .eq("hospede_id", descartarId);
  if (erroReservas) throw erroReservas;

  const { error: erroApelidos } = await supabase
    .from("hospedes")
    .update({ apelidos: novosApelidos })
    .eq("id", manterId);
  if (erroApelidos) throw erroApelidos;

  const { error: erroExcluir } = await supabase.from("hospedes").delete().eq("id", descartarId);
  if (erroExcluir) throw erroExcluir;
}
