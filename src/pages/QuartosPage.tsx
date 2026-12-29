import { useEffect, useState, type FormEvent } from "react";
import { formatarMoeda } from "../lib/datas";
import { listarQuartos, salvarQuarto, type Quarto, type TipoQuarto } from "../lib/reservas";
import { supabase } from "../lib/supabase";

const RADIO_DISMISS_KEY = "mv_aviso_quartos_fechado";

type FormularioQuarto = Omit<Quarto, "id"> & { id?: string };

function novoFormulario(): FormularioQuarto {
  return {
    nome: "",
    tipo: "diaria",
    capacidade: 2,
    precos: { "1": 70, "2": 140 },
    semanal: 0,
    mensal: 0,
    limpeza: 0,
    status: "ativo",
    ordem: 0,
    obs: "",
    ical_airbnb_url: "",
    instrucoes_checkin: "",
    publicado_no_site: false,
    fotos: [],
    comodidades: [],
  };
}

export default function QuartosPage() {
  const [quartos, setQuartos] = useState<Quarto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [editando, setEditando] = useState<FormularioQuarto | null>(null);
  const [comodidadesTexto, setComodidadesTexto] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoFechado, setAvisoFechado] = useState(
    () => localStorage.getItem(RADIO_DISMISS_KEY) === "1"
  );
  const [sincronizando, setSincronizando] = useState(false);
  const [resultadoSync, setResultadoSync] = useState<string | null>(null);

  async function sincronizarAirbnb() {
    setSincronizando(true);
    setResultadoSync(null);
    try {
      const { data: sessao } = await supabase.auth.getSession();
      const token = sessao.session?.access_token;
      const resposta = await fetch("/api/cron/sincronizar-airbnb", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const resumo = await resposta.json();
      if (!resposta.ok) {
        setResultadoSync(resumo.erro || "Não foi possível sincronizar agora.");
        return;
      }
      const partes: string[] = [];
      if (resumo.novas) partes.push(`${resumo.novas} nova(s)`);
      if (resumo.atualizadas) partes.push(`${resumo.atualizadas} atualizada(s)`);
      if (resumo.canceladas) partes.push(`${resumo.canceladas} cancelada(s) (sumiram do Airbnb)`);
      if (resumo.conflitos) partes.push(`${resumo.conflitos} com conflito de data`);
      let texto =
        partes.length > 0
          ? `Sincronizado: ${partes.join(", ")}.`
          : resumo.quartosVerificados > 0
          ? "Sincronizado: nenhuma mudança."
          : "Nenhum quarto tem link do Airbnb cadastrado ainda.";
      if (resumo.avisos?.length) texto += " Avisos: " + resumo.avisos.join(" ");
      if (resumo.erros?.length) texto += " Erros: " + resumo.erros.join(" ");
      setResultadoSync(texto);
      await carregar();
    } catch (e: any) {
      setResultadoSync(e.message || "Não foi possível sincronizar agora.");
    } finally {
      setSincronizando(false);
    }
  }

  async function carregar() {
    setCarregando(true);
    try {
      setQuartos(await listarQuartos());
    } catch (e: any) {
      setErro(e.message || "Não foi possível carregar os quartos.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    const canal = supabase
      .channel("quartos-mudancas")
      .on("postgres_changes", { event: "*", schema: "public", table: "quartos" }, () => carregar())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  function abrirEdicao(form: FormularioQuarto) {
    setEditando(form);
    setComodidadesTexto((form.comodidades || []).join(", "));
  }

  function fecharAviso() {
    localStorage.setItem(RADIO_DISMISS_KEY, "1");
    setAvisoFechado(true);
  }

  function atualizarPreco(chave: string, valor: number, form: typeof editando) {
    if (!form) return;
    const precos = { ...form.precos, [chave]: valor };
    setEditando({ ...form, precos });
  }

  function removerPreco(chave: string, form: typeof editando) {
    if (!form) return;
    const precos = { ...form.precos };
    delete precos[chave];
    setEditando({ ...form, precos });
  }

  function adicionarFaixaPreco(form: typeof editando) {
    if (!form) return;
    const chaves = Object.keys(form.precos)
      .map((k) => parseInt(k, 10))
      .filter((n) => !Number.isNaN(n));
    const proxima = (chaves.length > 0 ? Math.max(...chaves) : 0) + 1;
    setEditando({ ...form, precos: { ...form.precos, [String(proxima)]: 0 } });
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!editando) return;
    setSalvando(true);
    setErro(null);
    try {
      const comodidades = comodidadesTexto
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
      await salvarQuarto({ ...editando, comodidades });
      setEditando(null);
      await carregar();
    } catch (e: any) {
      setErro(e.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-4 gap-2">
        <h1 className="titulo-secao text-2xl text-olive">Quartos</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={sincronizarAirbnb}
            disabled={sincronizando}
            className="bg-card-light border border-black/10 rounded-lg px-3 py-2 text-xs font-medium disabled:opacity-60"
          >
            {sincronizando ? "Sincronizando..." : "🔄 Sincronizar Airbnb"}
          </button>
          <button
            onClick={() => abrirEdicao(novoFormulario())}
            className="bg-gold text-olive-dark rounded-lg px-4 py-2 text-sm font-medium"
          >
            + Quarto
          </button>
        </div>
      </div>

      {resultadoSync && (
        <div className="bg-status-checkin/10 text-status-checkin rounded-xl p-3 mb-4 text-xs">
          {resultadoSync}
        </div>
      )}

      {!avisoFechado && (
        <div className="bg-status-checkin/10 text-status-checkin rounded-xl p-4 mb-4 text-sm flex items-start justify-between gap-3">
          <p>
            Confira a quantidade de quartos e kitnetes, a capacidade de cada um e os preços — os
            valores aqui são um modelo inicial, só para começar.
          </p>
          <button onClick={fecharAviso} className="shrink-0 text-xs underline">
            entendi
          </button>
        </div>
      )}

      {erro && (
        <div className="bg-status-checkout/10 text-status-checkout text-sm rounded-lg p-3 mb-4">
          {erro}
        </div>
      )}

      {carregando ? (
        <p className="text-sm text-ink-light/60">Carregando...</p>
      ) : (
        <div className="grid gap-3">
          {quartos.map((q) => (
            <button
              key={q.id}
              onClick={() => abrirEdicao(q)}
              className="text-left bg-card-light rounded-xl p-4 border border-black/5 flex items-center justify-between"
            >
              <div>
                <p className="font-medium text-ink-light flex items-center gap-2">
                  {q.nome}
                  {q.publicado_no_site && (
                    <span className="text-[10px] bg-status-disponivel/15 text-status-disponivel rounded-full px-2 py-0.5">
                      No site
                    </span>
                  )}
                </p>
                <p className="text-xs text-ink-light/60">
                  {q.tipo === "diaria" ? "Por diária" : q.tipo === "mensal" ? "Mensal" : "Kitnete"} ·
                  capacidade {q.capacidade} ·{" "}
                  {q.status === "ativo" ? "ativo" : q.status === "manutencao" ? "manutenção" : "inativo"}
                </p>
              </div>
              <div className="text-right">
                {q.tipo === "diaria" ? (
                  <p className="numeros text-sm text-olive">
                    a partir de {formatarMoeda(Math.min(...Object.values(q.precos || { "1": 0 })))}
                  </p>
                ) : (
                  <p className="numeros text-sm text-olive">{formatarMoeda(q.mensal)}/mês</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {editando && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end md:items-center justify-center">
          <form
            onSubmit={salvar}
            className="bg-card-light rounded-t-2xl md:rounded-2xl w-full md:max-w-lg max-h-[92vh] overflow-y-auto p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between mb-1">
              <h2 className="titulo-secao text-lg text-olive">
                {editando.id ? "Editar quarto" : "Novo quarto"}
              </h2>
              <button type="button" onClick={() => setEditando(null)} className="text-xl text-ink-light/50">
                ✕
              </button>
            </div>

            <label className="text-sm">
              Nome
              <input
                type="text"
                value={editando.nome}
                onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                required
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm">
                Tipo
                <select
                  value={editando.tipo}
                  onChange={(e) => setEditando({ ...editando, tipo: e.target.value as TipoQuarto })}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                >
                  <option value="diaria">Por diária</option>
                  <option value="mensal">Mensal</option>
                  <option value="kitnete">Kitnete</option>
                </select>
              </label>
              <label className="text-sm">
                Capacidade
                <input
                  type="number"
                  min={1}
                  value={editando.capacidade}
                  onChange={(e) =>
                    setEditando({ ...editando, capacidade: Number(e.target.value) })
                  }
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
            </div>

            <div>
              <p className="text-sm mb-1">Preço da diária por nº de hóspedes</p>
              <div className="flex flex-col gap-2">
                {Object.entries(editando.precos || {})
                  .sort((a, b) => Number(a[0]) - Number(b[0]))
                  .map(([chave, valor]) => (
                    <div key={chave} className="flex items-center gap-2">
                      <span className="text-xs text-ink-light/60 w-20">{chave} hóspede(s)</span>
                      <input
                        type="number"
                        min={0}
                        value={valor}
                        onChange={(e) => atualizarPreco(chave, Number(e.target.value), editando)}
                        className="flex-1 rounded-lg border border-black/10 px-3 py-1.5 numeros"
                      />
                      <button
                        type="button"
                        onClick={() => removerPreco(chave, editando)}
                        className="text-ink-light/40 text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                <button
                  type="button"
                  onClick={() => adicionarFaixaPreco(editando)}
                  className="text-xs text-olive underline self-start"
                >
                  + adicionar faixa
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <label className="text-sm">
                Semanal (R$)
                <input
                  type="number"
                  min={0}
                  value={editando.semanal}
                  onChange={(e) => setEditando({ ...editando, semanal: Number(e.target.value) })}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
              <label className="text-sm">
                Mensal (R$)
                <input
                  type="number"
                  min={0}
                  value={editando.mensal}
                  onChange={(e) => setEditando({ ...editando, mensal: Number(e.target.value) })}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
              <label className="text-sm">
                Limpeza (R$)
                <input
                  type="number"
                  min={0}
                  value={editando.limpeza}
                  onChange={(e) => setEditando({ ...editando, limpeza: Number(e.target.value) })}
                  className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
                />
              </label>
            </div>

            <label className="text-sm">
              Situação
              <select
                value={editando.status}
                onChange={(e) => setEditando({ ...editando, status: e.target.value as Quarto["status"] })}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              >
                <option value="ativo">Ativo</option>
                <option value="manutencao">Em manutenção</option>
                <option value="inativo">Inativo</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-sm bg-status-disponivelBg rounded-lg px-3 py-2.5">
              <input
                type="checkbox"
                checked={editando.publicado_no_site}
                onChange={(e) => setEditando({ ...editando, publicado_no_site: e.target.checked })}
              />
              Publicar no site público (hóspedes podem ver e pedir reserva deste quarto)
            </label>

            <label className="text-sm">
              Comodidades (separadas por vírgula)
              <input
                type="text"
                value={comodidadesTexto}
                onChange={(e) => setComodidadesTexto(e.target.value)}
                placeholder="Ex.: Wi-Fi, Ar-condicionado, Frigobar"
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              />
              <span className="text-xs text-ink-light/50">Aparecem como selinhos na página do quarto no site.</span>
            </label>

            <label className="text-sm">
              Link do calendário do Airbnb (importar)
              <input
                type="text"
                value={editando.ical_airbnb_url || ""}
                onChange={(e) => setEditando({ ...editando, ical_airbnb_url: e.target.value })}
                placeholder="Cole aqui o link .ics do anúncio no Airbnb"
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              />
              <span className="text-xs text-ink-light/50">
                No Airbnb: Calendário → Disponibilidade → Conectar calendários → Exportar calendário.
              </span>
            </label>

            {editando.id && (
              <div className="text-sm bg-black/5 rounded-lg p-3">
                <p className="mb-1">Link deste quarto pra colar no Airbnb (exportar):</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/api/ical/${editando.id}.ics`}
                    className="flex-1 rounded-lg border border-black/10 px-2 py-1.5 text-xs bg-white"
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard.writeText(`${window.location.origin}/api/ical/${editando.id}.ics`)
                    }
                    className="text-xs bg-olive text-cream rounded-lg px-3 py-1.5 shrink-0"
                  >
                    Copiar
                  </button>
                </div>
                <p className="text-xs text-ink-light/50 mt-1">
                  Cole esse link no Airbnb em "Importar calendário". Ele mostra só as datas ocupadas, sem nome nem
                  valor do hóspede. O Airbnb só atualiza o calendário importado a cada ~3 horas — nesse intervalo
                  existe um pequeno risco de reserva dupla.
                </p>
              </div>
            )}

            <label className="text-sm">
              Instruções de check-in (vão no WhatsApp automático do dia da chegada)
              <textarea
                value={editando.instrucoes_checkin || ""}
                onChange={(e) => setEditando({ ...editando, instrucoes_checkin: e.target.value })}
                placeholder="Ex.: A chave está no cofre ao lado da porta, senha 1234. Wi-Fi: MonteVerde / senha pousada2026."
                rows={3}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              />
              <span className="text-xs text-ink-light/50">
                Some automaticamente junto com a mensagem de boas-vindas que o hóspede recebe no dia da chegada.
              </span>
            </label>

            <label className="text-sm">
              Observações
              <textarea
                value={editando.obs || ""}
                onChange={(e) => setEditando({ ...editando, obs: e.target.value })}
                rows={2}
                className="w-full mt-1 rounded-lg border border-black/10 px-3 py-2"
              />
            </label>

            {erro && <p className="text-sm text-status-checkout">{erro}</p>}

            <button
              type="submit"
              disabled={salvando}
              className="bg-gold text-olive-dark rounded-lg py-3 font-medium mt-1 disabled:opacity-60"
            >
              {salvando ? "Salvando..." : "Salvar quarto"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
