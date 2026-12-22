import { useState } from "react";
import { classificarLancamento } from "../../lib/classificacaoFinanceira";
import { importarLancamentos, type DadosLancamento } from "../../lib/financeiro";
import { interpretarData, interpretarValor, parseCSV } from "../../lib/csv";
import { formatarMoeda } from "../../lib/datas";

interface Props {
  aoFechar: () => void;
  aoImportar: () => void;
}

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function ImportarCSV({ aoFechar, aoImportar }: Props) {
  const [linhas, setLinhas] = useState<DadosLancamento[] | null>(null);
  const [ignoradas, setIgnoradas] = useState(0);
  const [nomeArquivo, setNomeArquivo] = useState("");
  const [erro, setErro] = useState("");
  const [importando, setImportando] = useState(false);
  const [feito, setFeito] = useState(false);

  function aoEscolherArquivo(arquivo: File) {
    setErro("");
    setNomeArquivo(arquivo.name);
    const leitor = new FileReader();
    leitor.onload = () => {
      try {
        const texto = String(leitor.result || "");
        const tabela = parseCSV(texto);
        if (tabela.length < 2) {
          setErro("O arquivo está vazio ou só tem o cabeçalho.");
          return;
        }
        const cabecalho = tabela[0].map(normalizar);
        const idxData = cabecalho.findIndex((c) => c === "data");
        const idxDescricao = cabecalho.findIndex((c) => c === "descricao" || c === "descricao ");
        const idxEntrada = cabecalho.findIndex((c) => c === "entrada");
        const idxSaida = cabecalho.findIndex((c) => c === "saida");

        if (idxData === -1 || idxDescricao === -1 || (idxEntrada === -1 && idxSaida === -1)) {
          setErro(
            'O arquivo precisa ter as colunas "data", "descricao" e ao menos uma das colunas "entrada" ou "saida".'
          );
          return;
        }

        const prontos: DadosLancamento[] = [];
        let semData = 0;
        for (const linha of tabela.slice(1)) {
          const dataTexto = linha[idxData] || "";
          const descricao = (linha[idxDescricao] || "").trim();
          const dataIso = interpretarData(dataTexto);
          const valorEntrada = idxEntrada >= 0 ? interpretarValor(linha[idxEntrada] || "") : 0;
          const valorSaida = idxSaida >= 0 ? interpretarValor(linha[idxSaida] || "") : 0;

          if (!dataIso || !descricao || (valorEntrada <= 0 && valorSaida <= 0)) {
            semData++;
            continue;
          }

          if (valorEntrada > 0) {
            const classif = classificarLancamento(descricao, "entrada");
            prontos.push({
              data: dataIso,
              descricao,
              valor: valorEntrada,
              tipo: classif.tipo,
              categoria: classif.categoria,
              canal: classif.canal,
            });
          }
          if (valorSaida > 0) {
            const classif = classificarLancamento(descricao, "saida");
            prontos.push({
              data: dataIso,
              descricao,
              valor: valorSaida,
              tipo: classif.tipo,
              categoria: classif.categoria,
              canal: classif.canal,
            });
          }
        }

        setLinhas(prontos);
        setIgnoradas(semData);
      } catch {
        setErro("Não consegui ler esse arquivo. Confira se é um CSV exportado do Excel ou Google Sheets.");
      }
    };
    leitor.readAsText(arquivo, "utf-8");
  }

  async function confirmarImportacao() {
    if (!linhas || linhas.length === 0) return;
    setImportando(true);
    try {
      await importarLancamentos(linhas);
      setFeito(true);
      aoImportar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível importar.");
    } finally {
      setImportando(false);
    }
  }

  const totalEntrada = (linhas || [])
    .filter((l) => l.tipo === "entrada")
    .reduce((s, l) => s + l.valor, 0);
  const totalSaida = (linhas || [])
    .filter((l) => l.tipo !== "entrada")
    .reduce((s, l) => s + l.valor, 0);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50">
      <div className="bg-bg w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="titulo-secao text-lg text-olive">Importar planilha (CSV)</h2>
          <button onClick={aoFechar} className="text-ink-light/50 text-sm">
            Fechar
          </button>
        </div>

        {feito ? (
          <div className="text-center py-4">
            <p className="text-3xl mb-2">✅</p>
            <p className="text-sm text-ink-light/80 mb-4">Lançamentos importados com sucesso!</p>
            <button onClick={aoFechar} className="bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium">
              Fechar
            </button>
          </div>
        ) : (
          <>
            <p className="text-xs text-ink-light/60 mb-3">
              No Excel ou Google Sheets, salve a planilha do mês como <strong>CSV</strong> com estas colunas:{" "}
              <span className="numeros">data, descricao, entrada, saida</span> (uma linha por lançamento; deixe a
              coluna que não se aplica em branco).
            </p>

            <label className="block bg-card-light border-2 border-dashed border-black/15 rounded-xl p-6 text-center cursor-pointer mb-3">
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const arquivo = e.target.files?.[0];
                  if (arquivo) aoEscolherArquivo(arquivo);
                }}
              />
              <span className="text-sm text-ink-light/70">
                {nomeArquivo ? nomeArquivo : "Toque para escolher o arquivo CSV"}
              </span>
            </label>

            {erro && <p className="text-xs text-red-600 mb-3">{erro}</p>}

            {linhas && (
              <div className="bg-card-light rounded-xl p-3 mb-3 text-sm">
                <p className="mb-1">
                  <strong>{linhas.length}</strong> lançamento(s) prontos pra importar
                  {ignoradas > 0 ? ` (${ignoradas} linha(s) ignorada(s) por falta de dado)` : ""}.
                </p>
                <p className="text-status-ocupado">Entradas: {formatarMoeda(totalEntrada)}</p>
                <p className="text-status-checkout">Saídas/retiradas/poupança: {formatarMoeda(totalSaida)}</p>
                <p className="text-xs text-ink-light/50 mt-1">
                  A categoria/canal de cada um é sugerido automaticamente — dá pra ajustar depois, lançamento por
                  lançamento, se precisar.
                </p>
              </div>
            )}

            {linhas && linhas.length > 0 && (
              <button
                onClick={confirmarImportacao}
                disabled={importando}
                className="w-full bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
              >
                {importando ? "Importando..." : `Confirmar importação de ${linhas.length} lançamento(s)`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
