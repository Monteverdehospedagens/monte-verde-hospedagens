// Classificação automática do livro-caixa pela descrição — seção 5.4 do prompt.
// A primeira regra que bater (de cima pra baixo) é a que vale.

export type TipoLancamento = "entrada" | "saida" | "retirada_socio" | "poupanca";

interface Regra {
  nome: string;
  palavras: string[];
}

const REGRAS_CATEGORIA_SAIDA: Regra[] = [
  { nome: "Limpeza / faxina", palavras: ["SHIRLEY", "BRUNA", "FAXINA", "LIMPEZA AREA", "DIAS "] },
  { nome: "Plano de saúde", palavras: ["SUPERMED", "AMIL"] },
  { nome: "Seguro", palavras: ["PRUDENTIAL"] },
  { nome: "Energia", palavras: ["CEMIG"] },
  { nome: "Água", palavras: ["SAAE"] },
  { nome: "Internet / telefone", palavras: ["LEKO", "VIVO"] },
  { nome: "Gás", palavras: ["GÁS", "GAS "] },
  { nome: "Combustível", palavras: ["COMBUST"] },
  { nome: "Veículos", palavras: ["TORO", "TROLLER", "GOL", "CAMIONETE", "IPVA"] },
  { nome: "Impostos", palavras: ["MEI", "IPTU"] },
  { nome: "Mercado / atacado", palavras: ["ASSAI", "ASSAÍ", "MERCADO", "CAFÉ", "CAFE"] },
  { nome: "Alimentação", palavras: ["ALMO"] },
  { nome: "Devolução a hóspede", palavras: ["DEVOLU", "ESTORNO"] },
  {
    nome: "Manutenção e reposição",
    palavras: [
      "MANUT", "CONSERTO", "CHUVEIRO", "REPOSI", "MATERIAL", "PANO", "VARAL",
      "CHAVE", "COFRE", "SHOPPE", "QUADRO", "AMAZON", "ESCRITORIO", "IMPRESSORA",
      "RUFU", "SENSOR",
    ],
  },
];

const REGRAS_CANAL_ENTRADA: Regra[] = [
  { nome: "Airbnb", palavras: ["AIRB", "AIRNB"] },
  { nome: "Kitnete", palavras: ["KITNE", "KITENE"] },
  { nome: "Mensal/semanal", palavras: ["MENSAL", "SEMANAL", "SEG A SEX", "QUARTO 3", "QUARTO 5"] },
  { nome: "Diária direta", palavras: ["DIÁRIA", "DIARIA"] },
];

export const CATEGORIAS_SAIDA = [...REGRAS_CATEGORIA_SAIDA.map((r) => r.nome), "Outras despesas"];
export const CANAIS_ENTRADA = [...REGRAS_CANAL_ENTRADA.map((r) => r.nome), "Outras receitas"];

function bateAlguma(descMaiuscula: string, palavras: string[]): boolean {
  return palavras.some((p) => descMaiuscula.includes(p));
}

export interface Classificacao {
  tipo: TipoLancamento;
  categoria: string | null;
  canal: string | null;
}

// Classifica um lançamento a partir da descrição e de qual coluna tinha
// o valor (entrada ou saída) — usado pelo importador de planilha e também
// para sugerir a categoria enquanto a pessoa digita.
export function classificarLancamento(
  descricao: string,
  colunaOrigem: "entrada" | "saida"
): Classificacao {
  const desc = descricao.toUpperCase();

  if (desc.includes("RETIRADA")) {
    return { tipo: "retirada_socio", categoria: "Retirada sócios", canal: null };
  }
  if (desc.includes("POUPAN")) {
    return { tipo: "poupanca", categoria: "Poupança Monte Verde", canal: null };
  }

  if (colunaOrigem === "saida") {
    const regra = REGRAS_CATEGORIA_SAIDA.find((r) => bateAlguma(desc, r.palavras));
    return { tipo: "saida", categoria: regra?.nome || "Outras despesas", canal: null };
  }

  const regra = REGRAS_CANAL_ENTRADA.find((r) => bateAlguma(desc, r.palavras));
  return { tipo: "entrada", categoria: null, canal: regra?.nome || "Outras receitas" };
}
