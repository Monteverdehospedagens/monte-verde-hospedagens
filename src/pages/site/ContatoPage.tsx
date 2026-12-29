import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SiteLayout from "./SiteLayout";
import { buscarConfigPousada, type ConfigPousada } from "../../lib/sitePublico";
import { linkWhatsApp } from "../../lib/reservas";

export default function ContatoPage() {
  const [config, setConfig] = useState<ConfigPousada | null>(null);

  useEffect(() => {
    document.title = "Contato — Monte Verde Hospedagens";
    buscarConfigPousada().then(setConfig);
  }, []);

  return (
    <SiteLayout>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="titulo-secao text-3xl text-olive mb-6">Contato</h1>

        <div className="bg-card-light rounded-xl p-5 mb-6 grid gap-4">
          <div>
            <p className="text-xs text-ink-light/50 mb-0.5">Endereço</p>
            <p className="text-ink-light">{config?.endereco || "Carregando..."}</p>
          </div>
          {config?.whatsapp && (
            <a
              href={linkWhatsApp(config.whatsapp, "Olá! Vim pelo site da Monte Verde Hospedagens e gostaria de mais informações.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2E7D4F] text-white font-medium px-5 py-2.5 text-sm"
            >
              Falar no WhatsApp 💬
            </a>
          )}
        </div>

        <div className="bg-card-light rounded-xl p-5">
          <p className="font-medium text-olive mb-1">Prefere ver as datas livres primeiro?</p>
          <p className="text-sm text-ink-light/70 mb-3">
            Você também pode consultar a disponibilidade e pedir sua reserva direto por aqui.
          </p>
          <Link to="/disponibilidade" className="rounded-lg bg-gold text-olive-dark font-medium px-5 py-2.5 text-sm">
            Consultar disponibilidade
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
