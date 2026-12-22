interface Ponto {
  rotulo: string;
  barra1: number;
  barra2?: number;
  linha?: number;
}

interface Props {
  dados: Ponto[];
  corBarra1: string;
  corBarra2?: string;
  corLinha?: string;
  referenciaHorizontal?: number;
  formatar: (v: number) => string;
  altura?: number;
}

// Gráfico de barras (1 ou 2 séries) com uma linha opcional por cima e uma
// referência horizontal tracejada opcional — usado nos blocos "Faturamento,
// despesas e lucro" e "Ponto de equilíbrio" dos Indicadores.
export default function GraficoMensal({
  dados,
  corBarra1,
  corBarra2,
  corLinha,
  referenciaHorizontal,
  formatar,
  altura = 180,
}: Props) {
  if (dados.length === 0) return <p className="text-xs text-ink-light/50">Sem dados.</p>;

  const largura = Math.max(320, dados.length * 56);
  const margemEsquerda = 8;
  const margemBaixo = 20;
  const alturaUtil = altura - margemBaixo - 10;

  const valores = dados.flatMap((d) => [d.barra1, d.barra2 || 0, d.linha || 0]);
  const maximo = Math.max(...valores, referenciaHorizontal || 0, 1);

  function y(valor: number) {
    return 10 + alturaUtil - (valor / maximo) * alturaUtil;
  }

  const passo = (largura - margemEsquerda) / dados.length;
  const temBarra2 = dados.some((d) => d.barra2 !== undefined);
  const larguraBarra = temBarra2 ? passo * 0.32 : passo * 0.5;

  const pontosLinha = dados
    .map((d, i) => {
      if (d.linha === undefined) return null;
      const cx = margemEsquerda + passo * i + passo / 2;
      return `${cx},${y(d.linha)}`;
    })
    .filter(Boolean)
    .join(" ");

  return (
    <div className="overflow-x-auto">
      <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`}>
        {referenciaHorizontal !== undefined && (
          <line
            x1={0}
            x2={largura}
            y1={y(referenciaHorizontal)}
            y2={y(referenciaHorizontal)}
            stroke="#B5653A"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
        )}

        {dados.map((d, i) => {
          const cx = margemEsquerda + passo * i + passo / 2;
          return (
            <g key={i}>
              <rect
                x={cx - (temBarra2 ? larguraBarra + 2 : larguraBarra / 2)}
                y={y(d.barra1)}
                width={larguraBarra}
                height={Math.max(0, y(0) - y(d.barra1))}
                fill={corBarra1}
                rx="2"
              />
              {d.barra2 !== undefined && (
                <rect
                  x={cx + 2}
                  y={y(d.barra2)}
                  width={larguraBarra}
                  height={Math.max(0, y(0) - y(d.barra2))}
                  fill={corBarra2 || "#B5653A"}
                  rx="2"
                />
              )}
              <text x={cx} y={altura - 4} fontSize="9" textAnchor="middle" fill="#6b6b63">
                {d.rotulo}
              </text>
            </g>
          );
        })}

        {pontosLinha && <polyline points={pontosLinha} fill="none" stroke={corLinha || "#D9902F"} strokeWidth="2" />}
        {dados.map((d, i) => {
          if (d.linha === undefined) return null;
          const cx = margemEsquerda + passo * i + passo / 2;
          return <circle key={i} cx={cx} cy={y(d.linha)} r="2.5" fill={corLinha || "#D9902F"} />;
        })}
      </svg>
      <p className="text-[10px] text-ink-light/40 mt-1">
        {formatar(maximo)} no topo do gráfico
      </p>
    </div>
  );
}
