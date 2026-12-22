// Monta o histórico de frequência de cada hóspede, juntando:
//  1) as reservas feitas no sistema (já ligadas a um cadastro); e
//  2) os pagamentos antigos importados da planilha (só texto, sem ligação),
//     dos quais extraímos o nome do hóspede pela descrição — seção 5.5 do
//     prompt.
import type { Hospede } from "./hospedes";
import type { Lancamento } from "./financeiro";
import type { Reserva } from "./reservas";
import { diferencaDias } from "./datas";

const PALAVRAS_IGNORAR_DESCRICAO = [
  "SAAE", "COMBUST", "CHAVEIRO", "IMPRESSAO", "PATROCINIO", "SABAO",
  "CONSERTO", "PAPELARIA", "CARTUCHOS", "GAS ",
];

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}

// Tenta tirar o nome do hóspede de uma descrição de lançamento antigo.
// Devolve null quando a linha não parece ser uma estadia (é outro tipo de
// receita, ou não sobrou nada reconhecível depois de limpar).
export function extrairNomeDaDescricao(descricaoOriginal: string): { nome: string; noites: number } | null {
  const paraChecarIgnorar = normalizar(descricaoOriginal);
  if (PALAVRAS_IGNORAR_DESCRICAO.some((p) => paraChecarIgnorar.includes(p))) return null;

  // Daqui pra baixo trabalhamos em cima do texto original (sem deixar tudo
  // maiúsculo), só pra mostrar o nome da pessoa do jeito que foi digitado.
  let texto = descricaoOriginal.trim();
  let noites = 1;

  const prefixoDiaria = texto.match(/^(\d+)\s*di[aá]rias?\.?\s*/i);
  if (prefixoDiaria) {
    noites = parseInt(prefixoDiaria[1], 10) || 1;
    texto = texto.slice(prefixoDiaria[0].length);
  } else {
    const prefixoD = texto.match(/^(\d+)\s*d\.?\s+/i);
    if (prefixoD) {
      noites = parseInt(prefixoD[1], 10) || 1;
      texto = texto.slice(prefixoD[0].length);
    }
  }

  texto = texto.replace(/\([^)]*\)/g, " ");
  texto = texto.replace(/\d+\s*hos\b/gi, " ");
  texto = texto.replace(/airbnb|airnb|airbn/gi, " ");
  texto = texto.replace(/kitnetes?|kitenete|kinete/gi, " ");
  texto = texto.replace(/roraima/gi, " ");
  texto = texto.replace(/mensal/gi, " ");
  texto = texto.replace(/semanal/gi, " ");
  texto = texto.replace(/quarto\s*\d+/gi, " ");
  texto = texto.replace(/seg\s*a\s*sex/gi, " ");
  texto = texto.replace(/carnaval/gi, " ");
  texto = texto.replace(/aluguel\s*atrasado/gi, " ");
  texto = texto.replace(/qua\s*a\s*sext/gi, " ");

  const nome = texto.replace(/\s+/g, " ").trim();
  if (!nome) return null;
  return { nome, noites };
}

// Um nome da planilha (2+ palavras) se liga ao cadastro quando todas as
// palavras dele aparecem no nome cadastrado (ou num apelido já salvo).
function nomeBateComCadastro(nomeExtraido: string, hospede: Hospede): boolean {
  const palavras = normalizar(nomeExtraido).split(" ").filter(Boolean);
  const candidatos = [hospede.nome, ...(hospede.apelidos || [])].map(normalizar);

  return candidatos.some((candidato) => {
    if (palavras.length >= 2) {
      return palavras.every((p) => candidato.includes(p));
    }
    return candidato.split(" ").includes(palavras[0]);
  });
}

export interface Visita {
  data: string;
  noites: number;
  valor: number;
  canal: string | null;
  quartoId: string | null;
  origem: "reserva" | "planilha";
}

export interface PessoaFrequencia {
  chave: string;
  hospedeId: string | null;
  nome: string;
  temCadastro: boolean;
  visitas: Visita[];
  vezes: number;
  totalDiarias: number;
  totalPago: number;
  valorMedio: number;
  primeiraVisita: string;
  ultimaVisita: string;
  intervaloMedioDias: number | null;
  canalMaisUsado: string | null;
  quartoPreferidoId: string | null;
}

function moda<T>(valores: T[]): T | null {
  if (valores.length === 0) return null;
  const contagem = new Map<T, number>();
  for (const v of valores) contagem.set(v, (contagem.get(v) || 0) + 1);
  let melhor: T | null = null;
  let max = 0;
  for (const [v, n] of contagem) {
    if (n > max) {
      max = n;
      melhor = v;
    }
  }
  return melhor;
}

export function montarFrequencia(
  hospedes: Hospede[],
  reservas: Reserva[],
  lancamentosPlanilha: Lancamento[]
): PessoaFrequencia[] {
  const grupos = new Map<string, { hospedeId: string | null; nome: string; visitas: Visita[] }>();

  function chaveParaHospede(h: Hospede): string {
    return `h:${h.id}`;
  }
  function chaveParaNome(nome: string): string {
    return `n:${normalizar(nome)}`;
  }

  // 1) Reservas feitas no sistema (não canceladas) — já ligadas a um cadastro.
  for (const r of reservas) {
    if (r.status === "cancelada" || !r.hospede_id) continue;
    const hospede = hospedes.find((h) => h.id === r.hospede_id);
    const chave = hospede ? chaveParaHospede(hospede) : `n:${normalizar(r.hospede_nome)}`;
    if (!grupos.has(chave)) {
      grupos.set(chave, { hospedeId: hospede?.id || null, nome: hospede?.nome || r.hospede_nome, visitas: [] });
    }
    grupos.get(chave)!.visitas.push({
      data: r.checkin,
      noites: Math.max(1, diferencaDias(r.checkin, r.checkout)),
      valor: r.valor_pago || 0,
      canal: r.canal,
      quartoId: r.quarto_id,
      origem: "reserva",
    });
  }

  // 2) Pagamentos antigos da planilha — ligados pelo nome extraído da descrição.
  for (const l of lancamentosPlanilha) {
    const extraido = extrairNomeDaDescricao(l.descricao);
    if (!extraido) continue;

    const hospedeCorrespondente = hospedes.find((h) => nomeBateComCadastro(extraido.nome, h));
    const chave = hospedeCorrespondente ? chaveParaHospede(hospedeCorrespondente) : chaveParaNome(extraido.nome);

    if (!grupos.has(chave)) {
      grupos.set(chave, {
        hospedeId: hospedeCorrespondente?.id || null,
        nome: hospedeCorrespondente?.nome || extraido.nome,
        visitas: [],
      });
    }
    grupos.get(chave)!.visitas.push({
      data: l.data,
      noites: extraido.noites,
      valor: l.valor,
      canal: l.canal,
      quartoId: null,
      origem: "planilha",
    });
  }

  const resultado: PessoaFrequencia[] = [];
  for (const [chave, grupo] of grupos) {
    const visitas = grupo.visitas.slice().sort((a, b) => (a.data < b.data ? -1 : 1));
    const datas = visitas.map((v) => v.data);
    const intervalos: number[] = [];
    for (let i = 1; i < datas.length; i++) {
      intervalos.push(diferencaDias(datas[i - 1], datas[i]));
    }
    const totalPago = visitas.reduce((s, v) => s + v.valor, 0);

    resultado.push({
      chave,
      hospedeId: grupo.hospedeId,
      nome: grupo.nome,
      temCadastro: !!grupo.hospedeId,
      visitas,
      vezes: visitas.length,
      totalDiarias: visitas.reduce((s, v) => s + v.noites, 0),
      totalPago,
      valorMedio: visitas.length > 0 ? totalPago / visitas.length : 0,
      primeiraVisita: datas[0],
      ultimaVisita: datas[datas.length - 1],
      intervaloMedioDias:
        intervalos.length > 0 ? Math.round(intervalos.reduce((s, n) => s + n, 0) / intervalos.length) : null,
      canalMaisUsado: moda(visitas.map((v) => v.canal).filter((c): c is string => !!c)),
      quartoPreferidoId: moda(visitas.map((v) => v.quartoId).filter((q): q is string => !!q)),
    });
  }

  return resultado.sort((a, b) => (a.ultimaVisita < b.ultimaVisita ? 1 : -1));
}

export function selo(pessoa: PessoaFrequencia): "Novo" | "Voltou" | "Fiel" {
  if (pessoa.vezes >= 5) return "Fiel";
  if (pessoa.vezes >= 2) return "Voltou";
  return "Novo";
}
