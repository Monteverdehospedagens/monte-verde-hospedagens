import { useState, type FormEvent } from "react";
import {
  CANAIS_ENTRADA,
  CATEGORIAS_SAIDA,
  classificarLancamento,
  type TipoLancamento,
} from "../../lib/classificacaoFinanceira";
import { atualizarLancamento, criarLancamento, excluirLancamento, type Lancamento } from "../../lib/financeiro";
import { hojeISO } from "../../lib/datas";

const ROTULOS_TIPO: Record<TipoLancamento, string> = {
  entrada: "Entrada avulsa",
  saida: "Saída",
  retirada_socio: "Retirada de sócio",
  poupanca: "Poupança",
};

interface Props {
  tipoInicial: TipoLancamento;
  lancamento?: Lancamento;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export default function LancamentoForm({ tipoInicial, lancamento, aoFechar, aoSalvar }: Props) {
  const tipo = lancamento?.tipo || tipoInicial;
  const [data, setData] = useState(lancamento?.data || hojeISO());
  const [descricao, setDescricao] = useState(lancamento?.descricao || "");
  const [valor, setValor] = useState(lancamento?.valor?.toString() || "");
  const [categoria, setCategoria] = useState(lancamento?.categoria || "");
  const [canal, setCanal] = useState(lancamento?.canal || "");
  const [sugestaoAplicada, setSugestaoAplicada] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const ehEdicaoDeReserva = !!lancamento?.reserva_id;

  function aoMudarDescricao(valor: string) {
    setDescricao(valor);
    if (!sugestaoAplicada && valor.trim().length > 3 && (tipo === "saida" || tipo === "entrada")) {
      const sugestao = classificarLancamento(valor, tipo === "saida" ? "saida" : "entrada");
      if (tipo === "saida") setCategoria(sugestao.categoria || "");
      else setCanal(sugestao.canal || "");
    }
  }

  async function aoSubmeter(e: FormEvent) {
    e.preventDefault();
    setErro("");
    const valorNum = Number(valor.replace(",", "."));
    if (!descricao.trim()) return setErro("Escreva uma descrição.");
    if (!valorNum || valorNum <= 0) return setErro("Informe um valor maior que zero.");

    setSalvando(true);
    try {
      const dados = {
        data,
        descricao: descricao.trim(),
        valor: valorNum,
        tipo,
        categoria: tipo === "saida" || tipo === "retirada_socio" || tipo === "poupanca" ? categoria || null : null,
        canal: tipo === "entrada" ? canal || null : null,
      };
      if (lancamento) {
        await atualizarLancamento(lancamento.id, dados);
      } else {
        await criarLancamento(dados);
      }
      aoSalvar();
      aoFechar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  async function aoExcluir() {
    if (!lancamento) return;
    if (!confirm("Excluir este lançamento?")) return;
    setSalvando(true);
    try {
      await excluirLancamento(lancamento.id);
      aoSalvar();
      aoFechar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível excluir.");
      setSalvando(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50 p-0 md:p-4">
      <div className="bg-bg w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="titulo-secao text-lg text-olive">{ROTULOS_TIPO[tipo]}</h2>
          <button onClick={aoFechar} className="text-ink-light/50 text-sm">
            Fechar
          </button>
        </div>

        {ehEdicaoDeReserva && (
          <p className="text-xs bg-status-checkin/10 text-status-checkin rounded-lg p-2 mb-3">
            Este lançamento veio de uma reserva. Para mudar o valor, edite o pagamento na própria reserva.
          </p>
        )}

        <form onSubmit={aoSubmeter} className="space-y-3">
          <div>
            <label className="text-xs text-ink-light/60">Data</label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              disabled={ehEdicaoDeReserva}
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm disabled:opacity-50"
              required
            />
          </div>

          <div>
            <label className="text-xs text-ink-light/60">Descrição</label>
            <input
              type="text"
              value={descricao}
              onChange={(e) => aoMudarDescricao(e.target.value)}
              disabled={ehEdicaoDeReserva}
              placeholder="Ex.: Almoço, material de limpeza..."
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm disabled:opacity-50"
              required
            />
          </div>

          <div>
            <label className="text-xs text-ink-light/60">Valor (R$)</label>
            <input
              type="text"
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              disabled={ehEdicaoDeReserva}
              placeholder="0,00"
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm disabled:opacity-50"
              required
            />
          </div>

          {tipo === "saida" && !ehEdicaoDeReserva && (
            <div>
              <label className="text-xs text-ink-light/60">Categoria (sugerida automaticamente)</label>
              <select
                value={categoria}
                onChange={(e) => {
                  setCategoria(e.target.value);
                  setSugestaoAplicada(true);
                }}
                className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
              >
                <option value="">Selecione...</option>
                {CATEGORIAS_SAIDA.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {tipo === "entrada" && !ehEdicaoDeReserva && (
            <div>
              <label className="text-xs text-ink-light/60">Canal (sugerido automaticamente)</label>
              <select
                value={canal}
                onChange={(e) => {
                  setCanal(e.target.value);
                  setSugestaoAplicada(true);
                }}
                className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
              >
                <option value="">Selecione...</option>
                {CANAIS_ENTRADA.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {erro && <p className="text-xs text-red-600">{erro}</p>}

          <div className="flex gap-2 pt-2">
            {lancamento && !ehEdicaoDeReserva && (
              <button
                type="button"
                onClick={aoExcluir}
                disabled={salvando}
                className="rounded-lg px-4 py-2 text-sm text-status-checkout border border-status-checkout/30"
              >
                Excluir
              </button>
            )}
            {!ehEdicaoDeReserva && (
              <button
                type="submit"
                disabled={salvando}
                className="flex-1 bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
              >
                {salvando ? "Salvando..." : "Salvar"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
