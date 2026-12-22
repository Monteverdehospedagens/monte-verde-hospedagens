import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BarraValor from "../components/indicadores/BarraValor";
import Donut from "../components/indicadores/Donut";
import GraficoMensal from "../components/indicadores/GraficoMensal";
import { formatarMoeda } from "../lib/datas";
import { listarLancamentosPlanilhaEntrada, listarTodosLancamentos, type Lancamento } from "../lib/financeiro";
import { montarFrequencia } from "../lib/frequenciaHospedes";
import {
  agruparPorMes,
  calcularMaioresDespesas,
  calcularPrevisao2027,
  calcularReceitaPorCanal,
  gerarResumoMensal,
  hospedesAtendidosNoPeriodo,
  mesesFechados,
  melhorEPiorMes,
  rotuloMesPorExtenso,
  somarResumos,
} from "../lib/indicadores";
import { listarHospedes, type Hospede } from "../lib/hospedes";
import { listarReservas, type Reserva } from "../lib/reservas";

const CORES_CANAL: Record<string, string> = {
  Airbnb: "#D9902F",
  Kitnete: "#7E9C6E",
  "Diária direta": "#6B7048",
  "Mensal/semanal": "#B5653A",
  "Outras receitas": "#9A9A8E",
};

function proximoMes(mesISO: string): string {
  const [ano, mes] = mesISO.split("-").map(Number);
  const d = new Date(ano, mes, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function IndicadoresPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [lancPlanilha, setLancPlanilha] = useState<Lancamento[]>([]);
  const [hospedes, setHospedes] = useState<Hospede[]>([]);
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [ipca, setIpca] = useState(5);

  const emApresentacao = searchParams.get("apresentacao") === "1";

  useEffect(() => {
    (async () => {
      try {
        const [l, lp, h, r] = await Promise.all([
          listarTodosLancamentos(),
          listarLancamentosPlanilhaEntrada(),
          listarHospedes(),
          listarReservas(),
        ]);
        setLancamentos(l);
        setLancPlanilha(lp);
        setHospedes(h);
        setReservas(r);
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  const resumosMensais = useMemo(() => agruparPorMes(lancamentos), [lancamentos]);
  const fechados = useMemo(() => mesesFechados(resumosMensais), [resumosMensais]);
  const soma = useMemo(() => somarResumos(fechados), [fechados]);
  const { melhor, pior } = useMemo(() => melhorEPiorMes(fechados), [fechados]);
  const melhorFaturamento = useMemo(
    () => (fechados.length ? fechados.reduce((a, b) => (b.faturamento > a.faturamento ? b : a)) : null),
    [fechados]
  );

  const lancamentosFechados = useMemo(() => {
    if (fechados.length === 0) return [];
    const inicio = `${fechados[0].mes}-01`;
    const fim = `${proximoMes(fechados[fechados.length - 1].mes)}-01`;
    return lancamentos.filter((l) => l.data >= inicio && l.data < fim);
  }, [lancamentos, fechados]);

  const canalGeral = useMemo(() => calcularReceitaPorCanal(lancamentosFechados), [lancamentosFechados]);
  const despesasGerais = useMemo(() => calcularMaioresDespesas(lancamentosFechados, 7), [lancamentosFechados]);
  const previsao = useMemo(() => calcularPrevisao2027(fechados, ipca / 100), [fechados, ipca]);
  const frequencia = useMemo(() => montarFrequencia(hospedes, reservas, lancPlanilha), [hospedes, reservas, lancPlanilha]);

  const poupancaAcumuladaPorMes = useMemo(() => {
    let acumulado = 0;
    return fechados.map((r) => {
      acumulado += r.poupanca;
      return { mes: r.mes, acumulado };
    });
  }, [fechados]);

  const mediaPontoEquilibrio = fechados.length > 0 ? soma.pontoEquilibrio / fechados.length : 0;
  const poupancaCobreDias =
    soma.despesas > 0 ? (soma.poupanca / (soma.despesas / Math.max(1, fechados.length))) * 30 : 0;

  function alternarApresentacao() {
    if (emApresentacao) {
      setSearchParams({});
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      setSearchParams({ apresentacao: "1" });
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  if (carregando) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <p className="text-sm text-ink-light/60">Carregando...</p>
      </div>
    );
  }

  if (fechados.length === 0) {
    return (
      <div className="p-6 max-w-3xl mx-auto">
        <p className="text-sm text-ink-light/60">
          Ainda não há um mês fechado para mostrar indicadores. Assim que o mês atual virar, os números aparecem
          aqui.
        </p>
      </div>
    );
  }

  return (
    <div className={`p-4 md:p-8 mx-auto pb-24 ${emApresentacao ? "max-w-4xl" : "max-w-3xl"}`}>
      {/* 1. Topo */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <h1 className="titulo-secao text-2xl text-olive">
          Resultados de {rotuloMesPorExtenso(fechados[0].mes)} a {rotuloMesPorExtenso(fechados[fechados.length - 1].mes).split(" de ")[0]} de{" "}
          {fechados[fechados.length - 1].mes.slice(0, 4)}
        </h1>
        <button
          onClick={alternarApresentacao}
          className="bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
        >
          {emApresentacao ? "Sair da apresentação" : "Modo apresentação"}
        </button>
      </div>

      {/* 2. Quatro números */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-card-light rounded-xl p-4">
          <p className="text-xs text-ink-light/50">Faturamento</p>
          <p className="numeros text-xl text-status-ocupado">{formatarMoeda(soma.faturamento)}</p>
          <p className="text-[11px] text-ink-light/40">média {formatarMoeda(soma.faturamento / fechados.length)}/mês</p>
        </div>
        <div className="bg-card-light rounded-xl p-4">
          <p className="text-xs text-ink-light/50">Despesas</p>
          <p className="numeros text-xl text-status-checkout">{formatarMoeda(soma.despesas)}</p>
          <p className="text-[11px] text-ink-light/40">média {formatarMoeda(soma.despesas / fechados.length)}/mês</p>
        </div>
        <div className="bg-gold/15 rounded-xl p-4">
          <p className="text-xs text-ink-light/50">Lucro</p>
          <p className="numeros text-xl text-olive">{formatarMoeda(soma.lucro)}</p>
          <p className="text-[11px] text-ink-light/40">média {formatarMoeda(soma.lucro / fechados.length)}/mês</p>
        </div>
        <div className="bg-card-light rounded-xl p-4">
          <p className="text-xs text-ink-light/50">Margem de lucro</p>
          <p className="numeros text-xl text-ink-light">{soma.margem.toFixed(1)}%</p>
        </div>
      </div>

      {/* 3. Divisão do lucro */}
      <div className="bg-card-light rounded-xl p-4 mb-6">
        <p className="font-medium text-olive mb-3">Divisão do lucro</p>
        <div className="grid grid-cols-2 gap-3 text-sm mb-3">
          <p>
            Parte dos sócios: <strong>{formatarMoeda(soma.retiradas)}</strong>
          </p>
          <p>
            Poupança acumulada: <strong>{formatarMoeda(soma.poupanca)}</strong>
          </p>
        </div>
        <p className="text-xs text-ink-light/60 mb-3">
          A poupança cobre cerca de <strong>{poupancaCobreDias.toFixed(0)} dias</strong> de despesas.
        </p>
        <p className="text-xs text-ink-light/50 mb-1">Poupança acumulada mês a mês:</p>
        {poupancaAcumuladaPorMes.map((p) => (
          <BarraValor
            key={p.mes}
            rotulo={rotuloMesPorExtenso(p.mes)}
            valor={p.acumulado}
            maximo={soma.poupanca || 1}
            cor="#7E9C6E"
          />
        ))}
      </div>

      {/* 4. Faturamento, despesas e lucro */}
      <div className="bg-card-light rounded-xl p-4 mb-6">
        <p className="font-medium text-olive mb-3">Faturamento, despesas e lucro</p>
        <GraficoMensal
          dados={fechados.map((r) => ({
            rotulo: rotuloMesPorExtenso(r.mes).slice(0, 3),
            barra1: r.faturamento,
            barra2: r.despesas,
            linha: r.lucro,
          }))}
          corBarra1="#7E9C6E"
          corBarra2="#B5653A"
          corLinha="#D9902F"
          formatar={formatarMoeda}
        />
        <div className="grid grid-cols-2 gap-2 text-xs mt-3 text-ink-light/70">
          <p>Melhor mês: {melhor ? `${rotuloMesPorExtenso(melhor.mes)} (${formatarMoeda(melhor.lucro)})` : "-"}</p>
          <p>Mês mais fraco: {pior ? `${rotuloMesPorExtenso(pior.mes)} (${formatarMoeda(pior.lucro)})` : "-"}</p>
          <p>
            Maior faturamento:{" "}
            {melhorFaturamento ? `${rotuloMesPorExtenso(melhorFaturamento.mes)} (${formatarMoeda(melhorFaturamento.faturamento)})` : "-"}
          </p>
          <p>Diárias vendidas no período: {soma.diariasVendidas}</p>
        </div>
      </div>

      {/* 5. Ponto de equilíbrio */}
      <div className="bg-card-light rounded-xl p-4 mb-6">
        <p className="font-medium text-olive mb-3">Ponto de equilíbrio</p>
        <div className="grid grid-cols-2 gap-2 text-xs mb-3">
          <p>
            Total do período: <strong>{formatarMoeda(soma.pontoEquilibrio)}</strong>
          </p>
          <p>
            Média por mês: <strong>{formatarMoeda(mediaPontoEquilibrio)}</strong>
          </p>
          <p>
            Faturamento acima do equilíbrio: <strong>{formatarMoeda(soma.faturamento - soma.pontoEquilibrio)}</strong>
          </p>
          <p>
            Custos fixos: <strong>{formatarMoeda(soma.custosFixos)}</strong>
          </p>
        </div>
        <GraficoMensal
          dados={fechados.map((r) => ({ rotulo: rotuloMesPorExtenso(r.mes).slice(0, 3), barra1: r.faturamento }))}
          corBarra1="#7E9C6E"
          referenciaHorizontal={mediaPontoEquilibrio}
          formatar={formatarMoeda}
        />
        <p className="text-[11px] text-ink-light/40 mt-1">
          A linha tracejada marca a média do ponto de equilíbrio mensal.
        </p>
      </div>

      {/* 6. Tabela resumo mês a mês */}
      <div className="bg-card-light rounded-xl p-4 mb-6 overflow-x-auto">
        <p className="font-medium text-olive mb-3">Resumo mês a mês</p>
        <table className="w-full text-xs min-w-[560px]">
          <thead>
            <tr className="text-ink-light/50 text-left">
              <th className="py-1 pr-2">Mês</th>
              <th className="py-1 pr-2">Faturamento</th>
              <th className="py-1 pr-2">Despesas</th>
              <th className="py-1 pr-2">Lucro</th>
              <th className="py-1 pr-2">Margem</th>
              <th className="py-1 pr-2">P. equilíbrio</th>
              <th className="py-1 pr-2">vs mês anterior</th>
            </tr>
          </thead>
          <tbody>
            {fechados.map((r, i) => {
              const anterior = fechados[i - 1];
              const variacao = anterior && anterior.lucro !== 0 ? ((r.lucro - anterior.lucro) / Math.abs(anterior.lucro)) * 100 : null;
              return (
                <tr key={r.mes} className="border-t border-black/5">
                  <td className="py-1.5 pr-2">
                    <a href={`#bloco-${r.mes}`} className="text-olive underline">
                      {rotuloMesPorExtenso(r.mes)}
                    </a>
                  </td>
                  <td className="py-1.5 pr-2 numeros">{formatarMoeda(r.faturamento)}</td>
                  <td className="py-1.5 pr-2 numeros">{formatarMoeda(r.despesas)}</td>
                  <td className="py-1.5 pr-2 numeros">{formatarMoeda(r.lucro)}</td>
                  <td className="py-1.5 pr-2 numeros">{r.margem.toFixed(1)}%</td>
                  <td className="py-1.5 pr-2 numeros">{formatarMoeda(r.pontoEquilibrio)}</td>
                  <td className={`py-1.5 pr-2 numeros ${variacao === null ? "" : variacao >= 0 ? "text-status-ocupado" : "text-status-checkout"}`}>
                    {variacao === null ? "-" : `${variacao >= 0 ? "▲" : "▼"} ${Math.abs(variacao).toFixed(0)}%`}
                  </td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-black/10 font-medium">
              <td className="py-1.5 pr-2">Total</td>
              <td className="py-1.5 pr-2 numeros">{formatarMoeda(soma.faturamento)}</td>
              <td className="py-1.5 pr-2 numeros">{formatarMoeda(soma.despesas)}</td>
              <td className="py-1.5 pr-2 numeros">{formatarMoeda(soma.lucro)}</td>
              <td className="py-1.5 pr-2 numeros">{soma.margem.toFixed(1)}%</td>
              <td className="py-1.5 pr-2 numeros">{formatarMoeda(soma.pontoEquilibrio)}</td>
              <td className="py-1.5 pr-2">-</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 7. Canais e maiores despesas */}
      <div className="bg-card-light rounded-xl p-4 mb-6">
        <p className="font-medium text-olive mb-3">De onde vem o faturamento</p>
        <Donut fatias={canalGeral.map((c) => ({ rotulo: c.canal, valor: c.valor, cor: CORES_CANAL[c.canal] || "#9A9A8E" }))} />
      </div>
      <div className="bg-card-light rounded-xl p-4 mb-6">
        <p className="font-medium text-olive mb-3">Maiores despesas (top 7)</p>
        {despesasGerais.map((d) => (
          <BarraValor key={d.categoria} rotulo={d.categoria} valor={d.valor} maximo={despesasGerais[0]?.valor || 1} cor="#B5653A" />
        ))}
      </div>

      {/* 8. Barra de atalhos */}
      <div className="sticky top-0 z-10 bg-bg-light/95 backdrop-blur py-2 mb-6 flex gap-1.5 overflow-x-auto -mx-4 px-4">
        {fechados.map((r) => (
          <a
            key={r.mes}
            href={`#bloco-${r.mes}`}
            className="shrink-0 text-xs rounded-full px-3 py-1.5 bg-black/5 text-ink-light/60"
          >
            {rotuloMesPorExtenso(r.mes).split(" de ")[0].slice(0, 3)}
          </a>
        ))}
        <a href="#previsao-2027" className="shrink-0 text-xs rounded-full px-3 py-1.5 bg-gold/20 text-olive-dark">
          Previsão 2027
        </a>
      </div>

      {/* 9. Um bloco por mês */}
      <div className="space-y-6 mb-8">
        {fechados.map((r, i) => {
          const anterior = fechados[i - 1];
          const variacao = anterior && anterior.lucro !== 0 ? ((r.lucro - anterior.lucro) / Math.abs(anterior.lucro)) * 100 : null;
          const inicioMes = `${r.mes}-01`;
          const fimMes = `${proximoMes(r.mes)}-01`;
          const lancDoMes = lancamentos.filter((l) => l.data >= inicioMes && l.data < fimMes);
          const canalDoMes = calcularReceitaPorCanal(lancDoMes);
          const despesasDoMes = calcularMaioresDespesas(lancDoMes, 5);
          const hospedesAtendidos = hospedesAtendidosNoPeriodo(frequencia, inicioMes, fimMes);
          const poupancaAteAqui = poupancaAcumuladaPorMes.find((p) => p.mes === r.mes)?.acumulado || 0;
          const paraCada100Despesas = r.faturamento > 0 ? (r.despesas / r.faturamento) * 100 : 0;
          const paraCada100Lucro = 100 - paraCada100Despesas;

          return (
            <div key={r.mes} id={`bloco-${r.mes}`} className="bg-card-light rounded-xl p-4 scroll-mt-20">
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium text-olive text-lg">{rotuloMesPorExtenso(r.mes)}</p>
                {variacao !== null && (
                  <span className={`text-xs ${variacao >= 0 ? "text-status-ocupado" : "text-status-checkout"}`}>
                    {variacao >= 0 ? "▲" : "▼"} {Math.abs(variacao).toFixed(0)}% vs mês anterior
                  </span>
                )}
              </div>
              <p className="numeros text-2xl text-olive mb-2">{formatarMoeda(r.lucro)}</p>

              <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <p>Faturamento: {formatarMoeda(r.faturamento)}</p>
                <p>Despesas: {formatarMoeda(r.despesas)}</p>
                <p>Sócios: {formatarMoeda(r.retiradas)}</p>
                <p>
                  Poupança do mês: {formatarMoeda(r.poupanca)} (acumulado {formatarMoeda(poupancaAteAqui)})
                </p>
              </div>

              <p className="text-xs text-ink-light/50 mb-1">Para onde foi cada R$ 100 faturado:</p>
              <div className="h-3 rounded-full overflow-hidden flex mb-3">
                <div className="bg-status-checkout h-full" style={{ width: `${paraCada100Despesas}%` }} />
                <div className="bg-status-ocupado h-full" style={{ width: `${paraCada100Lucro}%` }} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs mb-3 text-ink-light/70">
                <p>Ponto de equilíbrio: {formatarMoeda(r.pontoEquilibrio)}</p>
                <p>Diárias vendidas: {r.diariasVendidas}</p>
                <p>Diária média: {formatarMoeda(r.diariaMedia)}</p>
                <p>Hóspedes atendidos: {hospedesAtendidos}</p>
                <p>Gasto médio por hóspede: {formatarMoeda(hospedesAtendidos > 0 ? r.faturamento / hospedesAtendidos : 0)}</p>
              </div>

              {canalDoMes.length > 0 && (
                <p className="text-xs text-ink-light/60 mb-1">
                  Canais: {canalDoMes.slice(0, 3).map((c) => `${c.canal} (${c.pct.toFixed(0)}%)`).join(", ")}
                </p>
              )}
              {despesasDoMes.length > 0 && (
                <p className="text-xs text-ink-light/60 mb-3">
                  5 maiores despesas: {despesasDoMes.map((d) => d.categoria).join(", ")}
                </p>
              )}

              <p className="text-sm text-ink-light/80 italic">
                {gerarResumoMensal(r, formatarMoeda, canalDoMes, despesasDoMes)}
              </p>
            </div>
          );
        })}
      </div>

      {/* 10. Previsão 2027 */}
      <div id="previsao-2027" className="bg-card-light rounded-xl p-4 mb-6 scroll-mt-20">
        <p className="font-medium text-olive mb-3">Previsão para 2027</p>
        <div className="flex items-center gap-2 mb-4 text-sm">
          <label htmlFor="ipca">IPCA previsto (Boletim Focus):</label>
          <input
            id="ipca"
            type="number"
            step="0.1"
            value={ipca}
            onChange={(e) => setIpca(Number(e.target.value))}
            className="w-20 rounded-lg border border-black/10 px-2 py-1 text-sm"
          />
          <span>%</span>
        </div>

        <div className="grid gap-3">
          {previsao.cenarios.map((c) => (
            <div
              key={c.nome}
              className={`rounded-xl p-3 border ${c.nome === "Realista" ? "border-gold bg-gold/10" : "border-black/5"}`}
            >
              <p className="font-medium text-sm mb-1">{c.nome}</p>
              <div className="grid grid-cols-2 gap-1 text-xs">
                <p>Faturamento: {formatarMoeda(c.faturamento)}</p>
                <p>Despesas: {formatarMoeda(c.despesas)}</p>
                <p>Lucro: {formatarMoeda(c.lucro)}</p>
                <p>Margem: {c.margem.toFixed(1)}%</p>
                <p>Ponto de equilíbrio/mês: {formatarMoeda(c.pontoEquilibrio / 12)}</p>
                <p className={c.variacaoLucroPct >= 0 ? "text-status-ocupado" : "text-status-checkout"}>
                  {c.variacaoLucroPct >= 0 ? "▲" : "▼"} {Math.abs(c.variacaoLucroPct).toFixed(0)}% de lucro vs ano atual
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
