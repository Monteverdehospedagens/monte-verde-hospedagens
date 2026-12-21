interface Props {
  titulo: string;
  etapa: string;
}

// Página provisória: mostra que a seção já existe na navegação,
// mas ainda vai ser construída numa próxima etapa.
export default function PlaceholderPage({ titulo, etapa }: Props) {
  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="titulo-secao text-2xl text-olive mb-2">{titulo}</h1>
      <div className="bg-card-light rounded-xl p-5 border border-black/5">
        <p className="text-ink-light/80">
          Esta parte ainda está em construção. Ela será feita em{" "}
          <strong>{etapa}</strong>.
        </p>
      </div>
    </div>
  );
}
