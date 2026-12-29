import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import HospedeForm from "../components/hospedes/HospedeForm";
import MesclarHospedes from "../components/hospedes/MesclarHospedes";
import { formatarDataBR, formatarMoeda } from "../lib/datas";
import { listarLancamentosPlanilhaEntrada } from "../lib/financeiro";
import { montarFrequencia, selo, type PessoaFrequencia } from "../lib/frequenciaHospedes";
import { listarHospedes, type Hospede } from "../lib/hospedes";
import { linkWhatsApp, listarQuartos, listarReservas, type Quarto } from "../lib/reservas";
import { supabase } from "../lib/supabase";

type Filtro = "todos" | "fieis" | "voltaram" | "com_cadastro" | "sem_cadastro";

const FILTROS: { chave: Filtro; rotulo: string }[] = [
  { chave: "todos", rotulo: "Todos" },
  { chave: "fieis", rotulo: "Fiéis" },
  { chave: "voltaram", rotulo: "Voltaram" },
  { chave: "com_cadastro", rotulo: "Com cadastro" },
  { chave: "sem_cadastro", rotulo: "Sem cadastro" },
];

const CORES_SELO: Record<string, string> = {
  Novo: "bg-black/5 text-ink-light/60",
  Voltou: "bg-status-checkin/10 text-status-checkin",
  Fiel: "bg-status-ocupado/10 text-status-ocupado",
};

export default function HospedesPage() {
  const [hospedes, setHospedes] = useState<Hospede[]>([]);
  const [quartos, setQuartos] = useState<Quarto[]>([]);
  const [frequencia, setFrequencia] = useState<PessoaFrequencia[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  const [expandido, setExpandido] = useState<string | null>(null);
  const [fichaAberta, setFichaAberta] = useState<{ hospede?: Hospede; nomeInicial?: string } | null>(null);
  const [mesclarAberto, setMesclarAberto] = useState<Hospede | null>(null);

  async function carregar() {
    setCarregando(true);
    try {
      const [listaHospedes, listaQuartos, listaReservas, lancPlanilha] = await Promise.all([
        listarHospedes(),
        listarQuartos(),
        listarReservas(),
        listarLancamentosPlanilhaEntrada(),
      ]);
      setHospedes(listaHospedes);
      setQuartos(listaQuartos);
      setFrequencia(montarFrequencia(listaHospedes, listaReservas, lancPlanilha));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    const canal = supabase
      .channel("hospedes-mudancas")
      .on("postgres_changes", { event: "*", schema: "public", table: "hospedes" }, () => carregar())
      .on("postgres_changes", { event: "*", schema: "public", table: "reservas" }, () => carregar())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  const mapaQuartos = useMemo(() => {
    const mapa = new Map<string, string>();
    quartos.forEach((q) => mapa.set(q.id, q.nome));
    return mapa;
  }, [quartos]);

  const mapaHospedes = useMemo(() => {
    const mapa = new Map<string, Hospede>();
    hospedes.forEach((h) => mapa.set(h.id, h));
    return mapa;
  }, [hospedes]);

  const numeros = useMemo(() => {
    const total = frequencia.length;
    const voltaram = frequencia.filter((p) => p.vezes >= 2).length;
    const mediaVezes = total > 0 ? frequencia.reduce((s, p) => s + p.vezes, 0) / total : 0;
    return {
      total,
      pctVoltaram: total > 0 ? (voltaram / total) * 100 : 0,
      cadastros: hospedes.length,
      mediaVezes,
    };
  }, [frequencia, hospedes]);

  const listaFiltrada = frequencia.filter((p) => {
    if (filtro === "fieis" && selo(p) !== "Fiel") return false;
    if (filtro === "voltaram" && p.vezes < 2) return false;
    if (filtro === "com_cadastro" && !p.temCadastro) return false;
    if (filtro === "sem_cadastro" && p.temCadastro) return false;
    if (busca.trim() && !p.nome.toLowerCase().includes(busca.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto pb-24">
      <div className="flex items-center justify-between mb-4">
        <h1 className="titulo-secao text-2xl text-olive">Hóspedes</h1>
        <button
          onClick={() => setFichaAberta({})}
          className="bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
        >
          + Cadastro
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Já se hospedaram</p>
          <p className="numeros text-lg text-olive">{numeros.total}</p>
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">% que voltaram</p>
          <p className="numeros text-lg text-olive">{numeros.pctVoltaram.toFixed(0)}%</p>
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Cadastros</p>
          <p className="numeros text-lg text-olive">{numeros.cadastros}</p>
        </div>
        <div className="bg-card-light rounded-xl p-3">
          <p className="text-xs text-ink-light/50">Média de vezes</p>
          <p className="numeros text-lg text-olive">{numeros.mediaVezes.toFixed(1)}</p>
        </div>
      </div>

      <input
        type="text"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por nome..."
        className="w-full rounded-lg border border-black/10 px-3 py-2 mb-3 text-sm"
      />

      <div className="flex gap-1 overflow-x-auto mb-4 -mx-1 px-1">
        {FILTROS.map((f) => (
          <button
            key={f.chave}
            onClick={() => setFiltro(f.chave)}
            className={`shrink-0 text-xs rounded-full px-3 py-1.5 ${
              filtro === f.chave ? "bg-olive text-cream" : "bg-black/5 text-ink-light/60"
            }`}
          >
            {f.rotulo}
          </button>
        ))}
      </div>

      {carregando ? (
        <p className="text-sm text-ink-light/60">Carregando...</p>
      ) : listaFiltrada.length === 0 ? (
        <p className="text-sm text-ink-light/50">Nenhum hóspede aqui.</p>
      ) : (
        <div className="grid gap-2">
          {listaFiltrada.map((p) => {
            const hospedeCadastro = p.hospedeId ? mapaHospedes.get(p.hospedeId) : undefined;
            const aberto = expandido === p.chave;
            return (
              <div key={p.chave} className="bg-card-light rounded-xl p-4 border border-black/5">
                <button
                  onClick={() => setExpandido(aberto ? null : p.chave)}
                  className="w-full text-left"
                >
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-ink-light">{p.nome}</p>
                    <span className={`text-xs rounded-full px-2 py-0.5 ${CORES_SELO[selo(p)]}`}>{selo(p)}</span>
                  </div>
                  <p className="text-xs text-ink-light/60">
                    {p.vezes}x · {p.totalDiarias} diária(s) · {formatarMoeda(p.totalPago)} total · média{" "}
                    {formatarMoeda(p.valorMedio)}
                  </p>
                  <p className="text-xs text-ink-light/50">
                    Última visita: {formatarDataBR(p.ultimaVisita)}
                    {!p.temCadastro ? " · sem cadastro" : ""}
                  </p>
                </button>

                {aberto && (
                  <div className="mt-3 pt-3 border-t border-black/5 text-xs text-ink-light/70 space-y-2">
                    <p>Primeira visita: {formatarDataBR(p.primeiraVisita)}</p>
                    {p.intervaloMedioDias && <p>Costuma voltar a cada {p.intervaloMedioDias} dia(s)</p>}
                    {p.quartoPreferidoId && <p>Quarto preferido: {mapaQuartos.get(p.quartoPreferidoId) || "-"}</p>}
                    {p.canalMaisUsado && <p>Canal mais usado: {p.canalMaisUsado}</p>}
                    <div>
                      <p className="font-medium mb-1">Visitas:</p>
                      <ul className="space-y-0.5">
                        {p.visitas.map((v, i) => (
                          <li key={i}>
                            {formatarDataBR(v.data)} · {v.noites} diária(s) · {formatarMoeda(v.valor)}
                            {v.canal ? ` · ${v.canal}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-2">
                      <Link
                        to={`/admin/reservas?nova=1&hospede_nome=${encodeURIComponent(p.nome)}&whatsapp=${encodeURIComponent(
                          hospedeCadastro?.whatsapp || ""
                        )}`}
                        className="text-xs bg-gold/20 text-olive-dark rounded-lg px-3 py-1.5"
                      >
                        Nova reserva
                      </Link>
                      {hospedeCadastro?.whatsapp && (
                        <a
                          href={linkWhatsApp(hospedeCadastro.whatsapp, `Olá, ${p.nome.split(" ")[0]}! 🌿`)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs bg-status-disponivel/10 text-status-disponivel rounded-lg px-3 py-1.5"
                        >
                          WhatsApp
                        </a>
                      )}
                      <button
                        onClick={() =>
                          setFichaAberta(
                            hospedeCadastro ? { hospede: hospedeCadastro } : { nomeInicial: p.nome }
                          )
                        }
                        className="text-xs bg-black/5 text-ink-light/60 rounded-lg px-3 py-1.5"
                      >
                        {hospedeCadastro ? "Editar cadastro" : "Criar cadastro"}
                      </button>
                      {hospedeCadastro && hospedes.length > 1 && (
                        <button
                          onClick={() => setMesclarAberto(hospedeCadastro!)}
                          className="text-xs bg-black/5 text-ink-light/60 rounded-lg px-3 py-1.5"
                        >
                          Mesclar hóspedes
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {fichaAberta && (
        <HospedeForm
          hospede={fichaAberta.hospede}
          nomeInicial={fichaAberta.nomeInicial}
          aoFechar={() => setFichaAberta(null)}
          aoSalvar={carregar}
        />
      )}

      {mesclarAberto && (
        <MesclarHospedes
          hospedePrincipal={mesclarAberto}
          hospedes={hospedes}
          aoFechar={() => setMesclarAberto(null)}
          aoMesclar={carregar}
        />
      )}
    </div>
  );
}
