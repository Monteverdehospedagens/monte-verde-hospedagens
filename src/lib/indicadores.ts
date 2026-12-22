// Cálculos usados no Painel e nos Indicadores — seções 6.1 e 6.3 do prompt.
// Tudo aqui é só matemática em cima dos lançamentos já importados/lançados;
// nada busca dados sozinho (isso fica nas páginas).
import type { Lancamento } from "./financeiro";
import { hojeISO } from "./datas";

// Categorias de saída que variam com o movimento da pousada (mais hóspede,
// mais gasto). O resto conta como custo fixo. Combinado com a Brenda que,
// por enquanto, essa lista é fixa — pode virar uma tela de configurações
// no futuro, se ela quiser mudar o que conta como fixo/variável.
export const CATEGORIAS_CUSTO_VARIAVEL = [
  "Limpeza / faxina",
  "Mercado / atacado",
  "Gás",
  "Energia",
  "Água",
  "Devolução a hóspede",
];

export interface ResumoMensal {
  mes: string;
  faturamento: number;
  despesas: number;
  custosVariaveis: number;
  custosFixos: number;
  lucro: number;
  margem: number;
  pontoEquilibrio: number;
  retiradas: number;
  poupanca: number;
  diariasVendidas: number;
  diariaMedia: number;
}

export function calcularPontoEquilibrio(custosFixos: number, custosVariaveis: number, faturamento: number): number {
  if (faturamento <= 0 || custosVariaveis >= faturamento) return 0;
  return custosFixos / (1 - custosVariaveis / faturamento);
}

// Conta só os lançamentos que têm o prefixo "N Diária(s)" ou "N D" na
// descrição (o mesmo formato usado na planilha) — aluguéis mensais e
// kitnetes sem esse prefixo não entram na conta de diárias.
function extrairNoitesExplicitas(descricao: string): number | null {
  const prefixoDiaria = descricao.match(/^(\d+)\s*di[aá]rias?\.?\s*/i);
  if (prefixoDiaria) return parseInt(prefixoDiaria[1], 10) || null;
  const prefixoD = descricao.match(/^(\d+)\s*d\.?\s+/i);
  if (prefixoD) return parseInt(prefixoD[1], 10) || null;
  return null;
}

export function agruparPorMes(lancamentos: Lancamento[]): ResumoMensal[] {
  const porMes = new Map<
    string,
    {
      faturamento: number;
      despesas: number;
      custosVariaveis: number;
      custosFixos: number;
      retiradas: number;
      poupanca: number;
      diarias: number;
      valorDiarias: number;
    }
  >();

  function grupo(mes: string) {
    if (!porMes.has(mes)) {
      porMes.set(mes, {
        faturamento: 0,
        despesas: 0,
        custosVariaveis: 0,
        custosFixos: 0,
        retiradas: 0,
        poupanca: 0,
        diarias: 0,
        valorDiarias: 0,
      });
    }
    return porMes.get(mes)!;
  }

  for (const l of lancamentos) {
    const mes = l.data.slice(0, 7);
    const g = grupo(mes);
    if (l.tipo === "entrada") {
      g.faturamento += l.valor;
      const noites = extrairNoitesExplicitas(l.descricao);
      if (noites) {
        g.diarias += noites;
        g.valorDiarias += l.valor;
      }
    } else if (l.tipo === "saida") {
      g.despesas += l.valor;
      if (l.categoria && CATEGORIAS_CUSTO_VARIAVEL.includes(l.categoria)) {
        g.custosVariaveis += l.valor;
      } else {
        g.custosFixos += l.valor;
      }
    } else if (l.tipo === "retirada_socio") {
      g.retiradas += l.valor;
    } else if (l.tipo === "poupanca") {
      g.poupanca += l.valor;
    }
  }

  const resultado: ResumoMensal[] = [];
  for (const [mes, g] of porMes) {
    const lucro = g.faturamento - g.despesas;
    resultado.push({
      mes,
      faturamento: g.faturamento,
      despesas: g.despesas,
      custosVariaveis: g.custosVariaveis,
      custosFixos: g.custosFixos,
      lucro,
      margem: g.faturamento > 0 ? (lucro / g.faturamento) * 100 : 0,
      pontoEquilibrio: calcularPontoEquilibrio(g.custosFixos, g.custosVariaveis, g.faturamento),
      retiradas: g.retiradas,
      poupanca: g.poupanca,
      diariasVendidas: g.diarias,
      diariaMedia: g.diarias > 0 ? g.valorDiarias / g.diarias : 0,
    });
  }
  return resultado.sort((a, b) => (a.mes < b.mes ? -1 : 1));
}

// Meses "fechados": qualquer mês estritamente anterior ao mês atual. O mês
// corrente nunca entra nos indicadores (só como estimativa na previsão) —
// seção 6.3 do prompt.
export function mesesFechados(resumos: ResumoMensal[]): ResumoMensal[] {
  const mesAtual = hojeISO().slice(0, 7);
  return resumos.filter((r) => r.mes < mesAtual);
}

export function somarResumos(resumos: ResumoMensal[]): Omit<ResumoMensal, "mes" | "margem" | "pontoEquilibrio"> & {
  margem: number;
  pontoEquilibrio: number;
} {
  const soma = resumos.reduce(
    (acc, r) => ({
      faturamento: acc.faturamento + r.faturamento,
      despesas: acc.despesas + r.despesas,
      custosVariaveis: acc.custosVariaveis + r.custosVariaveis,
      custosFixos: acc.custosFixos + r.custosFixos,
      lucro: acc.lucro + r.lucro,
      retiradas: acc.retiradas + r.retiradas,
      poupanca: acc.poupanca + r.poupanca,
      diariasVendidas: acc.diariasVendidas + r.diariasVendidas,
      valorDiarias: acc.valorDiarias + r.diariaMedia * r.diariasVendidas,
    }),
    {
      faturamento: 0,
      despesas: 0,
      custosVariaveis: 0,
      custosFixos: 0,
      lucro: 0,
      retiradas: 0,
      poupanca: 0,
      diariasVendidas: 0,
      valorDiarias: 0,
    }
  );
  return {
    ...soma,
    margem: soma.faturamento > 0 ? (soma.lucro / soma.faturamento) * 100 : 0,
    pontoEquilibrio: calcularPontoEquilibrio(soma.custosFixos, soma.custosVariaveis, soma.faturamento),
    diariaMedia: soma.diariasVendidas > 0 ? soma.valorDiarias / soma.diariasVendidas : 0,
  };
}

export function calcularReceitaPorCanal(
  lancamentos: Lancamento[]
): { canal: string; valor: number; pct: number }[] {
  const porCanal = new Map<string, number>();
  let total = 0;
  for (const l of lancamentos) {
    if (l.tipo !== "entrada") continue;
    const canal = l.canal || "Outras receitas";
    porCanal.set(canal, (porCanal.get(canal) || 0) + l.valor);
    total += l.valor;
  }
  return Array.from(porCanal.entries())
    .map(([canal, valor]) => ({ canal, valor, pct: total > 0 ? (valor / total) * 100 : 0 }))
    .sort((a, b) => b.valor - a.valor);
}

export function calcularMaioresDespesas(
  lancamentos: Lancamento[],
  top = 7
): { categoria: string; valor: number }[] {
  const porCategoria = new Map<string, number>();
  for (const l of lancamentos) {
    if (l.tipo !== "saida") continue;
    const categoria = l.categoria || "Outras despesas";
    porCategoria.set(categoria, (porCategoria.get(categoria) || 0) + l.valor);
  }
  return Array.from(porCategoria.entries())
    .map(([categoria, valor]) => ({ categoria, valor }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, top);
}

export interface CenarioPrevisao {
  nome: string;
  faturamento: number;
  despesas: number;
  lucro: number;
  margem: number;
  pontoEquilibrio: number;
  variacaoLucroPct: number;
}

export interface Previsao2027 {
  baseFaturamento: number;
  baseDespesas: number;
  baseLucro: number;
  cenarios: CenarioPrevisao[];
}

// Previsão do ano seguinte, a partir dos meses já fechados do ano atual
// (os que faltam entram pela média) — seção 6.3, item 10.
export function calcularPrevisao2027(
  mesesFechadosAnoAtual: ResumoMensal[],
  ipca = 0.05,
  crescimentoHospedesOtimista = 0.07
): Previsao2027 {
  const n = mesesFechadosAnoAtual.length;
  if (n === 0) {
    return { baseFaturamento: 0, baseDespesas: 0, baseLucro: 0, cenarios: [] };
  }
  const soma = somarResumos(mesesFechadosAnoAtual);
  const mediaFat = soma.faturamento / n;
  const mediaVar = soma.custosVariaveis / n;
  const mediaFix = soma.custosFixos / n;
  const mesesFaltando = 12 - n;

  const baseFaturamento = soma.faturamento + mediaFat * mesesFaltando;
  const baseVariaveis = soma.custosVariaveis + mediaVar * mesesFaltando;
  const baseFixos = soma.custosFixos + mediaFix * mesesFaltando;
  const baseDespesas = baseVariaveis + baseFixos;
  const baseLucro = baseFaturamento - baseDespesas;

  function cenario(nome: string, crescFat: number, crescVar: number, crescFix: number): CenarioPrevisao {
    const faturamento = baseFaturamento * (1 + crescFat);
    const variaveis = baseVariaveis * (1 + crescVar);
    const fixos = baseFixos * (1 + crescFix);
    const despesas = variaveis + fixos;
    const lucro = faturamento - despesas;
    return {
      nome,
      faturamento,
      despesas,
      lucro,
      margem: faturamento > 0 ? (lucro / faturamento) * 100 : 0,
      pontoEquilibrio: calcularPontoEquilibrio(fixos, variaveis, faturamento),
      variacaoLucroPct: baseLucro !== 0 ? ((lucro - baseLucro) / Math.abs(baseLucro)) * 100 : 0,
    };
  }

  return {
    baseFaturamento,
    baseDespesas,
    baseLucro,
    cenarios: [
      cenario("Conservador", 0, ipca, ipca),
      cenario("Realista", ipca, ipca, ipca),
      cenario("Otimista", ipca + crescimentoHospedesOtimista, ipca + crescimentoHospedesOtimista, ipca),
    ],
  };
}

// Quantos hóspedes diferentes tiveram ao menos uma visita dentro do
// período [inicio, fim) — usa o mesmo histórico de frequência da tela de
// Hóspedes, pra não ter dois jeitos diferentes de contar a mesma coisa.
export function hospedesAtendidosNoPeriodo(
  frequencia: { visitas: { data: string }[] }[],
  inicio: string,
  fim: string
): number {
  return frequencia.filter((p) => p.visitas.some((v) => v.data >= inicio && v.data < fim)).length;
}

export function melhorEPiorMes(resumos: ResumoMensal[]): { melhor: ResumoMensal | null; pior: ResumoMensal | null } {
  if (resumos.length === 0) return { melhor: null, pior: null };
  let melhor = resumos[0];
  let pior = resumos[0];
  for (const r of resumos) {
    if (r.lucro > melhor.lucro) melhor = r;
    if (r.lucro < pior.lucro) pior = r;
  }
  return { melhor, pior };
}

// Monta o resumo em 2-3 frases de cada bloco mensal — seção 6.3, item 9,
// no mesmo estilo do exemplo do prompt.
export function gerarResumoMensal(
  resumo: ResumoMensal,
  formatarMoeda: (v: number) => string,
  canais: { canal: string; valor: number }[],
  maioresDespesas: { categoria: string; valor: number }[]
): string {
  const nomeMes = rotuloMesPorExtenso(resumo.mes).split(" de ")[0];
  const frases: string[] = [];

  frases.push(
    `${nomeMes} faturou ${formatarMoeda(resumo.faturamento)} e teve ${formatarMoeda(
      resumo.despesas
    )} de despesas, fechando com ${formatarMoeda(resumo.lucro)} de lucro.`
  );

  const topCanais = canais
    .filter((c) => c.valor > 0)
    .slice(0, 2)
    .map((c) => c.canal.toLowerCase());
  if (topCanais.length > 0) {
    frases.push(`A maior parte do faturamento veio de ${topCanais.join(" e ")}.`);
  }

  if (maioresDespesas.length > 0) {
    frases.push(`A maior despesa foi ${maioresDespesas[0].categoria.toLowerCase()}.`);
  }

  if (resumo.lucro > 0 && (resumo.retiradas > 0 || resumo.poupanca > 0)) {
    frases.push(
      `Do lucro, ${formatarMoeda(resumo.retiradas)} foram para os sócios e ${formatarMoeda(
        resumo.poupanca
      )} para a poupança.`
    );
  }

  return frases.join(" ");
}

export const NOMES_MES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export function rotuloMesPorExtenso(mesISO: string): string {
  const [ano, mes] = mesISO.split("-").map(Number);
  return `${NOMES_MES[mes - 1]} de ${ano}`;
}
