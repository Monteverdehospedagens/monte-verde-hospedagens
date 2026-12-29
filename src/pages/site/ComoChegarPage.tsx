import { useEffect, useState } from "react";
import SiteLayout from "./SiteLayout";
import { buscarConfigPousada, type ConfigPousada } from "../../lib/sitePublico";

export default function ComoChegarPage() {
  const [config, setConfig] = useState<ConfigPousada | null>(null);

  useEffect(() => {
    document.title = "Como chegar — Monte Verde Hospedagens";
    buscarConfigPousada().then(setConfig);
  }, []);

  return (
    <SiteLayout>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="titulo-secao text-3xl text-olive mb-6">Como chegar</h1>

        <div className="bg-card-light rounded-xl p-5 mb-6">
          <p className="text-xs text-ink-light/50 mb-1">Endereço</p>
          <p className="text-ink-light mb-4">{config?.endereco || "Carregando..."}</p>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-ink-light/50 mb-0.5">Check-in a partir de</p>
              <p className="numeros text-olive">{config?.horaCheckin || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-ink-light/50 mb-0.5">Check-out até</p>
              <p className="numeros text-olive">{config?.horaCheckout || "—"}</p>
            </div>
          </div>
        </div>

        {config?.linkMapa && (
          <a
            href={config.linkMapa}
            target="_blank"
            rel="noreferrer"
            className="inline-block rounded-lg bg-gold text-olive-dark font-medium px-5 py-2.5 text-sm"
          >
            Abrir no mapa 📍
          </a>
        )}
      </div>
    </SiteLayout>
  );
}
