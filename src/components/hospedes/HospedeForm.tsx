import { useState, type FormEvent } from "react";
import { atualizarHospede, criarHospede, type DadosHospede, type Hospede } from "../../lib/hospedes";

interface Props {
  hospede?: Hospede;
  nomeInicial?: string;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export default function HospedeForm({ hospede, nomeInicial, aoFechar, aoSalvar }: Props) {
  const [dados, setDados] = useState<DadosHospede>({
    nome: hospede?.nome || nomeInicial || "",
    cpf: hospede?.cpf || "",
    nascimento: hospede?.nascimento || "",
    whatsapp: hospede?.whatsapp || "",
    email: hospede?.email || "",
    nacionalidade: hospede?.nacionalidade || "",
    profissao: hospede?.profissao || "",
    endereco: hospede?.endereco || "",
    cidade: hospede?.cidade || "",
    placa: hospede?.placa || "",
    como_conheceu: hospede?.como_conheceu || "",
    obs: hospede?.obs || "",
    acompanhantes: hospede?.acompanhantes || "",
    motivo_viagem: hospede?.motivo_viagem || "",
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  function campo(chave: keyof DadosHospede, rotulo: string, tipo = "text") {
    return (
      <div>
        <label className="text-xs text-ink-light/60">{rotulo}</label>
        <input
          type={tipo}
          value={(dados[chave] as string) || ""}
          onChange={(e) => setDados((d) => ({ ...d, [chave]: e.target.value }))}
          className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
        />
      </div>
    );
  }

  async function aoSubmeter(e: FormEvent) {
    e.preventDefault();
    setErro("");
    if (!dados.nome.trim()) {
      setErro("Informe o nome.");
      return;
    }
    setSalvando(true);
    try {
      if (hospede) {
        await atualizarHospede(hospede.id, dados);
      } else {
        await criarHospede(dados);
      }
      aoSalvar();
      aoFechar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50 p-0 md:p-4">
      <div className="bg-bg w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="titulo-secao text-lg text-olive">{hospede ? "Editar cadastro" : "Novo cadastro"}</h2>
          <button onClick={aoFechar} className="text-ink-light/50 text-sm">
            Fechar
          </button>
        </div>

        <form onSubmit={aoSubmeter} className="space-y-3">
          {campo("nome", "Nome completo")}
          <div className="grid grid-cols-2 gap-3">
            {campo("whatsapp", "WhatsApp")}
            {campo("cpf", "CPF")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {campo("nascimento", "Nascimento", "date")}
            {campo("email", "E-mail")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {campo("nacionalidade", "Nacionalidade")}
            {campo("profissao", "Profissão")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {campo("cidade", "Cidade")}
            {campo("placa", "Placa do carro")}
          </div>
          {campo("endereco", "Endereço")}
          {campo("como_conheceu", "Como conheceu a pousada")}
          <div className="grid grid-cols-2 gap-3">
            {campo("acompanhantes", "Acompanhantes")}
            {campo("motivo_viagem", "Motivo da viagem")}
          </div>
          <div>
            <label className="text-xs text-ink-light/60">Observações</label>
            <textarea
              value={dados.obs || ""}
              onChange={(e) => setDados((d) => ({ ...d, obs: e.target.value }))}
              className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
              rows={2}
            />
          </div>

          {erro && <p className="text-xs text-red-600">{erro}</p>}

          <button
            type="submit"
            disabled={salvando}
            className="w-full bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
          >
            {salvando ? "Salvando..." : "Salvar cadastro"}
          </button>
        </form>
      </div>
    </div>
  );
}
