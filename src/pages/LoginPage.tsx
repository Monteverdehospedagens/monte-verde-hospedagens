import { useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";

export default function LoginPage() {
  const { entrar } = useAuth();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    const resultado = await entrar(email, senha);
    setEnviando(false);
    if (resultado.erro) {
      setErro(resultado.erro);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-light px-4">
      <div className="w-full max-w-sm bg-card-light rounded-2xl shadow-sm p-8">
        <div className="flex flex-col items-center mb-6">
          <img
            src="/marca/icone_dourado_transparente.png"
            alt="Monte Verde Hospedagens"
            className="h-16 w-auto mb-3"
          />
          <h1 className="titulo-secao text-xl text-olive text-center">
            Monte Verde Hospedagens
          </h1>
          <p className="text-sm text-ink-light/70 mt-1">
            Entre com seu e-mail e senha
          </p>
        </div>

        <form onSubmit={aoEnviar} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm mb-1" htmlFor="email">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-black/10 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          <div>
            <label className="block text-sm mb-1" htmlFor="senha">
              Senha
            </label>
            <input
              id="senha"
              type="password"
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="w-full rounded-lg border border-black/10 px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          {erro && (
            <p className="text-sm text-status-checkout bg-status-checkout/10 rounded-lg px-3 py-2">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="mt-2 rounded-lg bg-olive text-cream font-medium py-2.5 hover:bg-olive-dark transition disabled:opacity-60"
          >
            {enviando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
