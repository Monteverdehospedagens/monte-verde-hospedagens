import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReservaForm from "../components/reservas/ReservaForm";
import { formatarDataBR, formatarMoeda } from "../lib/datas";
import { cancelarPreReservasExpiradas, listarQuartos, listarReservas, type Quarto, type Reserva } from "../lib/reservas";
import { supabase } from "../lib/supabase";

type Aba = "proximas" | "hospedados" | "concluidas" | "canceladas" | "todas";

const ABAS: { chave: Aba; rotulo: string }[] = [
  { chave: "proximas", rotulo: "Próximas" },
  { chave: "hospedados", rotulo: "Hospedados agora" },
  { chave: "concluidas", rotulo: "Concluídas" },
  { chave: "canceladas", rotulo: "Canceladas" },
  { chave: "todas", rotulo: "Todas" },
];

const CORES_STATUS: Record<Reserva["status"], string> = {
  pre_reserva: "bg-status-checkin/10 text-status-checkin",
  confirmada: "bg-status-checkin/10 text-status-checkin",
  hospedado: "bg-status-ocupado/10 text-status-ocupado",
  finalizada: "bg-black/5 text-ink-light/60",
  cancelada: "bg-status-checkout/10 text-status-checkout",
};

const RUTULOS_STATUS: Record<Reserva["status"], string> = {
  pre_reserva: "Pré-reserva",
  confirmada: "Confirmada",
  hospedado: "Hospedado",
  finalizada: "Concluída",
  cancelada: "Cancelada",
};

export default function ReservasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [quartos, setQuartos] = useState<Quarto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [aba, setAba] = useState<Aba>("proximas");
  const [busca, setBusca] = useState("");
  const [formAberto, setFormAberto] = useState<{
    reservaId?: string;
    quartoIdInicial?: string;
    checkinInicial?: string;
    hospedeNomeInicial?: string;
    whatsappInicial?: string;
  } | null>(null);

  const mapaQuartos = useMemo(() => {
    const mapa = new Map<string, string>();
    quartos.forEach((q) => mapa.set(q.id, q.nome));
    return mapa;
  }, [quartos]);

  async function carregar() {
    setCarregando(true);
    try {
      await cancelarPreReservasExpiradas().catch(() => {});
      const [listaReservas, listaQuartos] = await Promise.all([listarReservas(), listarQuartos()]);
      setReservas(listaReservas);
      setQuartos(listaQuartos);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    const canal = supabase
      .channel("reservas-mudancas")
      .on("postgres_changes", { event: "*", schema: "public", table: "reservas" }, () => carregar())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  // Abre o formulário quando chega por um link (botão flutuante ou calendário)
  useEffect(() => {
    const idParam = searchParams.get("id");
    const novaParam = searchParams.get("nova");
    const quartoParam = searchParams.get("quarto_id") || undefined;
    const checkinParam = searchParams.get("checkin") || undefined;
    const hospedeNomeParam = searchParams.get("hospede_nome") || undefined;
    const whatsappParam = searchParams.get("whatsapp") || undefined;

    if (idParam) {
      setFormAberto({ reservaId: idParam });
      setSearchParams({}, { replace: true });
    } else if (novaParam || quartoParam) {
      setFormAberto({
        quartoIdInicial: quartoParam,
        checkinInicial: checkinParam,
        hospedeNomeInicial: hospedeNomeParam,
        whatsappInicial: whatsappParam,
      });
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const reservasFiltradas = reservas.filter((r) => {
    let passaAba = true;
    if (aba === "proximas") passaAba = r.status === "pre_reserva" || r.status === "confirmada";
    if (aba === "hospedados") passaAba = r.status === "hospedado";
    if (aba === "concluidas") passaAba = r.status === "finalizada";
    if (aba === "canceladas") passaAba = r.status === "cancelada";
    if (!passaAba) return false;

    if (!busca.trim()) return true;
    const termo = busca.trim().toLowerCase();
    const nomeQuarto = mapaQuartos.get(r.quarto_id) || "";
    return (
      r.hospede_nome.toLowerCase().includes(termo) ||
      nomeQuarto.toLowerCase().includes(termo) ||
      (r.whatsapp || "").includes(termo)
    );
  });

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto pb-24">
      <div className="flex items-center justify-between mb-4">
        <h1 className="titulo-secao text-2xl text-olive">Reservas</h1>
        <button
          onClick={() => setFormAberto({})}
          className="bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
        >
          + Reserva
        </button>
      </div>

      <input
        type="text"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por nome, quarto ou telefone..."
        className="w-full rounded-lg border border-black/10 px-3 py-2 mb-3 text-sm"
      />

      <div className="flex gap-1 overflow-x-auto mb-4 -mx-1 px-1">
        {ABAS.map((a) => (
          <button
            key={a.chave}
            onClick={() => setAba(a.chave)}
            className={`shrink-0 text-xs rounded-full px-3 py-1.5 ${
              aba === a.chave ? "bg-olive text-cream" : "bg-black/5 text-ink-light/60"
            }`}
          >
            {a.rotulo}
          </button>
        ))}
      </div>

      {carregando ? (
        <p className="text-sm text-ink-light/60">Carregando...</p>
      ) : reservasFiltradas.length === 0 ? (
        <p className="text-sm text-ink-light/50">Nenhuma reserva aqui.</p>
      ) : (
        <div className="grid gap-2">
          {reservasFiltradas.map((r) => (
            <button
              key={r.id}
              onClick={() => setFormAberto({ reservaId: r.id })}
              className="text-left bg-card-light rounded-xl p-4 border border-black/5"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="font-medium text-ink-light">{r.hospede_nome}</p>
                <span className={`text-xs rounded-full px-2 py-0.5 ${CORES_STATUS[r.status]}`}>
                  {RUTULOS_STATUS[r.status]}
                </span>
              </div>
              {r.hospede_nome === "Reserva Airbnb" && (
                <p className="text-xs bg-gold/20 text-olive-dark rounded-full px-2 py-0.5 inline-block mb-1">
                  Completar nome, hóspedes e valor
                </p>
              )}
              <p className="text-xs text-ink-light/60">
                {mapaQuartos.get(r.quarto_id) || "Quarto"} · {formatarDataBR(r.checkin)} a{" "}
                {formatarDataBR(r.checkout)}
              </p>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-ink-light/50">
                  {r.canal}
                  {r.origem === "airbnb_ical" ? " · Airbnb (iCal)" : ""}
                  {r.origem === "site" ? " · Pedido pelo site" : ""}
                </span>
                <span className="numeros text-sm text-olive">{formatarMoeda(r.valor)}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {formAberto && (
        <ReservaForm
          reservaId={formAberto.reservaId}
          quartoIdInicial={formAberto.quartoIdInicial}
          checkinInicial={formAberto.checkinInicial}
          hospedeNomeInicial={formAberto.hospedeNomeInicial}
          whatsappInicial={formAberto.whatsappInicial}
          aoFechar={() => setFormAberto(null)}
          aoSalvar={carregar}
        />
      )}
    </div>
  );
}
