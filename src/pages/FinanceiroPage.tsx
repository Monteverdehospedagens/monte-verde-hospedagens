import { useEffect, useMemo, useState } from "react";
import LancamentoForm from "../components/financeiro/LancamentoForm";
import ImportarCSV from "../components/financeiro/ImportarCSV";
import { formatarDataBR, formatarMoeda, hojeISO } from "../lib/datas";
import { calcularResumoMes, listarLancamentosDoMes, type Lancamento } from "../lib/financeiro";
import type { TipoLancamento } from "../lib/classificacaoFinanceira";
import { supabase } from "../lib/supabase";

const NOMES_MES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function rotuloMes(mesISO: string): string {
  const [ano, mes] = mesISO.split("-").map(Number);
  return `${NOMES_MES[mes - 1]} de ${ano}`;
}

function mudarMes(mesISO: string, delta: number): string {
  const [ano, mes] = mesISO.split("-").map(Number);
  const data = new Date(ano, mes - 1 + delta, 1);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
}

export default function FinanceiroPage() {
  const [mes, setMes] = useState(() => hojeISO().slice(0, 7));
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [formAberto, setFormAberto] = useState<{ tipo: TipoLancamento; lancamento?: Lancamento } | null>(null);
  const [importarAberto, setImportarAberto] = useState(false);

  async function carregar() {
    setCarregando(true);
    try {
      setLancamentos(await listarLancamentosDoMes(mes));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    const canal = supabase
      .channel("lancamentos-mudancas")
      .on("postgres_changes", { event: "*", schema: "public", table: "lancamentos" }, () => carregar())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mes]);

  const resumo = useMemo(() => calcularResumoMes(lancamentos), [lancamentos]);

  const linhas = useMemo(() => {
    let saldo = 0;
    return lancamentos.map((l) => {
      const ehSaida = l.tipo === "saida" || l.tipo === "retirada_socio" || l.tipo === "poupanca";
      saldo += ehSaida ? -l.valor : l.valor;
      return { ...l, ehSaida, saldoCorrido: saldo };
    });
  }, [lancamentos]);

  const sugestaoPorParte = resumo.lucro > 0 ? resumo.lucro / 3 : 0;

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto pb-24">
      <h1 className="titulo-secao text-2xl text-olive mb-4">Financeiro</h1>

      <div className="flex items-center justify-between mb-4 bg-card-light rounded-xl p-2">
        <button onClick={() => setMes((m) => mudarMes(m, -1))} className="px-3 py-1 text-ink-light/60">
          ‹
        </button>
        <span className="font-medium text-ink-light">{rotuloMes(mes)}</span>
        <button onClick={() => setMes((m) => mudarMes(m, 1))} className="px-3 py-1 text-ink-light/60">
          ›
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Faturamento</p>
          <p className="numeros text-lg text-status-ocupado">{formatarMoeda(resumo.faturamento)}</p>
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Despesas</p>
          <p className="numeros text-lg text-status-checkout">{formatarMoeda(resumo.despesas)}</p>
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Lucro</p>
          <p className="numeros text-lg text-olive">{formatarMoeda(resumo.lucro)}</p>
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Margem</p>
          <p className="numeros text-lg text-ink-light">{resumo.margem.toFixed(1)}%</p>
        </div>
      </div>

      {resumo.lucro > 0 && (
        <div className="bg-gold/10 rounded-xl p-3 mb-4 text-xs text-ink-light">
          <p className="font-medium mb-1">Sugestão de divisão do lucro (3 partes iguais)</p>
          <p>
            {formatarMoeda(sugestaoPorParte)} para cada sócio + {formatarMoeda(sugestaoPorParte)} para a poupança.
          </p>
          <p className="text-ink-light/50 mt-1">
            Já retirado este mês: {formatarMoeda(resumo.retiradas)} · Já na poupança: {formatarMoeda(resumo.poupanca)}
          </p>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto mb-4 -mx-1 px-1">
        <button
          onClick={() => setFormAberto({ tipo: "saida" })}
          className="shrink-0 text-xs rounded-full px-3 py-1.5 bg-status-checkout/10 text-status-checkout"
        >
          + Saída
        </button>
        <button
          onClick={() => setFormAberto({ tipo: "entrada" })}
          className="shrink-0 text-xs rounded-full px-3 py-1.5 bg-status-ocupado/10 text-status-ocupado"
        >
          + Entrada avulsa
        </button>
        <button
          onClick={() => setFormAberto({ tipo: "retirada_socio" })}
          className="shrink-0 text-xs rounded-full px-3 py-1.5 bg-black/5 text-ink-light/60"
        >
          + Retirada
        </button>
        <button
          onClick={() => setFormAberto({ tipo: "poupanca" })}
          className="shrink-0 text-xs rounded-full px-3 py-1.5 bg-black/5 text-ink-light/60"
        >
          + Poupança
        </button>
        <button
          onClick={() => setImportarAberto(true)}
          className="shrink-0 text-xs rounded-full px-3 py-1.5 bg-olive/10 text-olive"
        >
          Importar planilha (CSV)
        </button>
      </div>

      {carregando ? (
        <p className="text-sm text-ink-light/60">Carregando...</p>
      ) : linhas.length === 0 ? (
        <p className="text-sm text-ink-light/50">Nenhum lançamento neste mês.</p>
      ) : (
        <div className="grid gap-1.5">
          {linhas.map((l) => (
            <button
              key={l.id}
              onClick={() => setFormAberto({ tipo: l.tipo, lancamento: l })}
              className="text-left bg-card-light rounded-xl p-3 border border-black/5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-ink-light">{l.descricao}</p>
                <span className={`numeros text-sm ${l.ehSaida ? "text-status-checkout" : "text-status-ocupado"}`}>
                  {l.ehSaida ? "-" : "+"}
                  {formatarMoeda(l.valor)}
                </span>
              </div>
              <div className="flex items-center justify-between mt-0.5">
                <span className="text-xs text-ink-light/50">
                  {formatarDataBR(l.data)} · {l.categoria || l.canal || l.tipo}
                  {l.origem === "planilha" ? " · importado" : ""}
                </span>
                <span className="text-xs text-ink-light/40">saldo {formatarMoeda(l.saldoCorrido)}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {formAberto && (
        <LancamentoForm
          tipoInicial={formAberto.tipo}
          lancamento={formAberto.lancamento}
          aoFechar={() => setFormAberto(null)}
          aoSalvar={carregar}
        />
      )}

      {importarAberto && (
        <ImportarCSV aoFechar={() => setImportarAberto(false)} aoImportar={carregar} />
      )}
    </div>
  );
}
