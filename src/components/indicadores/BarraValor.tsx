import { formatarMoeda } from "../../lib/datas";

interface Props {
  rotulo: string;
  valor: number;
  maximo: number;
  cor?: string;
  formatoPct?: boolean;
}

export default function BarraValor({ rotulo, valor, maximo, cor = "#7E9C6E", formatoPct }: Props) {
  const pct = maximo > 0 ? Math.min(100, (valor / maximo) * 100) : 0;
  return (
    <div className="mb-2">
      <div className="flex items-center justify-between text-xs mb-0.5">
        <span className="text-ink-light/70">{rotulo}</span>
        <span className="numeros text-ink-light/80">{formatoPct ? `${valor.toFixed(1)}%` : formatarMoeda(valor)}</span>
      </div>
      <div className="h-2 rounded-full bg-black/5 overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: cor }} />
      </div>
    </div>
  );
}
