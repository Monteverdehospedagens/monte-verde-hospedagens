import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SiteLayout from "./SiteLayout";
import { listarQuartosPublicados } from "../../lib/sitePublico";
import type { Quarto } from "../../lib/reservas";
import { formatarMoeda } from "../../lib/datas";

const EMOJI_TIPO: Record<string, string> = { diaria: "🛏️", mensal: "🏠", kitnete: "🗝️" };
const NOME_TIPO: Record<string, string> = { diaria: "Quarto por diária", mensal: "Quarto por temporada", kitnete: "Kitnete" };

function precoAPartirDe(quarto: Quarto): string {
  if (quarto.tipo === "diaria") {
    const valores = Object.values(quarto.precos || {});
    const menor = valores.length > 0 ? Math.min(...valores) : 0;
    return menor > 0 ? `${formatarMoeda(menor)} / diária` : "Consulte o valor";
  }
  if (quarto.mensal > 0) return `${formatarMoeda(quarto.mensal)} / mês`;
  if (quarto.semanal > 0) return `${formatarMoeda(quarto.semanal)} / semana`;
  return "Consulte o valor";
}

export default function QuartosSitePage() {
  const [quartos, setQuartos] = useState<Quarto[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    document.title = "Quartos e kitnetes — Monte Verde Hospedagens";
    listarQuartosPublicados()
      .then(setQuartos)
      .finally(() => setCarregando(false));
  }, []);

  return (
    <SiteLayout>
      <div className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="titulo-secao text-3xl text-olive mb-2">Quartos e kitnetes</h1>
        <p className="text-sm text-ink-light/70 mb-8">
          Confira a capacidade e o valor de cada opção. Os preços finais aparecem na consulta de disponibilidade.
        </p>

        {carregando ? (
          <p className="text-sm text-ink-light/60">Carregando...</p>
        ) : quartos.length === 0 ? (
          <p className="text-sm text-ink-light/60">Nenhum quarto publicado no momento.</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {quartos.map((quarto) => (
              <div key={quarto.id} className="bg-card-light rounded-xl overflow-hidden flex flex-col">
                <div className="h-36 bg-status-disponivelBg flex items-center justify-center text-5xl">
                  {quarto.fotos && quarto.fotos.length > 0 ? (
                    <img src={quarto.fotos[0]} alt={quarto.nome} className="h-full w-full object-cover" />
                  ) : (
                    EMOJI_TIPO[quarto.tipo] || "🏡"
                  )}
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-xs text-ink-light/50 mb-0.5">{NOME_TIPO[quarto.tipo] || quarto.tipo}</p>
                  <p className="font-medium text-olive mb-1">{quarto.nome}</p>
                  <p className="text-xs text-ink-light/60 mb-2">Até {quarto.capacidade} pessoa(s)</p>
                  {quarto.comodidades && quarto.comodidades.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {quarto.comodidades.map((item) => (
                        <span key={item} className="text-[11px] bg-black/5 rounded-full px-2 py-0.5 text-ink-light/70">
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="numeros text-lg text-status-ocupado mt-auto mb-3">a partir de {precoAPartirDe(quarto)}</p>
                  <Link
                    to={`/disponibilidade?quarto=${quarto.id}`}
                    className="rounded-lg bg-gold text-olive-dark text-center text-sm font-medium py-2"
                  >
                    Ver disponibilidade
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
