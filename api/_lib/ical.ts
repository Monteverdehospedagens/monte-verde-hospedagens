// Leitura e escrita de arquivos iCal (.ics) — sem depender de nenhuma
// biblioteca externa, só texto mesmo. Usado pela importação e pela
// exportação de reservas do Airbnb (seção 8 do prompt).

export interface EventoICS {
  uid: string;
  inicio: string; // "YYYY-MM-DD"
  fim: string; // "YYYY-MM-DD"
}

// Converte "20260115" ou "20260115T140000Z" em "2026-01-15".
function dataICSParaISO(valor: string): string | null {
  const soDigitos = valor.replace(/[^0-9]/g, "").slice(0, 8);
  if (soDigitos.length !== 8) return null;
  const ano = soDigitos.slice(0, 4);
  const mes = soDigitos.slice(4, 6);
  const dia = soDigitos.slice(6, 8);
  return `${ano}-${mes}-${dia}`;
}

// Converte "2026-01-15" em "20260115" (formato de data inteira do iCal).
function isoParaDataICS(iso: string): string {
  return iso.replace(/-/g, "");
}

// Lê um arquivo .ics e devolve os eventos (datas de chegada/saída e UID).
// Faz o "desdobramento" de linhas quebradas (regra do formato iCal: uma
// linha de continuação começa com espaço ou tab e deve ser colada na
// linha anterior).
export function lerEventosICS(textoICS: string): EventoICS[] {
  const linhasCruas = textoICS.split(/\r\n|\n|\r/);
  const linhas: string[] = [];
  for (const linha of linhasCruas) {
    if ((linha.startsWith(" ") || linha.startsWith("\t")) && linhas.length > 0) {
      linhas[linhas.length - 1] += linha.slice(1);
    } else {
      linhas.push(linha);
    }
  }

  const eventos: EventoICS[] = [];
  let dentroDeEvento = false;
  let uidAtual: string | null = null;
  let inicioAtual: string | null = null;
  let fimAtual: string | null = null;

  for (const linha of linhas) {
    if (linha === "BEGIN:VEVENT") {
      dentroDeEvento = true;
      uidAtual = null;
      inicioAtual = null;
      fimAtual = null;
      continue;
    }
    if (linha === "END:VEVENT") {
      if (dentroDeEvento && uidAtual && inicioAtual && fimAtual) {
        eventos.push({ uid: uidAtual, inicio: inicioAtual, fim: fimAtual });
      }
      dentroDeEvento = false;
      continue;
    }
    if (!dentroDeEvento) continue;

    const posicaoDoisPontos = linha.indexOf(":");
    if (posicaoDoisPontos === -1) continue;
    const chaveComParametros = linha.slice(0, posicaoDoisPontos);
    const valor = linha.slice(posicaoDoisPontos + 1).trim();
    const chave = chaveComParametros.split(";")[0].trim().toUpperCase();

    if (chave === "UID") uidAtual = valor;
    if (chave === "DTSTART") inicioAtual = dataICSParaISO(valor);
    if (chave === "DTEND") fimAtual = dataICSParaISO(valor);
  }

  return eventos;
}

// Gera o texto de um arquivo .ics público (exportação), com datas de
// bloqueio e sem nenhum dado pessoal do hóspede.
export function gerarICS(eventos: EventoICS[], nomeCalendario: string): string {
  const linhas: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Monte Verde Hospedagens//Painel//PT",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${nomeCalendario}`,
  ];

  for (const evento of eventos) {
    linhas.push(
      "BEGIN:VEVENT",
      `UID:${evento.uid}`,
      `DTSTART;VALUE=DATE:${isoParaDataICS(evento.inicio)}`,
      `DTEND;VALUE=DATE:${isoParaDataICS(evento.fim)}`,
      "SUMMARY:Reservado",
      "END:VEVENT"
    );
  }

  linhas.push("END:VCALENDAR");
  return linhas.join("\r\n");
}
