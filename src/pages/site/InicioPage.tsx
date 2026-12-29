import { useEffect } from "react";
import { Link } from "react-router-dom";
import SiteLayout from "./SiteLayout";

export default function InicioPage() {
  useEffect(() => {
    document.title = "Monte Verde Hospedagens — Pousada em Itabirito, MG";
  }, []);

  return (
    <SiteLayout>
      <section className="bg-olive text-cream">
        <div className="max-w-5xl mx-auto px-4 py-16 md:py-24 text-center flex flex-col items-center">
          <img src="/marca/icone_dourado_transparente.png" alt="" className="h-20 w-auto mb-5" />
          <h1 className="titulo-secao text-4xl md:text-5xl text-gold mb-3">Monte Verde Hospedagens</h1>
          <p className="text-cream/80 max-w-lg mb-8">
            Uma pousada simples e aconchegante em Itabirito, Minas Gerais — quartos, kitnetes e aluguéis por
            temporada, perto de tudo o que você veio ver.
          </p>
          <Link
            to="/disponibilidade"
            className="rounded-lg bg-gold text-olive-dark font-medium px-6 py-3 text-sm"
          >
            Consultar disponibilidade
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 py-12 grid gap-6 md:grid-cols-3">
        <div className="bg-card-light rounded-xl p-5 text-center">
          <p className="text-3xl mb-2">🛏️</p>
          <p className="font-medium text-olive mb-1">Quartos por diária</p>
          <p className="text-sm text-ink-light/70">Prontos pra quem está de passagem, por uma ou mais noites.</p>
        </div>
        <div className="bg-card-light rounded-xl p-5 text-center">
          <p className="text-3xl mb-2">🗝️</p>
          <p className="font-medium text-olive mb-1">Kitnetes</p>
          <p className="text-sm text-ink-light/70">Independência e praticidade, por semana ou por mês.</p>
        </div>
        <div className="bg-card-light rounded-xl p-5 text-center">
          <p className="text-3xl mb-2">📍</p>
          <p className="font-medium text-olive mb-1">Bem localizada</p>
          <p className="text-sm text-ink-light/70">No bairro Monte Verde, em Itabirito — fácil de chegar.</p>
        </div>
      </section>

      <section className="bg-card-light">
        <div className="max-w-5xl mx-auto px-4 py-12 text-center">
          <h2 className="titulo-secao text-2xl text-olive mb-3">Conheça os quartos</h2>
          <p className="text-sm text-ink-light/70 mb-6 max-w-md mx-auto">
            Veja capacidade, preços e o que cada quarto ou kitnete oferece.
          </p>
          <Link to="/quartos" className="rounded-lg bg-olive text-cream px-5 py-2.5 text-sm font-medium">
            Ver quartos
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
