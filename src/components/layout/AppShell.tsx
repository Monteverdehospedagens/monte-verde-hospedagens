import { type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

interface ItemMenu {
  rota: string;
  rotulo: string;
  emoji: string;
  // Itens restritos aparecem só para quem tem o papel "admin"
  somenteAdmin?: boolean;
}

const ITENS: ItemMenu[] = [
  { rota: "/admin/painel", rotulo: "Painel", emoji: "🏠" },
  { rota: "/admin/calendario", rotulo: "Calendário", emoji: "📅" },
  { rota: "/admin/reservas", rotulo: "Reservas", emoji: "🛏️" },
  { rota: "/admin/indicadores", rotulo: "Indicadores", emoji: "📊", somenteAdmin: true },
  { rota: "/admin/hospedes", rotulo: "Hóspedes", emoji: "👥" },
  { rota: "/admin/financeiro", rotulo: "Financeiro", emoji: "💰", somenteAdmin: true },
  { rota: "/admin/quartos", rotulo: "Quartos", emoji: "🗝️" },
  { rota: "/admin/mensagens", rotulo: "Mensagens", emoji: "💬", somenteAdmin: true },
  { rota: "/admin/mapeamento", rotulo: "Mapeamento", emoji: "🧭", somenteAdmin: true },
];

export default function AppShell({ children }: { children: ReactNode }) {
  const { perfil, sair } = useAuth();
  const navigate = useNavigate();
  const local = useLocation();

  const itensVisiveis = ITENS.filter(
    (item) => !item.somenteAdmin || perfil?.papel === "admin"
  );

  // O botão "+ Reserva" fica em quase todas as telas, menos onde não faz
  // sentido criar uma reserva (login, mapeamento).
  const mostrarBotaoReserva = !["/admin/mapeamento", "/admin/reservas", "/admin/mensagens"].includes(
    local.pathname
  );

  // "Modo apresentação" dos Indicadores: tela cheia, sem menus — seção 6.3.
  const emApresentacao =
    local.pathname === "/admin/indicadores" && new URLSearchParams(local.search).get("apresentacao") === "1";

  if (emApresentacao) {
    return <main className="min-h-screen bg-bg-light">{children}</main>;
  }

  async function aoSair() {
    await sair();
    navigate("/admin/painel");
  }

  return (
    <div className="min-h-screen bg-bg-light flex flex-col md:flex-row">
      {/* Menu lateral (computador) */}
      <aside className="hidden md:flex md:w-56 md:flex-col bg-olive text-cream px-3 py-5 gap-1">
        <div className="flex items-center gap-2 px-2 mb-6">
          <img
            src="/marca/icone_dourado_transparente.png"
            alt=""
            className="h-8 w-auto"
          />
          <span className="marca-maiuscula text-sm font-medium">
            Hospedagens
          </span>
        </div>
        {itensVisiveis.map((item) => (
          <NavLink
            key={item.rota}
            to={item.rota}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
                isActive ? "bg-gold text-olive-dark font-medium" : "hover:bg-white/10"
              }`
            }
          >
            <span aria-hidden>{item.emoji}</span>
            {item.rotulo}
          </NavLink>
        ))}
        <button
          onClick={aoSair}
          className="mt-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-cream/70 hover:bg-white/10 text-left"
        >
          <span aria-hidden>🚪</span> Sair
        </button>
      </aside>

      {/* Conteúdo da página */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Botão flutuante "+ Reserva", em quase todas as telas */}
      {mostrarBotaoReserva && (
        <Link
          to="/admin/reservas?nova=1"
          className="fixed right-4 bottom-20 md:bottom-6 z-20 bg-gold text-olive-dark rounded-full shadow-lg px-4 py-3 text-sm font-medium flex items-center gap-1"
        >
          <span aria-hidden>＋</span> Reserva
        </Link>
      )}

      {/* Menu inferior (celular) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card-light border-t border-black/10 flex overflow-x-auto">
        {itensVisiveis.map((item) => (
          <NavLink
            key={item.rota}
            to={item.rota}
            className={({ isActive }) =>
              `flex-1 min-w-[64px] flex flex-col items-center justify-center py-2 text-[11px] gap-0.5 ${
                isActive ? "text-gold font-medium" : "text-ink-light/60"
              }`
            }
          >
            <span className="text-lg" aria-hidden>
              {item.emoji}
            </span>
            {item.rotulo}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
