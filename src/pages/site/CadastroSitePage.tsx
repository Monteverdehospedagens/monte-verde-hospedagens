import { useEffect, useState, type FormEvent } from "react";
import SiteLayout from "./SiteLayout";
import { enviarFichaCadastroSite } from "../../lib/sitePublico";

const CAMPO = "w-full rounded-lg border border-black/10 px-3 py-2 text-sm bg-white";
const RO = "block text-xs text-ink-light/60 mb-1";

export default function CadastroSitePage() {
  const [dados, setDados] = useState({
    nome: "",
    cpf: "",
    nascimento: "",
    whatsapp: "",
    email: "",
    nacionalidade: "",
    profissao: "",
    endereco: "",
    cidade: "",
    dataPrevistaChegada: "",
    dataPrevistaSaida: "",
    acompanhantes: "",
    placa: "",
    motivoViagem: "",
    comoConheceu: "",
    obs: "",
  });
  const [consentimento, setConsentimento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    document.title = "Ficha de cadastro — Monte Verde Hospedagens";
  }, []);

  function campo(chave: keyof typeof dados, valor: string) {
    setDados((d) => ({ ...d, [chave]: valor }));
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await enviarFichaCadastroSite({
        nome: dados.nome,
        cpf: dados.cpf,
        nascimento: dados.nascimento || null,
        whatsapp: dados.whatsapp,
        email: dados.email,
        nacionalidade: dados.nacionalidade,
        profissao: dados.profissao,
        endereco: dados.endereco,
        cidade: dados.cidade,
        dataPrevistaChegada: dados.dataPrevistaChegada || null,
        dataPrevistaSaida: dados.dataPrevistaSaida || null,
        acompanhantes: dados.acompanhantes,
        placa: dados.placa,
        motivoViagem: dados.motivoViagem,
        comoConheceu: dados.comoConheceu,
        obs: dados.obs,
        consentimento,
      });
      setSucesso(true);
    } catch (e2) {
      setErro(e2 instanceof Error ? e2.message : "Não foi possível enviar a ficha.");
    } finally {
      setEnviando(false);
    }
  }

  if (sucesso) {
    return (
      <SiteLayout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <p className="text-3xl mb-3">✅</p>
          <p className="font-medium text-olive text-lg mb-1">Ficha recebida!</p>
          <p className="text-sm text-ink-light/70">Obrigado por preencher seus dados. Te esperamos na Monte Verde!</p>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="max-w-xl mx-auto px-4 py-10">
        <h1 className="titulo-secao text-3xl text-olive mb-2">Ficha de cadastro</h1>
        <p className="text-sm text-ink-light/70 mb-6">
          Preencha seus dados pra agilizar o check-in. Se você já tem cadastro com a gente (pelo CPF ou WhatsApp), ele
          só é atualizado.
        </p>

        <form onSubmit={enviar} className="grid gap-3">
          <div>
            <label className={RO}>Nome completo *</label>
            <input required value={dados.nome} onChange={(e) => campo("nome", e.target.value)} className={CAMPO} />
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className={RO}>CPF ou passaporte *</label>
              <input required value={dados.cpf} onChange={(e) => campo("cpf", e.target.value)} className={CAMPO} />
            </div>
            <div>
              <label className={RO}>Nascimento</label>
              <input type="date" value={dados.nascimento} onChange={(e) => campo("nascimento", e.target.value)} className={CAMPO} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className={RO}>WhatsApp (com DDD) *</label>
              <input required value={dados.whatsapp} onChange={(e) => campo("whatsapp", e.target.value)} className={CAMPO} />
            </div>
            <div>
              <label className={RO}>E-mail</label>
              <input type="email" value={dados.email} onChange={(e) => campo("email", e.target.value)} className={CAMPO} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className={RO}>Nacionalidade</label>
              <input value={dados.nacionalidade} onChange={(e) => campo("nacionalidade", e.target.value)} className={CAMPO} />
            </div>
            <div>
              <label className={RO}>Profissão</label>
              <input value={dados.profissao} onChange={(e) => campo("profissao", e.target.value)} className={CAMPO} />
            </div>
          </div>

          <div>
            <label className={RO}>Endereço</label>
            <input value={dados.endereco} onChange={(e) => campo("endereco", e.target.value)} className={CAMPO} />
          </div>

          <div>
            <label className={RO}>Cidade/UF *</label>
            <input required value={dados.cidade} onChange={(e) => campo("cidade", e.target.value)} className={CAMPO} />
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className={RO}>Chegada prevista</label>
              <input type="date" value={dados.dataPrevistaChegada} onChange={(e) => campo("dataPrevistaChegada", e.target.value)} className={CAMPO} />
            </div>
            <div>
              <label className={RO}>Saída prevista</label>
              <input type="date" value={dados.dataPrevistaSaida} onChange={(e) => campo("dataPrevistaSaida", e.target.value)} className={CAMPO} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className={RO}>Acompanhantes</label>
              <input
                value={dados.acompanhantes}
                onChange={(e) => campo("acompanhantes", e.target.value)}
                placeholder="Nomes, se houver"
                className={CAMPO}
              />
            </div>
            <div>
              <label className={RO}>Placa do veículo</label>
              <input value={dados.placa} onChange={(e) => campo("placa", e.target.value)} className={CAMPO} />
            </div>
          </div>

          <div>
            <label className={RO}>Motivo da viagem</label>
            <input value={dados.motivoViagem} onChange={(e) => campo("motivoViagem", e.target.value)} className={CAMPO} />
          </div>

          <div>
            <label className={RO}>Como conheceu a pousada?</label>
            <input value={dados.comoConheceu} onChange={(e) => campo("comoConheceu", e.target.value)} className={CAMPO} />
          </div>

          <div>
            <label className={RO}>Observações</label>
            <textarea value={dados.obs} onChange={(e) => campo("obs", e.target.value)} rows={3} className={CAMPO} />
          </div>

          <label className="flex items-start gap-2 text-xs text-ink-light/70 mt-1">
            <input
              type="checkbox"
              required
              checked={consentimento}
              onChange={(e) => setConsentimento(e.target.checked)}
              className="mt-0.5"
            />
            Concordo que meus dados sejam usados pela pousada para fins de hospedagem (LGPD).
          </label>

          {erro && <p className="text-sm text-status-checkout bg-status-checkout/10 rounded-lg px-3 py-2">{erro}</p>}

          <button
            type="submit"
            disabled={enviando}
            className="rounded-lg bg-gold text-olive-dark font-medium py-2.5 text-sm disabled:opacity-60"
          >
            {enviando ? "Enviando..." : "Enviar ficha"}
          </button>
        </form>
      </div>
    </SiteLayout>
  );
}
