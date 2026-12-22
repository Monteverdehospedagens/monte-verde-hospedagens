// Acesso aos dados do livro-caixa (lançamentos).
import { supabase } from "./supabase";
import type { TipoLancamento } from "./classificacaoFinanceira";

export interface Lancamento {
  id: string;
  data: string;
  descricao: string;
  valor: number;
  tipo: TipoLancamento;
  categoria: string | null;
  canal: string | null;
  reserva_id: string | null;
  quarto_id: string | null;
  comprovante_url: string | null;
  origem: "planilha" | "app";
  criado_em: string;
}

// Todos os lançamentos (usado pelo Painel e pelos Indicadores, que olham
// vários meses de uma vez só).
export async function listarTodosLancamentos(): Promise<Lancamento[]> {
  const { data, error } = await supabase.from("lancamentos").select("*").order("data", { ascending: true });
  if (error) throw error;
  return (data || []) as Lancamento[];
}

// mesISO no formato "AAAA-MM"
export async function listarLancamentosDoMes(mesISO: string): Promise<Lancamento[]> {
  const inicio = `${mesISO}-01`;
  const [ano, mes] = mesISO.split("-").map(Number);
  const proximoMes = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, "0")}-01`;

  const { data, error } = await supabase
    .from("lancamentos")
    .select("*")
    .gte("data", inicio)
    .lt("data", proximoMes)
    .order("data", { ascending: true });
  if (error) throw error;
  return (data || []) as Lancamento[];
}

// Lançamentos de entrada vindos do histórico importado da planilha — usados
// pra extrair o nome do hóspede e montar a frequência (seção 5.5 do prompt).
export async function listarLancamentosPlanilhaEntrada(): Promise<Lancamento[]> {
  const { data, error } = await supabase
    .from("lancamentos")
    .select("*")
    .eq("origem", "planilha")
    .eq("tipo", "entrada")
    .order("data", { ascending: true });
  if (error) throw error;
  return (data || []) as Lancamento[];
}

// Lista os meses (AAAA-MM) que já têm algum lançamento, do mais recente
// pro mais antigo — usada pra montar o seletor de mês.
export async function listarMesesComLancamentos(): Promise<string[]> {
  const { data, error } = await supabase.from("lancamentos").select("data").order("data", { ascending: false });
  if (error) throw error;
  const meses = new Set<string>();
  (data || []).forEach((l: any) => meses.add(l.data.slice(0, 7)));
  return Array.from(meses).sort().reverse();
}

export interface DadosLancamento {
  data: string;
  descricao: string;
  valor: number;
  tipo: TipoLancamento;
  categoria: string | null;
  canal: string | null;
  comprovante_url?: string | null;
}

export async function criarLancamento(dados: DadosLancamento): Promise<void> {
  const { error } = await supabase.from("lancamentos").insert({ ...dados, origem: "app" });
  if (error) throw error;
}

export async function atualizarLancamento(id: string, dados: Partial<DadosLancamento>): Promise<void> {
  const { error } = await supabase.from("lancamentos").update(dados).eq("id", id);
  if (error) throw error;
}

// Importação em lote (usada pelo "Importar planilha (CSV)" do Financeiro).
export async function importarLancamentos(linhas: DadosLancamento[]): Promise<void> {
  if (linhas.length === 0) return;
  const { error } = await supabase
    .from("lancamentos")
    .insert(linhas.map((l) => ({ ...l, origem: "planilha" })));
  if (error) throw error;
}

export async function excluirLancamento(id: string): Promise<void> {
  const { error } = await supabase.from("lancamentos").delete().eq("id", id);
  if (error) throw error;
}

export interface ResumoMes {
  faturamento: number;
  despesas: number;
  lucro: number;
  margem: number;
  retiradas: number;
  poupanca: number;
}

export function calcularResumoMes(lancamentos: Lancamento[]): ResumoMes {
  let faturamento = 0;
  let despesas = 0;
  let retiradas = 0;
  let poupanca = 0;
  for (const l of lancamentos) {
    if (l.tipo === "entrada") faturamento += l.valor;
    else if (l.tipo === "saida") despesas += l.valor;
    else if (l.tipo === "retirada_socio") retiradas += l.valor;
    else if (l.tipo === "poupanca") poupanca += l.valor;
  }
  const lucro = faturamento - despesas;
  const margem = faturamento > 0 ? (lucro / faturamento) * 100 : 0;
  return { faturamento, despesas, lucro, margem, retiradas, poupanca };
}
