// Cálculo automático do valor da reserva — regras da seção 5.2 do prompt.
import { diferencaDias } from "./datas";

export interface PrecosQuarto {
  precos: Record<string, number>;
  semanal: number;
  mensal: number;
  limpeza: number;
}

export interface ResultadoCalculo {
  noites: number;
  diaria: number;
  valor: number;
  valorLiquido: number;
  detalhamento: string;
}

// Acha a diária certa: preço exato para o nº de hóspedes, ou o maior preço
// cadastrado até esse número; acima do máximo cadastrado, usa o último preço.
function precoParaHospedes(precos: Record<string, number>, numHospedes: number): number {
  const chaves = Object.keys(precos || {})
    .map((chave) => parseInt(chave, 10))
    .filter((numero) => !Number.isNaN(numero))
    .sort((a, b) => a - b);

  if (chaves.length === 0) return 0;

  let escolhida = chaves[0];
  for (const chave of chaves) {
    if (chave <= numHospedes) escolhida = chave;
  }
  return precos[String(escolhida)] ?? 0;
}

export function calcularValorReserva(params: {
  checkin: string;
  checkout: string;
  numHospedes: number;
  quarto: PrecosQuarto;
  cobraLimpeza: boolean;
  desconto: number;
  canal: string;
  comissaoPct: number;
}): ResultadoCalculo {
  const { checkin, checkout, numHospedes, quarto, cobraLimpeza, desconto, canal, comissaoPct } =
    params;

  const noites = Math.max(0, diferencaDias(checkin, checkout));
  const diaria = precoParaHospedes(quarto.precos, numHospedes);

  let valor = 0;
  let detalhamento = "";

  if (noites >= 28 && quarto.mensal > 0) {
    valor = quarto.mensal * (noites / 30);
    detalhamento = `Valor mensal de R$ ${quarto.mensal.toFixed(2)} (proporcional a ${noites} dia(s))`;
  } else if (noites >= 7 && quarto.semanal > 0) {
    const semanas = Math.floor(noites / 7);
    const restantes = noites % 7;
    valor = semanas * quarto.semanal + restantes * diaria;
    detalhamento =
      restantes > 0
        ? `${semanas} semana(s) × R$ ${quarto.semanal.toFixed(2)} + ${restantes} diária(s) × R$ ${diaria.toFixed(2)} (${numHospedes} hósp.)`
        : `${semanas} semana(s) × R$ ${quarto.semanal.toFixed(2)}`;
  } else {
    valor = noites * diaria;
    detalhamento = `${noites} diária(s) × R$ ${diaria.toFixed(2)} (${numHospedes} hósp.)`;
  }

  if (cobraLimpeza && quarto.limpeza > 0) {
    valor += quarto.limpeza;
    detalhamento += ` + limpeza R$ ${quarto.limpeza.toFixed(2)}`;
  }
  if (desconto > 0) {
    valor -= desconto;
    detalhamento += ` − desconto R$ ${desconto.toFixed(2)}`;
  }

  valor = Math.max(0, Math.round(valor * 100) / 100);

  let valorLiquido = valor;
  if ((canal === "Airbnb" || canal === "Booking") && comissaoPct > 0) {
    valorLiquido = Math.round(valor * (1 - comissaoPct / 100) * 100) / 100;
    detalhamento += ` · líquido R$ ${valorLiquido.toFixed(2)} após ${comissaoPct}% de comissão`;
  }

  return { noites, diaria, valor, valorLiquido, detalhamento };
}
