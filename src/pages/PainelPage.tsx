import { useEffect, useMemo, useState } from "react";
import BarraValor from "../components/indicadores/BarraValor";
import Donut from "../components/indicadores/Donut";
import { formatarDataBR, formatarMoeda, hojeISO } from "../lib/datas";
import { listarTodosLancamentos, type Lancamento } from "../lib/financeiro";
import {
  agruparPorMes,
  calcularMaioresDespesas,
  calcularReceitaPorCanal,
  rotuloMesPorExtenso,
  type ResumoMensal,
} from "../lib/indicadores";
import {
  calcularAlertas,
  calcularCartaoHoje,
  calcularOcupacaoPorQuarto,
  calcularPrevisaoOcupacao,
  rankingQuartosNoAno,
} from "../lib/painel";
import { listarQuartos, listarReservas, type Quarto, type Reserva } from "../lib/reservas";
import { supabase } from "../lib/supabase";

const CORES_CANAL: Record<string, string> = {
  Airbnb: "#D9902F",
  Kitnete: "#7E9C6E",
  "Diária direta": "#6B7048",
  "Mensal/semanal": "#B5653A",
  "Outras receitas": "#9A9A8E",
};

function mudarMes(mesISO: string, delta: number): string {
  const [ano, mes] = mesISO.split("-").map(Number);
  const data = new Date(ano, mes - 1 + delta, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

function variacaoPct(atual: number, anterior: number): number | null {
  if (!anterior) return null;
  return ((atual - anterior) / Math.abs(anterior)) * 100;
}

function Variacao({ pct }: { pct: number | null }) {
  if (pct === null) return null;
  const cor = pct >= 0 ? "text-status-ocupado" : "text-status-checkout";
  return (
    <span className={`text-xs ${cor}`}>
      {pct >= 0 ? "▲" : "▼"} {Math.abs(pct).toFixed(0)}% vs mês anterior
    </span>
  );
}

export default function PainelPage() {
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [quartos, setQuartos] = useState<Quarto[]>([]);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [mes, setMes] = useState(() => hojeISO().slice(0, 7));
  const [quartoExpandido, setQuartoExpandido] = useState<string | null>(null);

  async function carregar() {
    setCarregando(true);
    try {
      const [l, q, r] = await Promise.all([listarTodosLancamentos(), listarQuartos(), listarReservas()]);
      setLancamentos(l);
      setQuartos(q);
      setReservas(r);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    const canal = supabase
      .channel("painel-mudancas")
      .on("postgres_changes", { event: "*", schema: "public", table: "lancamentos" }, () => carregar())
      .on("postgres_changes", { event: "*", schema: "public", table: "reservas" }, () => carregar())
      .on("postgres_changes", { event: "*", schema: "public", table: "quartos" }, () => carregar())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  const resumosMensais = useMemo(() => agruparPorMes(lancamentos), [lancamentos]);
  const resumoMes: ResumoMensal =
    resumosMensais.find((r) => r.mes === mes) || {
      mes,
      faturamento: 0,
      despesas: 0,
      custosVariaveis: 0,
      custosFixos: 0,
      lucro: 0,
      margem: 0,
      pontoEquilibrio: 0,
      retiradas: 0,
      poupanca: 0,
      diariasVendidas: 0,
      diariaMedia: 0,
    };
  const resumoAnterior = resumosMensais.find((r) => r.mes === mudarMes(mes, -1));

  const cartaoHoje = useMemo(() => calcularCartaoHoje(quartos, reservas), [quartos, reservas]);
  const alertas = useMemo(() => calcularAlertas(quartos, reservas), [quartos, reservas]);
  const ocupacaoPorQuarto = useMemo(() => calcularOcupacaoPorQuarto(quartos, reservas, mes), [quartos, reservas, mes]);
  const ranking = useMemo(
    () => rankingQuartosNoAno(quartos, reservas, Number(mes.slice(0, 4))),
    [quartos, reservas, mes]
  );
  const previsao = useMemo(() => calcularPrevisaoOcupacao(quartos, reservas), [quartos, reservas]);

  const historicoQuartoExpandido = useMemo(() => {
    if (!quartoExpandido) return [];
    const meses: string[] = [];
    for (let i = 5; i >= 0; i--) meses.push(mudarMes(mes, -i));
    return meses.map((m) => {
      const linha = calcularOcupacaoPorQuarto(quartos, reservas, m).find((l) => l.quarto.id === quartoExpandido);
      return { mes: m, linha };
    });
  }, [quartoExpandido, mes, quartos, reservas]);

  const lancamentosDoMes = useMemo(() => lancamentos.filter((l) => l.data.slice(0, 7) === mes), [lancamentos, mes]);
  const lancamentosDoAno = useMemo(
    () => lancamentos.filter((l) => l.data.slice(0, 4) === mes.slice(0, 4)),
    [lancamentos, mes]
  );
  const canalDoMes = useMemo(() => calcularReceitaPorCanal(lancamentosDoMes), [lancamentosDoMes]);
  const canalDoAno = useMemo(() => calcularReceitaPorCanal(lancamentosDoAno), [lancamentosDoAno]);
  const maioresDespesas = useMemo(() => calcularMaioresDespesas(lancamentosDoMes), [lancamentosDoMes]);
  const maiorDespesa = maioresDespesas[0]?.valor || 1;

  if (carregando) {
    return (
      <div className="p-4 md:p-6 max-w-3xl mx-auto">
        <p className="text-sm text-ink-light/60">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto pb-24">
      <h1 className="titulo-secao text-2xl text-olive mb-4">Painel</h1>

      <div className="flex items-center justify-between mb-4 bg-card-light rounded-xl p-2">
        <button onClick={() => setMes((m) => mudarMes(m, -1))} className="px-3 py-1 text-ink-light/60">
          ‹
        </button>
        <span className="font-medium text-ink-light">{rotuloMesPorExtenso(mes)}</span>
        <button onClick={() => setMes((m) => mudarMes(m, 1))} className="px-3 py-1 text-ink-light/60">
          ›
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-gold/15 rounded-xl p-3 col-span-2">
          <p className="text-xs text-ink-light/50">Lucro</p>
          <p className="numeros text-2xl text-olive">{formatarMoeda(resumoMes.lucro)}</p>
          {resumoAnterior && <Variacao pct={variacaoPct(resumoMes.lucro, resumoAnterior.lucro)} />}
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Faturamento</p>
          <p className="numeros text-lg text-status-ocupado">{formatarMoeda(resumoMes.faturamento)}</p>
          {resumoAnterior && <Variacao pct={variacaoPct(resumoMes.faturamento, resumoAnterior.faturamento)} />}
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Despesas</p>
          <p className="numeros text-lg text-status-checkout">{formatarMoeda(resumoMes.despesas)}</p>
          {resumoAnterior && <Variacao pct={variacaoPct(resumoMes.despesas, resumoAnterior.despesas)} />}
        </div>
        <div className="bg-card-light rounded-xl p-3 col-span-2">
          <p className="text-xs text-ink-light/50">Margem</p>
          <p className="numeros text-lg text-ink-light">{resumoMes.margem.toFixed(1)}%</p>
          {resumoAnterior && <Variacao pct={variacaoPct(resumoMes.margem, resumoAnterior.margem)} />}
        </div>
      </div>

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-2">Hoje</p>
        <div className="grid grid-cols-2 gap-2 text-xs mb-2">
          <div>
            <p className="text-ink-light/50">Check-ins ({cartaoHoje.checkins.length})</p>
            {cartaoHoje.checkins.map((r) => (
              <p key={r.id}>{r.hospede_nome}</p>
            ))}
          </div>
          <div>
            <p className="text-ink-light/50">Check-outs ({cartaoHoje.checkouts.length})</p>
            {cartaoHoje.checkouts.map((r) => (
              <p key={r.id}>{r.hospede_nome}</p>
            ))}
          </div>
        </div>
        <p className="text-xs text-ink-light/60">
          {cartaoHoje.quartosOcupados.length} ocupado(s) · {cartaoHoje.quartosLivres.length} livre(s)
        </p>
      </div>

      {(alertas.checkinsAmanha.length > 0 ||
        alertas.pagamentosPendentes.length > 0 ||
        alertas.quartosSemReserva.length > 0 ||
        alertas.aluguelAtrasado.length > 0) && (
        <div className="bg-status-checkin/10 rounded-xl p-4 mb-4 text-xs text-ink-light space-y-1.5">
          <p className="font-medium text-olive mb-1">Alertas</p>
          {alertas.checkinsAmanha.map((r) => (
            <p key={r.id}>🛎️ Check-in amanhã: {r.hospede_nome}</p>
          ))}
          {alertas.pagamentosPendentes.map((r) => (
            <p key={r.id}>
              💰 Pagamento pendente: {r.hospede_nome} (check-in {formatarDataBR(r.checkin)})
            </p>
          ))}
          {alertas.quartosSemReserva.map((q) => (
            <p key={q.id}>🛏️ {q.nome} sem reserva nos próximos 7 dias</p>
          ))}
          {alertas.aluguelAtrasado.map((r) => (
            <p key={r.id}>⚠️ Aluguel atrasado: {r.hospede_nome}</p>
          ))}
        </div>
      )}

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-2">Ocupação por quarto no mês</p>
        <div className="grid gap-1">
          {ocupacaoPorQuarto.map((linha) => (
            <div key={linha.quarto.id} className="border-b border-black/5 py-1.5">
              <button
                onClick={() => setQuartoExpandido(quartoExpandido === linha.quarto.id ? null : linha.quarto.id)}
                className="w-full text-left text-xs"
              >
                <div className="flex items-center justify-between">
                  <span>{linha.quarto.nome}</span>
                  <span className="numeros">{linha.ocupacaoPct.toFixed(0)}% ocupado</span>
                </div>
                <div className="flex items-center justify-between text-ink-light/50">
                  <span>
                    {linha.noitesOcupadas}/{linha.diasDoMes} noites · {linha.numReservas} reserva(s)
                  </span>
                  <span className="numeros">
                    {formatarMoeda(linha.faturamentoMes)} · diária {formatarMoeda(linha.diariaMedia)}
                  </span>
                </div>
              </button>

              {quartoExpandido === linha.quarto.id && (
                <div className="mt-2 mb-1 pl-2 border-l-2 border-gold/40 space-y-0.5">
                  <p className="text-xs text-ink-light/50 mb-1">Últimos 6 meses:</p>
                  {historicoQuartoExpandido.map(({ mes: m, linha: l }) => (
                    <div key={m} className="flex items-center justify-between text-xs">
                      <span>{rotuloMesPorExtenso(m)}</span>
                      <span className="numeros text-ink-light/60">
                        {l ? `${l.ocupacaoPct.toFixed(0)}% · ${formatarMoeda(l.faturamentoMes)}` : "-"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-2">Ranking do ano</p>
        <div className="grid gap-1 text-xs">
          {ranking.slice(0, 8).map((r, i) => (
            <div key={r.quarto.id} className="flex items-center justify-between">
              <span>
                {i + 1}º {r.quarto.nome}
              </span>
              <span className="numeros text-ink-light/60">{r.vezes} reserva(s)</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-3">Receita por canal — mês</p>
        <Donut
          fatias={canalDoMes.map((c) => ({ rotulo: c.canal, valor: c.valor, cor: CORES_CANAL[c.canal] || "#9A9A8E" }))}
        />
      </div>

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-3">Receita por canal — ano</p>
        <Donut
          fatias={canalDoAno.map((c) => ({ rotulo: c.canal, valor: c.valor, cor: CORES_CANAL[c.canal] || "#9A9A8E" }))}
        />
      </div>

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-3">Evolução mensal (lucro)</p>
        {resumosMensais.map((r) => (
          <BarraValor
            key={r.mes}
            rotulo={rotuloMesPorExtenso(r.mes)}
            valor={r.lucro}
            maximo={Math.max(...resumosMensais.map((x) => x.lucro), 1)}
            cor="#D9902F"
          />
        ))}
      </div>

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-3">Maiores despesas do mês</p>
        {maioresDespesas.length === 0 ? (
          <p className="text-xs text-ink-light/50">Sem despesas neste mês.</p>
        ) : (
          maioresDespesas.map((d) => (
            <BarraValor key={d.categoria} rotulo={d.categoria} valor={d.valor} maximo={maiorDespesa} cor="#B5653A" />
          ))
        )}
      </div>

      <div className="bg-card-light rounded-xl p-4 mb-4">
        <p className="font-medium text-olive mb-2">Previsão</p>
        <p className="text-xs text-ink-light/60 mb-2">
          Ocupação já reservada nos próximos 28 dias: <strong>{previsao.ocupacao28dias.toFixed(0)}%</strong>
        </p>
        <p className="text-xs text-ink-light/50 mb-1">Receita já reservada (próximos meses):</p>
        {previsao.receitaPorMes.length === 0 ? (
          <p className="text-xs text-ink-light/50">Nenhuma reserva futura ainda.</p>
        ) : (
          previsao.receitaPorMes.map((r) => (
            <div key={r.mes} className="flex items-center justify-between text-xs mb-1">
              <span>{rotuloMesPorExtenso(r.mes)}</span>
              <span className="numeros">{formatarMoeda(r.valor)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
