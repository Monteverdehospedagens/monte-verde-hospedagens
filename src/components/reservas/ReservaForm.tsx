import { useEffect, useMemo, useState, type FormEvent } from "react";
import { calcularValorReserva } from "../../lib/calculoReserva";
import { formatarMoeda, hojeISO, adicionarDias, formatarDataBR } from "../../lib/datas";
import {
  atualizarReserva,
  buscarReserva,
  cancelarReserva,
  confirmarPreReserva,
  criarReserva,
  fazerCheckin,
  fazerCheckout,
  linkWhatsApp,
  listarQuartos,
  marcarComoPago,
  notificarWhatsApp,
  quartoDisponivel,
  reservasNoPeriodo,
  sincronizarLancamentoReserva,
  type CanalReserva,
  type FormaPagamento,
  type Quarto,
  type Reserva,
} from "../../lib/reservas";

const CANAIS: CanalReserva[] = ["Direto", "Airbnb", "Booking", "Indicação", "Empresa/convênio", "Site"];
const FORMAS: FormaPagamento[] = ["Pix", "Dinheiro", "Cartão", "Transferência", "Repasse plataforma"];

interface Props {
  reservaId?: string;
  quartoIdInicial?: string;
  checkinInicial?: string;
  hospedeNomeInicial?: string;
  whatsappInicial?: string;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export default function ReservaForm({
  reservaId,
  quartoIdInicial,
  checkinInicial,
  hospedeNomeInicial,
  whatsappInicial,
  aoFechar,
  aoSalvar,
}: Props) {
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [quartos, setQuartos] = useState<Quarto[]>([]);
  const [ocupadas, setOcupadas] = useState<
    { id: string; quarto_id: string; checkin: string; checkout: string }[]
  >([]);
  const [reservaOriginal, setReservaOriginal] = useState<Reserva | null>(null);
  const [confirmacao, setConfirmacao] = useState<{
    whatsapp: string | null;
    mensagem: string;
    tipo?: "recusa";
  } | null>(null);

  const [quartoId, setQuartoId] = useState(quartoIdInicial || "");
  const [hospedeNome, setHospedeNome] = useState(hospedeNomeInicial || "");
  const [whatsapp, setWhatsapp] = useState(whatsappInicial || "");
  const [documento, setDocumento] = useState("");
  const [checkin, setCheckin] = useState(checkinInicial || hojeISO());
  const [checkout, setCheckout] = useState(adicionarDias(checkinInicial || hojeISO(), 1));
  const [numHospedes, setNumHospedes] = useState(1);
  const [canal, setCanal] = useState<CanalReserva>("Direto");
  const [comissaoPct, setComissaoPct] = useState(0);
  const [desconto, setDesconto] = useState(0);
  const [cobraLimpeza, setCobraLimpeza] = useState(false);
  const [ajusteManual, setAjusteManual] = useState(false);
  const [valorAjustado, setValorAjustado] = useState(0);
  const [pagamento, setPagamento] = useState<"pendente" | "sinal" | "pago">("pendente");
  const [valorPago, setValorPago] = useState(0);
  const [forma, setForma] = useState<FormaPagamento>("Pix");
  const [obs, setObs] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const listaQuartos = await listarQuartos();
        setQuartos(listaQuartos);
        if (reservaId) {
          const r = await buscarReserva(reservaId);
          if (r) {
            setReservaOriginal(r);
            setQuartoId(r.quarto_id);
            setHospedeNome(r.hospede_nome);
            setWhatsapp(r.whatsapp || "");
            setDocumento(r.documento || "");
            setCheckin(r.checkin);
            setCheckout(r.checkout);
            setNumHospedes(r.num_hospedes);
            setCanal(r.canal);
            setComissaoPct(r.comissao_pct);
            setDesconto(r.desconto);
            setCobraLimpeza(r.cobra_limpeza);
            setAjusteManual(r.ajuste_manual);
            setValorAjustado(r.valor);
            setPagamento(r.pagamento);
            setValorPago(r.valor_pago);
            setForma(r.forma || "Pix");
            setObs(r.obs || "");
          }
        }
      } catch (e: any) {
        setErro(e.message || "Não foi possível carregar os dados.");
      } finally {
        setCarregando(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservaId]);

  // Busca reservas que ocupam o período escolhido, para saber quais quartos
  // estão livres (atualiza sempre que as datas mudam).
  useEffect(() => {
    if (!checkin || !checkout || checkout <= checkin) {
      setOcupadas([]);
      return;
    }
    (async () => {
      try {
        const lista = await reservasNoPeriodo(checkin, checkout);
        setOcupadas(lista);
      } catch {
        // Se a checagem falhar, deixamos o usuário tentar salvar mesmo assim;
        // o banco também bloqueia sobreposição.
      }
    })();
  }, [checkin, checkout]);

  const quartoSelecionado = quartos.find((q) => q.id === quartoId) || null;

  const calculo = useMemo(() => {
    if (!quartoSelecionado || !checkin || !checkout || checkout <= checkin) return null;
    return calcularValorReserva({
      checkin,
      checkout,
      numHospedes,
      quarto: {
        precos: quartoSelecionado.precos,
        semanal: quartoSelecionado.semanal,
        mensal: quartoSelecionado.mensal,
        limpeza: quartoSelecionado.limpeza,
      },
      cobraLimpeza,
      desconto,
      canal,
      comissaoPct,
    });
  }, [quartoSelecionado, checkin, checkout, numHospedes, cobraLimpeza, desconto, canal, comissaoPct]);

  const valorFinal = ajusteManual ? valorAjustado : calculo?.valor ?? 0;
  const valorLiquidoFinal =
    ajusteManual && (canal === "Airbnb" || canal === "Booking") && comissaoPct > 0
      ? Math.round(valorAjustado * (1 - comissaoPct / 100) * 100) / 100
      : calculo?.valorLiquido ?? valorFinal;

  function motivoIndisponivel(quarto: Quarto): string | null {
    if (quarto.status === "manutencao") return "em manutenção";
    if (quarto.status === "inativo") return "inativo";
    if (numHospedes > quarto.capacidade) return `cabe até ${quarto.capacidade}`;
    const disponivel = quartoDisponivel(
      quarto.id,
      checkin,
      checkout,
      ocupadas,
      reservaOriginal?.id
    );
    if (!disponivel) return "ocupado no período";
    return null;
  }

  async function aoSubmeter(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    if (!quartoId) {
      setErro("Escolha um quarto.");
      return;
    }
    if (!hospedeNome.trim()) {
      setErro("Informe o nome do hóspede.");
      return;
    }
    if (!checkin || !checkout || checkout <= checkin) {
      setErro("A data de check-out precisa ser depois da data de check-in.");
      return;
    }
    const quarto = quartos.find((q) => q.id === quartoId);
    if (quarto && motivoIndisponivel(quarto)) {
      setErro(`Este quarto está ${motivoIndisponivel(quarto)}.`);
      return;
    }

    setSalvando(true);
    try {
      const dados = {
        quarto_id: quartoId,
        hospede_nome: hospedeNome.trim(),
        whatsapp: whatsapp.trim() || null,
        documento: documento.trim() || null,
        checkin,
        checkout,
        num_hospedes: numHospedes,
        canal,
        valor: valorFinal,
        valor_liquido: valorLiquidoFinal,
        comissao_pct: comissaoPct,
        desconto,
        cobra_limpeza: cobraLimpeza,
        ajuste_manual: ajusteManual,
        calculo: calculo?.detalhamento || null,
        pagamento,
        valor_pago: pagamento === "pago" ? valorFinal : valorPago,
        forma: pagamento === "pendente" ? null : forma,
        status: (reservaOriginal?.status || "confirmada") as Reserva["status"],
        obs: obs.trim() || null,
      };

      const idFinal = reservaId || (await criarReserva(dados));
      if (reservaId) {
        await atualizarReserva(reservaId, dados);
      }

      const valorRecebido = pagamento === "pago" ? valorFinal : pagamento === "sinal" ? valorPago : 0;
      await sincronizarLancamentoReserva({
        reservaId: idFinal,
        descricao: `${calculo?.noites ?? 0} diária(s) ${hospedeNome} — ${quarto?.nome || ""} (${canal})`,
        valorRecebido,
        canal,
        data: checkin,
        temPagamento: pagamento !== "pendente",
      });

      const mensagem = `Olá, ${hospedeNome.split(" ")[0]}! 🌿 Sua reserva na *Monte Verde Hospedagens* está confirmada.\n🏡 ${quarto?.nome} · 👥 ${numHospedes} hóspede(s)\n📅 Check-in: ${formatarDataBR(checkin)}\n📅 Check-out: ${formatarDataBR(checkout)}\n💰 Valor total: ${formatarMoeda(valorFinal)}`;
      setConfirmacao({ whatsapp: whatsapp.trim() || null, mensagem });
      aoSalvar();
    } catch (e: any) {
      setErro(
        e?.message?.includes("reservas_sem_sobreposicao")
          ? "Este quarto já tem uma reserva que se cruza com essas datas."
          : e.message || "Não foi possível salvar a reserva."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function aoCancelarReserva() {
    if (!reservaId) return;
    const motivo = window.prompt("Motivo do cancelamento:");
    if (motivo === null) return;
    setSalvando(true);
    try {
      // Pedido vindo do site, ainda não confirmado: ao recusar, o hóspede
      // avisou um pedido e merece uma resposta — não pode ficar sem
      // retorno nenhum.
      const avisarRecusa = reservaOriginal?.origem === "site" && reservaOriginal?.status === "pre_reserva";

      await cancelarReserva(reservaId, motivo);
      await sincronizarLancamentoReserva({
        reservaId,
        descricao: "",
        valorRecebido: 0,
        canal,
        data: checkin,
        temPagamento: false,
      });
      aoSalvar();

      if (avisarRecusa) {
        try {
          const resultado = await notificarWhatsApp(reservaId, "recusa");
          setConfirmacao({ whatsapp: whatsapp.trim() || null, mensagem: resultado.texto, tipo: "recusa" });
          setSalvando(false);
          return;
        } catch {
          aoFechar();
          return;
        }
      }
      aoFechar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível cancelar.");
    } finally {
      setSalvando(false);
    }
  }

  async function aoMudarStatusRapido(acao: "confirmar" | "checkin" | "checkout" | "pago") {
    if (!reservaId) return;
    setSalvando(true);
    try {
      if (acao === "confirmar") {
        await confirmarPreReserva(reservaId);
        aoSalvar();
        // Avisa o hóspede pelo WhatsApp que a reserva foi confirmada (seção
        // 9 do prompt). Se não der certo (sem internet, API ainda não
        // configurada etc.), a confirmação em si já foi salva — só não
        // mostra a telinha de WhatsApp, pra não travar o uso do painel.
        try {
          const resultado = await notificarWhatsApp(reservaId, "confirmacao");
          setConfirmacao({ whatsapp: whatsapp.trim() || null, mensagem: resultado.texto });
          setSalvando(false);
          return;
        } catch {
          aoFechar();
          return;
        }
      }
      if (acao === "checkin") await fazerCheckin(reservaId);
      if (acao === "checkout") await fazerCheckout(reservaId);
      if (acao === "pago") {
        await marcarComoPago(reservaId, valorFinal, forma);
        await sincronizarLancamentoReserva({
          reservaId,
          descricao: `${calculo?.noites ?? 0} diária(s) ${hospedeNome} — ${quartoSelecionado?.nome || ""} (${canal})`,
          valorRecebido: valorFinal,
          canal,
          data: checkin,
          temPagamento: true,
        });
      }
      aoSalvar();
      aoFechar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível atualizar.");
    } finally {
      setSalvando(false);
    }
  }

  if (confirmacao) {
    return (
      <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
        <div className="bg-card-light rounded-2xl p-6 max-w-sm w-full text-center">
          <p className="text-3xl mb-2">{confirmacao.tipo === "recusa" ? "🚫" : "✅"}</p>
          <h2 className="titulo-secao text-lg text-olive mb-2">
            {confirmacao.tipo === "recusa" ? "Pedido recusado." : "Reserva salva!"}
          </h2>
          <p className="text-sm text-ink-light/70 mb-4">
            Quer avisar o hóspede agora pelo WhatsApp?
          </p>
          <div className="flex flex-col gap-2">
            {confirmacao.whatsapp && (
              <a
                href={linkWhatsApp(confirmacao.whatsapp, confirmacao.mensagem)}
                target="_blank"
                rel="noreferrer"
                className="bg-status-disponivel text-white rounded-lg py-2 font-medium"
              >
                Abrir no WhatsApp
              </a>
            )}
            <button
              onClick={aoFechar}
              className="bg-gold text-olive-dark rounded-lg py-2 font-medium"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center">
      <div className="bg-card-light rounded-t-2xl md:rounded-2xl w-full md:max-w-lg max-h-[92vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="titulo-secao text-lg text-olive">
            {reservaId ? "Editar reserva" : "Nova reserva"}
          </h2>
          <button onClick={aoFechar} className="text-ink-light/50 text-xl leading-none">
            ✕
          </button>
        </div>

        {carregando ? (
          <p className="text-sm text-ink-light/60">Carregando...</p>
        ) : (
          <form onSubmit={aoSubmeter} className="flex flex-col gap-3">
            {erro && (
              <div className="bg-status-checkout/10 text-status-checkout text-sm rounded-lg p-3">
                {erro}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                Check-in
                <input
                  type="date"
                  value={checkin}
                  onChange={(e) => setCheckin(e.target.value)}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                  required
                />
              </label>
              <label className="text-sm">
                Check-out
                <input
                  type="date"
                  value={checkout}
                  onChange={(e) => setCheckout(e.target.value)}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                  required
                />
              </label>
            </div>

            <label className="text-sm">
              Nº de hóspedes
              <input
                type="number"
                min={1}
                value={numHospedes}
                onChange={(e) => setNumHospedes(Math.max(1, Number(e.target.value)))}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              />
            </label>

            <label className="text-sm">
              Quarto
              <select
                value={quartoId}
                onChange={(e) => setQuartoId(e.target.value)}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                required
              >
                <option value="">Escolha um quarto...</option>
                {quartos.map((q) => {
                  const motivo = motivoIndisponivel(q);
                  return (
                    <option key={q.id} value={q.id} disabled={!!motivo}>
                      {q.nome}
                      {motivo ? ` — ${motivo}` : ""}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="text-sm">
              Hóspede
              <input
                type="text"
                value={hospedeNome}
                onChange={(e) => setHospedeNome(e.target.value)}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                required
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                WhatsApp
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="31999998888"
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
              <label className="text-sm">
                CPF
                <input
                  type="text"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
            </div>

            <label className="text-sm">
              Canal
              <select
                value={canal}
                onChange={(e) => setCanal(e.target.value as CanalReserva)}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              >
                {CANAIS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            {(canal === "Airbnb" || canal === "Booking") && (
              <label className="text-sm">
                Comissão da plataforma (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={comissaoPct}
                  onChange={(e) => setComissaoPct(Number(e.target.value))}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
            )}

            <div className="grid grid-cols-2 gap-3 items-end">
              <label className="text-sm">
                Desconto (R$)
                <input
                  type="number"
                  min={0}
                  value={desconto}
                  onChange={(e) => setDesconto(Number(e.target.value))}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
              <label className="text-sm flex items-center gap-2 pb-2">
                <input
                  type="checkbox"
                  checked={cobraLimpeza}
                  onChange={(e) => setCobraLimpeza(e.target.checked)}
                />
                Cobrar taxa de limpeza
              </label>
            </div>

            <div className="bg-bg-light rounded-lg p-3 text-sm">
              <div className="flex items-center justify-between mb-1">
                <span className="text-ink-light/70">Valor calculado</span>
                <label className="flex items-center gap-1 text-xs text-ink-light/60">
                  <input
                    type="checkbox"
                    checked={ajusteManual}
                    onChange={(e) => {
                      setAjusteManual(e.target.checked);
                      if (e.target.checked) setValorAjustado(calculo?.valor ?? 0);
                    }}
                  />
                  Ajustar manualmente
                </label>
              </div>
              {ajusteManual ? (
                <input
                  type="number"
                  min={0}
                  value={valorAjustado}
                  onChange={(e) => setValorAjustado(Number(e.target.value))}
                  className="w-full rounded-lg border border-black/10 px-3 py-2 numeros"
                />
              ) : (
                <p className="numeros text-xl text-olive font-medium">{formatarMoeda(valorFinal)}</p>
              )}
              {calculo && <p className="text-xs text-ink-light/50 mt-1">{calculo.detalhamento}</p>}
              {(canal === "Airbnb" || canal === "Booking") && comissaoPct > 0 && (
                <p className="text-xs text-ink-light/50">
                  Valor líquido: {formatarMoeda(valorLiquidoFinal)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                Pagamento
                <select
                  value={pagamento}
                  onChange={(e) => setPagamento(e.target.value as any)}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                >
                  <option value="pendente">Pendente</option>
                  <option value="sinal">Sinal pago</option>
                  <option value="pago">Pago</option>
                </select>
              </label>
              {pagamento !== "pendente" && (
                <label className="text-sm">
                  Forma
                  <select
                    value={forma}
                    onChange={(e) => setForma(e.target.value as FormaPagamento)}
                    className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                  >
                    {FORMAS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {pagamento === "sinal" && (
              <label className="text-sm">
                Valor do sinal (R$)
                <input
                  type="number"
                  min={0}
                  value={valorPago}
                  onChange={(e) => setValorPago(Number(e.target.value))}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
            )}

            <label className="text-sm">
              Observações
              <textarea
                value={obs}
                onChange={(e) => setObs(e.target.value)}
                rows={2}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              />
            </label>

            {reservaOriginal && reservaOriginal.status === "pre_reserva" && reservaOriginal.expira_em && (
              <p className="text-xs bg-status-checkin/10 text-status-checkin rounded-lg px-3 py-2">
                Pedido vindo do site. Se ninguém confirmar até{" "}
                {new Date(reservaOriginal.expira_em).toLocaleString("pt-BR")}, a pré-reserva é cancelada sozinha e as
                datas ficam livres de novo.
              </p>
            )}

            {reservaOriginal && reservaOriginal.status !== "cancelada" && (
              <div className="flex flex-wrap gap-2 border-t border-black/5 pt-3">
                {reservaOriginal.status === "pre_reserva" && (
                  <button
                    type="button"
                    onClick={() => aoMudarStatusRapido("confirmar")}
                    className="text-xs bg-status-disponivel/10 text-status-disponivel rounded-lg px-3 py-2"
                  >
                    Confirmar pré-reserva
                  </button>
                )}
                {reservaOriginal.status === "confirmada" && (
                  <button
                    type="button"
                    onClick={() => aoMudarStatusRapido("checkin")}
                    className="text-xs bg-status-checkin/10 text-status-checkin rounded-lg px-3 py-2"
                  >
                    Fazer check-in
                  </button>
                )}
                {reservaOriginal.status === "hospedado" && (
                  <button
                    type="button"
                    onClick={() => aoMudarStatusRapido("checkout")}
                    className="text-xs bg-status-checkout/10 text-status-checkout rounded-lg px-3 py-2"
                  >
                    Fazer check-out
                  </button>
                )}
                {reservaOriginal.pagamento !== "pago" && (
                  <button
                    type="button"
                    onClick={() => aoMudarStatusRapido("pago")}
                    className="text-xs bg-status-disponivel/10 text-status-disponivel rounded-lg px-3 py-2"
                  >
                    Marcar como pago
                  </button>
                )}
                <button
                  type="button"
                  onClick={aoCancelarReserva}
                  className="text-xs bg-black/5 text-ink-light/60 rounded-lg px-3 py-2 ml-auto"
                >
                  Cancelar reserva
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={salvando}
              className="bg-gold text-olive-dark rounded-lg py-3 font-medium mt-2 disabled:opacity-60"
            >
              {salvando ? "Salvando..." : "Salvar reserva"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
