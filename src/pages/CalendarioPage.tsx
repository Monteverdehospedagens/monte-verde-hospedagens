import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { adicionarDias, ehHoje, hojeISO, rotuloDiaCurto } from "../lib/datas";
import { listarQuartos, reservasNoPeriodo, type Quarto } from "../lib/reservas";
import { supabase } from "../lib/supabase";

const CORES = {
  disponivel: "#E3EBDB",
  disponivelTexto: "#7E9C6E",
  checkin: "#D9902F",
  ocupado: "#6B7048",
  checkout: "#B5653A",
  manutencao: "#9A9A8E",
};

type Visao = 7 | 14 | 31;

interface ReservaResumo {
  id: string;
  quarto_id: string;
  checkin: string;
  checkout: string;
  hospede_nome: string;
  canal: string;
  origem: string;
}

export default function CalendarioPage() {
  const navigate = useNavigate();
  const [quartos, setQuartos] = useState<Quarto[]>([]);
  const [reservas, setReservas] = useState<ReservaResumo[]>([]);
  const [dataInicio, setDataInicio] = useState(hojeISO());
  const [visao, setVisao] = useState<Visao>(14);
  const [carregando, setCarregando] = useState(true);

  const dias = useMemo(() => {
    const lista: string[] = [];
    for (let i = 0; i < visao; i++) lista.push(adicionarDias(dataInicio, i));
    return lista;
  }, [dataInicio, visao]);

  async function carregar() {
    setCarregando(true);
    try {
      const fim = adicionarDias(dataInicio, visao);
      const [listaQuartos, listaReservas] = await Promise.all([
        listarQuartos(),
        reservasNoPeriodo(dataInicio, fim),
      ]);
      setQuartos(listaQuartos.filter((q) => q.status !== "inativo"));
      setReservas(listaReservas as ReservaResumo[]);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataInicio, visao]);

  useEffect(() => {
    const canal = supabase
      .channel("calendario-mudancas")
      .on("postgres_changes", { event: "*", schema: "public", table: "reservas" }, () => carregar())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataInicio, visao]);

  function reservaDoQuartoNoDia(quartoId: string, dia: string) {
    return reservas.find((r) => r.quarto_id === quartoId && r.checkin <= dia && dia < r.checkout);
  }

  function reservaSaindoNoDia(quartoId: string, dia: string) {
    return reservas.find((r) => r.quarto_id === quartoId && r.checkout === dia);
  }

  function aoClicarCelula(quarto: Quarto, dia: string) {
    const ocupando = reservaDoQuartoNoDia(quarto.id, dia);
    const saindo = reservaSaindoNoDia(quarto.id, dia);
    const reserva = ocupando || saindo;
    if (reserva) {
      navigate(`/admin/reservas?id=${reserva.id}`);
    } else if (quarto.status === "ativo") {
      navigate(`/admin/reservas?quarto_id=${quarto.id}&checkin=${dia}`);
    }
  }

  function estiloCelula(quarto: Quarto, dia: string): CSSProperties {
    const ocupando = reservaDoQuartoNoDia(quarto.id, dia);
    const saindo = reservaSaindoNoDia(quarto.id, dia);

    if (ocupando) {
      const ehCheckin = ocupando.checkin === dia;
      if (ehCheckin && saindo) {
        return { background: `linear-gradient(to right, ${CORES.checkout} 50%, ${CORES.checkin} 50%)` };
      }
      if (ehCheckin) {
        return { background: `linear-gradient(to right, ${CORES.checkin} 50%, ${CORES.ocupado} 50%)` };
      }
      return { backgroundColor: CORES.ocupado };
    }
    if (saindo) {
      return { background: `linear-gradient(to right, ${CORES.checkout} 50%, ${CORES.disponivel} 50%)` };
    }
    if (quarto.status === "manutencao") {
      return {
        backgroundImage: `repeating-linear-gradient(45deg, ${CORES.manutencao}, ${CORES.manutencao} 4px, #fff 4px, #fff 8px)`,
      };
    }
    return { backgroundColor: CORES.disponivel };
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto pb-24">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h1 className="titulo-secao text-2xl text-olive">Calendário</h1>
        <div className="flex items-center gap-1">
          {([7, 14, 31] as Visao[]).map((v) => (
            <button
              key={v}
              onClick={() => setVisao(v)}
              className={`text-xs rounded-full px-3 py-1.5 ${
                visao === v ? "bg-olive text-cream" : "bg-black/5 text-ink-light/60"
              }`}
            >
              {v} dias
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={() => setDataInicio(adicionarDias(dataInicio, -visao))}
          className="rounded-lg bg-black/5 px-3 py-1.5 text-sm"
        >
          ‹
        </button>
        <button
          onClick={() => setDataInicio(hojeISO())}
          className="rounded-lg bg-gold/20 text-olive px-3 py-1.5 text-sm font-medium"
        >
          Hoje
        </button>
        <button
          onClick={() => setDataInicio(adicionarDias(dataInicio, visao))}
          className="rounded-lg bg-black/5 px-3 py-1.5 text-sm"
        >
          ›
        </button>
      </div>

      {/* Legenda fixa */}
      <div className="flex flex-wrap gap-3 text-xs text-ink-light/70 mb-3 bg-card-light rounded-lg p-2 border border-black/5">
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: CORES.disponivel }} />
          Disponível
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: CORES.checkin }} />
          Check-in
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: CORES.ocupado }} />
          Ocupado
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: CORES.checkout }} />
          Check-out
        </span>
        <span className="flex items-center gap-1">
          <span
            className="inline-block w-3 h-3 rounded-sm"
            style={{
              backgroundImage: `repeating-linear-gradient(45deg, ${CORES.manutencao}, ${CORES.manutencao} 2px, #fff 2px, #fff 4px)`,
            }}
          />
          Manutenção
        </span>
        <span className="flex items-center gap-1">✈️ Airbnb</span>
      </div>

      {carregando ? (
        <p className="text-sm text-ink-light/60">Carregando...</p>
      ) : (
        <div className="overflow-x-auto bg-card-light rounded-xl border border-black/5">
          <div style={{ minWidth: `${140 + dias.length * 56}px` }}>
            {/* Cabeçalho de dias */}
            <div className="flex sticky top-0 bg-card-light z-10">
              <div className="w-[140px] shrink-0 border-b border-r border-black/5" />
              {dias.map((dia) => {
                const r = rotuloDiaCurto(dia);
                return (
                  <div
                    key={dia}
                    className={`w-14 shrink-0 text-center text-[10px] py-1 border-b border-black/5 ${
                      ehHoje(dia) ? "bg-gold/20 font-medium text-olive" : "text-ink-light/50"
                    }`}
                  >
                    <div>{r.diaSemana}</div>
                    <div className="numeros">
                      {r.diaMes}/{r.mes}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Linhas por quarto */}
            {quartos.map((quarto) => (
              <div key={quarto.id} className="flex">
                <div className="w-[140px] shrink-0 px-2 py-2 text-sm border-r border-b border-black/5 flex items-center">
                  {quarto.nome}
                </div>
                {dias.map((dia) => {
                  const reserva = reservaDoQuartoNoDia(quarto.id, dia) || reservaSaindoNoDia(quarto.id, dia);
                  const ehAirbnb = reserva?.canal === "Airbnb" || reserva?.origem === "airbnb_ical";
                  return (
                    <button
                      key={dia}
                      onClick={() => aoClicarCelula(quarto, dia)}
                      title={reserva?.hospede_nome}
                      style={estiloCelula(quarto, dia)}
                      className="w-14 h-10 shrink-0 border-b border-black/5 relative text-[9px] text-white overflow-hidden"
                    >
                      {ehAirbnb && <span className="absolute top-0 right-0.5">✈️</span>}
                      {reserva && reserva.checkin === dia && (
                        <span className="absolute bottom-0.5 left-1 right-1 truncate text-left">
                          {reserva.hospede_nome.split(" ")[0]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
