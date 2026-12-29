// Tela "Mensagens": deixa a Brenda editar os textos das mensagens
// automáticas de WhatsApp e os dados da pousada (WhatsApp, e-mail, Pix,
// endereço) direto no painel, sem precisar entrar no Supabase.
import { useEffect, useState } from "react";
import {
  CHAVES_DADOS_POUSADA,
  CHAVES_MODELOS_WHATSAPP,
  listarConfigs,
  salvarConfig,
} from "../lib/config";

const CAMPOS_POUSADA: { chave: string; rotulo: string; placeholder: string }[] = [
  { chave: "pousada_whatsapp", rotulo: "WhatsApp da pousada", placeholder: "Ex.: 5531995671829" },
  { chave: "pousada_email", rotulo: "E-mail pra receber os avisos", placeholder: "Ex.: monteverde487@gmail.com" },
  { chave: "pousada_pix", rotulo: "Chave Pix", placeholder: "CPF, CNPJ, telefone, e-mail ou chave aleatória" },
  { chave: "pousada_endereco", rotulo: "Endereço da pousada", placeholder: "Ex.: Rua Roraima, 69 — Monte Verde, Itabirito/MG" },
];

const CAMPOS_MODELOS: { chave: string; rotulo: string; variaveis: string }[] = [
  {
    chave: "modelo_whatsapp_confirmacao",
    rotulo: "Confirmação da reserva (pro hóspede)",
    variaveis: "{nome} {quarto} {hospedes} {checkin} {checkout} {hora_checkin} {hora_checkout} {valor} {pix} {endereco}",
  },
  {
    chave: "modelo_whatsapp_recusa",
    rotulo: "Pedido recusado (pro hóspede)",
    variaveis: "{nome} {quarto} {checkin} {checkout}",
  },
  {
    chave: "modelo_whatsapp_chegada",
    rotulo: "Boas-vindas no dia da chegada (pro hóspede)",
    variaveis: "{nome} {quarto} {hora_checkin} {endereco} — e as instruções de check-in do quarto entram sozinhas",
  },
  {
    chave: "modelo_whatsapp_despedida",
    rotulo: "Agradecimento no dia da saída (pro hóspede)",
    variaveis: "{nome}",
  },
  {
    chave: "modelo_whatsapp_aviso_novo_pedido",
    rotulo: "Aviso de pedido novo (só pra você)",
    variaveis: "{nome} {quarto} {checkin} {checkout} {hospedes}",
  },
  {
    chave: "modelo_whatsapp_resumo_diario",
    rotulo: "Resumo diário (só pra você)",
    variaveis: "{lista_chegadas} {lista_saidas} {total_confirmadas}",
  },
];

export default function MensagensPage() {
  const [valores, setValores] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(true);
  const [salvandoChave, setSalvandoChave] = useState<string | null>(null);
  const [salvoChave, setSalvoChave] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const dados = await listarConfigs([...CHAVES_DADOS_POUSADA, ...CHAVES_MODELOS_WHATSAPP]);
        setValores(dados);
      } catch (e: any) {
        setErro(e.message || "Não foi possível carregar.");
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  async function aoSalvar(chave: string) {
    setSalvandoChave(chave);
    setErro(null);
    try {
      await salvarConfig(chave, valores[chave] || "");
      setSalvoChave(chave);
      setTimeout(() => setSalvoChave((atual) => (atual === chave ? null : atual)), 2000);
    } catch (e: any) {
      setErro(e.message || "Não foi possível salvar.");
    } finally {
      setSalvandoChave(null);
    }
  }

  if (carregando) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <p className="text-sm text-ink-light/60">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto pb-24">
      <h1 className="titulo-secao text-2xl text-olive mb-1">Mensagens</h1>
      <p className="text-sm text-ink-light/70 mb-6">
        Edite aqui os dados da pousada e os textos que o sistema manda sozinho pelo WhatsApp. As
        palavrinhas entre chaves (tipo <code className="numeros">{"{nome}"}</code>) o sistema troca
        sozinho na hora de enviar — não apague os colchetes, só pode mudar o texto ao redor.
      </p>

      {erro && (
        <p className="bg-status-checkout/10 text-status-checkout rounded-lg px-3 py-2 text-sm mb-4">{erro}</p>
      )}

      <h2 className="titulo-secao text-lg text-olive mb-2">Dados da pousada</h2>
      <div className="grid gap-3 mb-8">
        {CAMPOS_POUSADA.map((campo) => (
          <div key={campo.chave} className="bg-card-light rounded-xl p-3 border border-black/5">
            <label className="text-sm font-medium text-ink-light">{campo.rotulo}</label>
            <div className="flex gap-2 mt-1">
              <input
                type="text"
                value={valores[campo.chave] || ""}
                onChange={(e) => setValores({ ...valores, [campo.chave]: e.target.value })}
                placeholder={campo.placeholder}
                className="flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm"
              />
              <button
                onClick={() => aoSalvar(campo.chave)}
                disabled={salvandoChave === campo.chave}
                className="bg-gold text-olive-dark rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap disabled:opacity-60"
              >
                {salvandoChave === campo.chave ? "Salvando..." : salvoChave === campo.chave ? "Salvo ✓" : "Salvar"}
              </button>
            </div>
          </div>
        ))}
      </div>

      <h2 className="titulo-secao text-lg text-olive mb-2">Textos das mensagens automáticas</h2>
      <div className="grid gap-3">
        {CAMPOS_MODELOS.map((campo) => (
          <div key={campo.chave} className="bg-card-light rounded-xl p-3 border border-black/5">
            <label className="text-sm font-medium text-ink-light">{campo.rotulo}</label>
            <textarea
              value={valores[campo.chave] || ""}
              onChange={(e) => setValores({ ...valores, [campo.chave]: e.target.value })}
              rows={4}
              className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2 text-sm"
            />
            <p className="text-xs text-ink-light/50 mt-1 mb-2">Palavrinhas disponíveis: {campo.variaveis}</p>
            <button
              onClick={() => aoSalvar(campo.chave)}
              disabled={salvandoChave === campo.chave}
              className="bg-gold text-olive-dark rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-60"
            >
              {salvandoChave === campo.chave ? "Salvando..." : salvoChave === campo.chave ? "Salvo ✓" : "Salvar"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
