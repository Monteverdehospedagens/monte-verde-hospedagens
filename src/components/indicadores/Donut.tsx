import { formatarMoeda } from "../../lib/datas";

interface Fatia {
  rotulo: string;
  valor: number;
  cor: string;
}

interface Props {
  fatias: Fatia[];
  tamanho?: number;
}

export default function Donut({ fatias, tamanho = 140 }: Props) {
  const total = fatias.reduce((s, f) => s + f.valor, 0);
  const raio = 48;
  const circunferencia = 2 * Math.PI * raio;
  let acumulado = 0;

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <svg width={tamanho} height={tamanho} viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={raio} fill="none" stroke="#00000010" strokeWidth="16" />
        {total > 0 &&
          fatias.map((f, i) => {
            const fracao = f.valor / total;
            const dash = fracao * circunferencia;
            const offset = -acumulado * circunferencia;
            acumulado += fracao;
            return (
              <circle
                key={i}
                cx="60"
                cy="60"
                r={raio}
                fill="none"
                stroke={f.cor}
                strokeWidth="16"
                strokeDasharray={`${dash} ${circunferencia - dash}`}
                strokeDashoffset={offset}
                transform="rotate(-90 60 60)"
              />
            );
          })}
      </svg>
      <div className="flex-1 min-w-[140px]">
        {fatias.map((f, i) => (
          <div key={i} className="flex items-center justify-between text-xs mb-1">
            <span className="flex items-center gap-1.5 text-ink-light/70">
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: f.cor }} />
              {f.rotulo}
            </span>
            <span className="numeros text-ink-light/80">
              {formatarMoeda(f.valor)} ({total > 0 ? ((f.valor / total) * 100).toFixed(0) : 0}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
