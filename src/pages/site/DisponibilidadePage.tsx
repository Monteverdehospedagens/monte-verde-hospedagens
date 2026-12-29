import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import SiteLayout from "./SiteLayout";
import { buscarQuartosDisponiveis, notificarNovoPedido, pedirPreReserva } from "../../lib/sitePublico";
import { calcularValorReserva, type ResultadoCalculo } from "../../lib/calculoReserva";
import type { Quarto } from "../../lib/reservas";
import { formatarMoeda, hojeISO } from "../../lib/datas";

const EMOJI_TIPO: Record<string, string> = { diaria: "🛏️", mensal: "🏠", kitnete: "🗝️" };

interface ResultadoBusca {
  quarto: Quarto;
  calculo: ResultadoCalculo;
}

export default function DisponibilidadePage() {
  const [searchParams] = useSearchParams();
  const quartoDestacado = searchParams.get("quarto");

  const [checkin, setCheckin] = useState(hojeISO());
  const [checkout, setCheckout] = useState(() => {
    const d = new Date(hojeISO() + "T00:00:00");
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [numHospedes, setNumHospedes] = useState(1);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [resultados, setResultados] = useState<ResultadoBusca[] | null>(null);
  const [selecionado, setSelecionado] = useState<ResultadoBusca | null>(null);

  useEffect(() => {
    document.title = "Disponibilidade — Monte Verde Hospedagens";
  }, []);

  async function buscar(e: FormEvent) {
    e.preventDefault();
    setErroBusca(null);
    setSelecionado(null);
    if (checkout <= checkin) {
      setErroBusca("A data de saída precisa ser depois da data de chegada.");
      return;
    }
    setBuscando(true);
    try {
      const quartos = await buscarQuartosDisponiveis(checkin, checkout, numHospedes);
      const comPreco: ResultadoBusca[] = quartos.map((quarto) => ({
        quarto,
        calculo: calcularValorReserva({
          checkin,
          checkout,
          numHospedes,
          quarto: { precos: quarto.precos, semanal: quarto.semanal, mensal: quarto.mensal, limpeza: quarto.limpeza },
          cobraLimpeza: false,
          desconto: 0,
          canal: "Site",
          comissaoPct: 0,
        }),
      }));
      comPreco.sort((a, b) => {
        if (a.quarto.id === quartoDestacado) return -1;
        if (b.quarto.id === quartoDestacado) return 1;
        return 0;
      });
      setResultados(comPreco);
    } catch (erro) {
      setErroBusca(erro instanceof Error ? erro.message : "Não foi possível buscar agora. Tente de novo.");
    } finally {
      setBuscando(false);
    }
  }

  return (
    <SiteLayout>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="titulo-secao text-3xl text-olive mb-2">Disponibilidade</h1>
        <p className="text-sm text-ink-light/70 mb-6">Escolha as datas e veja os quartos livres, com o valor já calculado.</p>

        <form onSubmit={buscar} className="bg-card-light rounded-xl p-4 grid gap-3 md:grid-cols-4 mb-8">
          <div className="md:col-span-1">
            <label className="block text-xs text-ink-light/60 mb-1" htmlFor="checkin">Chegada</label>
            <input
              id="checkin"
              type="date"
              required
              min={hojeISO()}
              value={checkin}
              onChange={(e) => setCheckin(e.target.value)}
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
            />
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs text-ink-light/60 mb-1" htmlFor="checkout">Saída</label>
            <input
              id="checkout"
              type="date"
              required
              min={checkin}
              value={checkout}
              onChange={(e) => setCheckout(e.target.value)}
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
            />
          </div>
          <div className="md:col-span-1">
            <label className="block text-xs text-ink-light/60 mb-1" htmlFor="hospedes">Hóspedes</label>
            <input
              id="hospedes"
              type="number"
              min={1}
              max={20}
              required
              value={numHospedes}
              onChange={(e) => setNumHospedes(Math.max(1, Number(e.target.value)))}
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
            />
          </div>
          <div className="md:col-span-1 flex items-end">
            <button
              type="submit"
              disabled={buscando}
              className="w-full rounded-lg bg-gold text-olive-dark font-medium py-2 text-sm disabled:opacity-60"
            >
              {buscando ? "Buscando..." : "Buscar"}
            </button>
          </div>
        </form>

        {erroBusca && (
          <p className="text-sm text-status-checkout bg-status-checkout/10 rounded-lg px-3 py-2 mb-6">{erroBusca}</p>
        )}

        {resultados && (
          <div className="grid gap-3 mb-8">
            {resultados.length === 0 ? (
              <p className="text-sm text-ink-light/60">
                Nenhum quarto livre para essas datas. Tente outro período ou fale com a gente.
              </p>
            ) : (
              resultados.map(({ quarto, calculo }) => (
                <div key={quarto.id} className="bg-card-light rounded-xl p-4 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-medium text-olive">
                      {EMOJI_TIPO[quarto.tipo] || "🏡"} {quarto.nome}
                    </p>
                    <p className="text-xs text-ink-light/60">{calculo.detalhamento}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="numeros text-lg text-status-ocupado">{formatarMoeda(calculo.valor)}</p>
                    <button
                      onClick={() => setSelecionado({ quarto, calculo })}
                      className="rounded-lg bg-olive text-cream text-sm font-medium px-4 py-2"
                    >
                      Pedir reserva
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {selecionado && (
          <FormularioPedido
            checkin={checkin}
            checkout={checkout}
            numHospedes={numHospedes}
            resultado={selecionado}
            onFechar={() => setSelecionado(null)}
          />
        )}
      </div>
    </SiteLayout>
  );
}

function FormularioPedido({
  checkin,
  checkout,
  numHospedes,
  resultado,
  onFechar,
}: {
  checkin: string;
  checkout: string;
  numHospedes: number;
  resultado: ResultadoBusca;
  onFechar: () => void;
}) {
  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [cpf, setCpf] = useState("");
  const [email, setEmail] = useState("");
  const [cidade, setCidade] = useState("");
  const [consentimento, setConsentimento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const novaReservaId = await pedirPreReserva({
        quartoId: resultado.quarto.id,
        checkin,
        checkout,
        numHospedes,
        nome,
        whatsapp,
        cpf,
        email,
        cidade,
        valor: resultado.calculo.valor,
        calculo: resultado.calculo.detalhamento,
        consentimento,
      });
      setSucesso(true);
      void notificarNovoPedido(novaReservaId);
    } catch (e2) {
      setErro(e2 instanceof Error ? e2.message : "Não foi possível enviar o pedido.");
    } finally {
      setEnviando(false);
    }
  }

  if (sucesso) {
    return (
      <div className="bg-status-disponivelBg rounded-xl p-5 text-center">
        <p className="font-medium text-olive mb-1">Pedido enviado! 🎉</p>
        <p className="text-sm text-ink-light/70">
          Suas datas para {resultado.quarto.nome} ficam reservadas por um tempo enquanto a pousada confirma. Você vai
          receber um WhatsApp assim que a reserva for confirmada.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="bg-card-light rounded-xl p-5 grid gap-3">
      <div className="flex items-center justify-between">
        <p className="font-medium text-olive">Pedido de reserva — {resultado.quarto.nome}</p>
        <button type="button" onClick={onFechar} className="text-ink-light/50 text-sm">
          Cancelar
        </button>
      </div>

      <div>
        <label className="block text-xs text-ink-light/60 mb-1">Nome completo *</label>
        <input
          required
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
        />
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-ink-light/60 mb-1">WhatsApp (com DDD) *</label>
          <input
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="(31) 9xxxx-xxxx"
            className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
          />
        </div>
        <div>
          <label className="block text-xs text-ink-light/60 mb-1">CPF *</label>
          <input
            required
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
          />
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-ink-light/60 mb-1">E-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
          />
        </div>
        <div>
          <label className="block text-xs text-ink-light/60 mb-1">Cidade *</label>
          <input
            required
            value={cidade}
            onChange={(e) => setCidade(e.target.value)}
            className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white"
          />
        </div>
      </div>

      <label className="flex items-start gap-2 text-xs text-ink-light/70">
        <input
          type="checkbox"
          required
          checked={consentimento}
          onChange={(e) => setConsentimento(e.target.checked)}
          className="mt-0.5"
        />
        Concordo que meus dados sejam usados pela pousada para tratar deste pedido de reserva (LGPD).
      </label>

      {erro && <p className="text-sm text-status-checkout bg-status-checkout/10 rounded-lg px-3 py-2">{erro}</p>}

      <button
        type="submit"
        disabled={enviando}
        className="rounded-lg bg-gold text-olive-dark font-medium py-2.5 text-sm disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Enviar pedido de reserva"}
      </button>
    </form>
  );
}
