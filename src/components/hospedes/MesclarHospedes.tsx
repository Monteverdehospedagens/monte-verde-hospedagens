import { useState } from "react";
import { mesclarHospedes, type Hospede } from "../../lib/hospedes";

interface Props {
  hospedePrincipal: Hospede;
  hospedes: Hospede[];
  aoFechar: () => void;
  aoMesclar: () => void;
}

export default function MesclarHospedes({ hospedePrincipal, hospedes, aoFechar, aoMesclar }: Props) {
  const [duplicadoId, setDuplicadoId] = useState("");
  const [mesclando, setMesclando] = useState(false);
  const [erro, setErro] = useState("");

  const opcoes = hospedes.filter((h) => h.id !== hospedePrincipal.id);

  async function confirmar() {
    if (!duplicadoId) {
      setErro("Escolha o cadastro duplicado.");
      return;
    }
    setMesclando(true);
    try {
      await mesclarHospedes(hospedePrincipal.id, duplicadoId);
      aoMesclar();
      aoFechar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível mesclar.");
    } finally {
      setMesclando(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50 p-0 md:p-4">
      <div className="bg-bg w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="titulo-secao text-lg text-olive">Mesclar hóspedes</h2>
          <button onClick={aoFechar} className="text-ink-light/50 text-sm">
            Fechar
          </button>
        </div>

        <p className="text-sm text-ink-light/70 mb-3">
          Vai manter o cadastro de <strong>{hospedePrincipal.nome}</strong>. Escolha o cadastro duplicado (escrito
          diferente) que deve ser juntado a ele — as reservas dele passam pra cá, e o nome antigo fica guardado
          como apelido.
        </p>

        <select
          value={duplicadoId}
          onChange={(e) => setDuplicadoId(e.target.value)}
          className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm mb-3"
        >
          <option value="">Selecione o cadastro duplicado...</option>
          {opcoes.map((h) => (
            <option key={h.id} value={h.id}>
              {h.nome}
            </option>
          ))}
        </select>

        {erro && <p className="text-xs text-red-600 mb-3">{erro}</p>}

        <button
          onClick={confirmar}
          disabled={mesclando}
          className="w-full bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
        >
          {mesclando ? "Mesclando..." : "Confirmar mesclagem"}
        </button>
      </div>
    </div>
  );
}
