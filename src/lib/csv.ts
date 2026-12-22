// Leitor simples de CSV, pensado pro Excel/Google Sheets em português
// (que costuma exportar separado por ";" e usa vírgula como decimal).
// Não dependemos de nenhuma biblioteca externa pra isso.

export function detectarSeparador(primeiraLinha: string): string {
  const pontoEVirgula = (primeiraLinha.match(/;/g) || []).length;
  const virgula = (primeiraLinha.match(/,/g) || []).length;
  return pontoEVirgula >= virgula ? ";" : ",";
}

// Interpreta um texto CSV respeitando aspas (campos com separador ou
// aspas dentro do valor). Retorna uma lista de linhas, cada uma uma
// lista de colunas (texto puro, sem aspas).
export function parseCSV(texto: string): string[][] {
  const linhasBrutas = texto.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim() !== "");
  if (linhasBrutas.length === 0) return [];
  const separador = detectarSeparador(linhasBrutas[0]);

  return linhasBrutas.map((linha) => {
    const colunas: string[] = [];
    let atual = "";
    let dentroDeAspas = false;
    for (let i = 0; i < linha.length; i++) {
      const c = linha[i];
      if (dentroDeAspas) {
        if (c === '"' && linha[i + 1] === '"') {
          atual += '"';
          i++;
        } else if (c === '"') {
          dentroDeAspas = false;
        } else {
          atual += c;
        }
      } else if (c === '"') {
        dentroDeAspas = true;
      } else if (c === separador) {
        colunas.push(atual.trim());
        atual = "";
      } else {
        atual += c;
      }
    }
    colunas.push(atual.trim());
    return colunas;
  });
}

// Converte um texto de valor monetário (ex.: "1.234,56" ou "1234.56")
// em número, decidindo o formato pela presença de vírgula.
export function interpretarValor(texto: string): number {
  const limpo = texto.replace(/[R$\s]/g, "");
  if (!limpo) return 0;
  if (limpo.includes(",")) {
    return Number(limpo.replace(/\./g, "").replace(",", ".")) || 0;
  }
  return Number(limpo) || 0;
}

// Aceita "AAAA-MM-DD" ou "DD/MM/AAAA" e devolve sempre "AAAA-MM-DD".
export function interpretarData(texto: string): string | null {
  const limpo = texto.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return limpo;
  const match = limpo.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (match) {
    const [, dia, mes, anoCru] = match;
    const ano = anoCru.length === 2 ? `20${anoCru}` : anoCru;
    return `${ano}-${mes.padStart(2, "0")}-${dia.padStart(2, "0")}`;
  }
  return null;
}
