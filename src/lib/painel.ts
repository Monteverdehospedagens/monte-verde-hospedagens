// Cálculos específicos do Painel (seção 6.1) que envolvem reservas e
// quartos — ocupação, alertas do dia e previsão de ocupação/receita futura.
import { adicionarDias, diferencaDias, hojeISO } from "./datas";
import type { Quarto, Reserva } from "./reservas";

function diasNoMes(mesISO: string): number {
  const [ano, mes] = mesISO.split("-").map(Number);
  return new Date(ano, mes, 0).getDate();
}

function reservaAtiva(r: Reserva): boolean {
  return r.status !== "cancelada";
}

// Quantas noites de uma reserva caem dentro de um intervalo [inicio, fim).
function noitesNoIntervalo(checkin: string, checkout: string, inicio: string, fim: string): number {
  const ini = checkin > inicio ? checkin : inicio;
  const fimEfetivo = checkout < fim ? checkout : fim;
  return Math.max(0, diferencaDias(ini, fimEfetivo));
}

export interface LinhaOcupacaoQuarto {
  quarto: Quarto;
  noitesOcupadas: number;
  diasDoMes: number;
  ocupacaoPct: number;
  faturamentoMes: number;
  diariaMedia: number;
  numReservas: number;
}

export function calcularOcupacaoPorQuarto(
  quartos: Quarto[],
  reservas: Reserva[],
  mesISO: string
): LinhaOcupacaoQuarto[] {
  const inicioMes = `${mesISO}-01`;
  const dias = diasNoMes(mesISO);
  const fimMes = adicionarDias(inicioMes, dias);

  return quartos.map((quarto) => {
    const reservasDoQuarto = reservas.filter(
      (r) => r.quarto_id === quarto.id && reservaAtiva(r) && r.checkin < fimMes && r.checkout > inicioMes
    );
    let noitesOcupadas = 0;
    let faturamentoMes = 0;
    for (const r of reservasDoQuarto) {
      const noitesReserva = Math.max(1, diferencaDias(r.checkin, r.checkout));
      const noitesNoMes = noitesNoIntervalo(r.checkin, r.checkout, inicioMes, fimMes);
      noitesOcupadas += noitesNoMes;
      faturamentoMes += (r.valor / noitesReserva) * noitesNoMes;
    }
    return {
      quarto,
      noitesOcupadas,
      diasDoMes: dias,
      ocupacaoPct: dias > 0 ? (noitesOcupadas / dias) * 100 : 0,
      faturamentoMes,
      diariaMedia: noitesOcupadas > 0 ? faturamentoMes / noitesOcupadas : 0,
      numReservas: reservasDoQuarto.length,
    };
  });
}

export function rankingQuartosNoAno(quartos: Quarto[], reservas: Reserva[], ano: number): { quarto: Quarto; vezes: number }[] {
  const contagem = new Map<string, number>();
  for (const r of reservas) {
    if (!reservaAtiva(r)) continue;
    if (!r.checkin.startsWith(String(ano))) continue;
    contagem.set(r.quarto_id, (contagem.get(r.quarto_id) || 0) + 1);
  }
  return quartos
    .map((quarto) => ({ quarto, vezes: contagem.get(quarto.id) || 0 }))
    .sort((a, b) => b.vezes - a.vezes);
}

export interface Alertas {
  checkinsAmanha: Reserva[];
  pagamentosPendentes: Reserva[];
  quartosSemReserva: Quarto[];
  aluguelAtrasado: Reserva[];
}

export function calcularAlertas(quartos: Quarto[], reservas: Reserva[]): Alertas {
  const hoje = hojeISO();
  const amanha = adicionarDias(hoje, 1);
  const em7dias = adicionarDias(hoje, 7);
  const ativas = reservas.filter(reservaAtiva);

  const checkinsAmanha = ativas.filter((r) => r.checkin === amanha);

  const pagamentosPendentes = ativas.filter((r) => {
    if (r.pagamento !== "pendente") return false;
    if (r.checkin < hoje) return false;
    return diferencaDias(hoje, r.checkin) <= 3;
  });

  const quartosSemReserva = quartos.filter((q) => {
    if (q.tipo !== "diaria" || q.status !== "ativo") return false;
    return !ativas.some((r) => r.quarto_id === q.id && r.checkin < em7dias && r.checkout > hoje);
  });

  const aluguelAtrasado = ativas.filter((r) => {
    const quarto = quartos.find((q) => q.id === r.quarto_id);
    return quarto?.tipo === "mensal" && r.pagamento === "pendente" && r.checkin <= hoje;
  });

  return { checkinsAmanha, pagamentosPendentes, quartosSemReserva, aluguelAtrasado };
}

export interface CartaoHoje {
  checkins: Reserva[];
  checkouts: Reserva[];
  quartosOcupados: Quarto[];
  quartosLivres: Quarto[];
}

export function calcularCartaoHoje(quartos: Quarto[], reservas: Reserva[]): CartaoHoje {
  const hoje = hojeISO();
  const ativas = reservas.filter(reservaAtiva);
  const ocupadosIds = new Set(
    ativas.filter((r) => r.checkin <= hoje && r.checkout > hoje).map((r) => r.quarto_id)
  );
  return {
    checkins: ativas.filter((r) => r.checkin === hoje),
    checkouts: ativas.filter((r) => r.checkout === hoje),
    quartosOcupados: quartos.filter((q) => ocupadosIds.has(q.id)),
    quartosLivres: quartos.filter((q) => q.status === "ativo" && !ocupadosIds.has(q.id)),
  };
}

// Receita já reservada (check-in futuro) por mês, e % de ocupação já
// reservada nos próximos 28 dias — seção 6.1, "Previsão".
export function calcularPrevisaoOcupacao(
  quartos: Quarto[],
  reservas: Reserva[]
): { receitaPorMes: { mes: string; valor: number }[]; ocupacao28dias: number } {
  const hoje = hojeISO();
  const ativas = reservas.filter((r) => reservaAtiva(r) && r.checkin >= hoje);

  const porMes = new Map<string, number>();
  for (const r of ativas) {
    const mes = r.checkin.slice(0, 7);
    porMes.set(mes, (porMes.get(mes) || 0) + r.valor);
  }
  const receitaPorMes = Array.from(porMes.entries())
    .map(([mes, valor]) => ({ mes, valor }))
    .sort((a, b) => (a.mes < b.mes ? -1 : 1));

  const fim28 = adicionarDias(hoje, 28);
  const quartosAtivos = quartos.filter((q) => q.status === "ativo");
  let noitesReservadas = 0;
  for (const r of reservas) {
    if (!reservaAtiva(r)) continue;
    if (!quartosAtivos.some((q) => q.id === r.quarto_id)) continue;
    noitesReservadas += noitesNoIntervalo(r.checkin, r.checkout, hoje, fim28);
  }
  const capacidadeTotal = quartosAtivos.length * 28;
  const ocupacao28dias = capacidadeTotal > 0 ? (noitesReservadas / capacidadeTotal) * 100 : 0;

  return { receitaPorMes, ocupacao28dias };
}
