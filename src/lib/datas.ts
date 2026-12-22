// Funções simples de data, trabalhando sempre com o formato "AAAA-MM-DD"
// (o mesmo que o banco e o <input type="date"> usam), convertendo para
// dd/mm/aaaa só na hora de mostrar na tela.

export function formatarDataBR(isoDate: string | null | undefined): string {
  if (!isoDate) return "";
  const partes = isoDate.slice(0, 10).split("-");
  if (partes.length !== 3) return isoDate;
  const [ano, mes, dia] = partes;
  return `${dia}/${mes}/${ano}`;
}

export function diferencaDias(inicioISO: string, fimISO: string): number {
  const inicio = new Date(`${inicioISO}T00:00:00`);
  const fim = new Date(`${fimISO}T00:00:00`);
  return Math.round((fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24));
}

export function adicionarDias(isoDate: string, dias: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function hojeISO(): string {
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

export function formatarMoeda(valor: number | null | undefined): string {
  const numero = typeof valor === "number" ? valor : 0;
  return numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Lista de datas ISO entre início (incluso) e início+dias (exclusive)
export function intervaloDeDias(inicioISO: string, dias: number): string[] {
  const lista: string[] = [];
  for (let i = 0; i < dias; i++) {
    lista.push(adicionarDias(inicioISO, i));
  }
  return lista;
}

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MESES_ABREV = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

export function rotuloDiaCurto(isoDate: string): { diaSemana: string; diaMes: string; mes: string } {
  const d = new Date(`${isoDate}T00:00:00`);
  return {
    diaSemana: DIAS_SEMANA[d.getDay()],
    diaMes: String(d.getDate()),
    mes: MESES_ABREV[d.getMonth()],
  };
}

export function ehHoje(isoDate: string): boolean {
  return isoDate === hojeISO();
}
