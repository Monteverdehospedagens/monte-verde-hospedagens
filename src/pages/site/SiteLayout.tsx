import { type ReactNode, useState } from "react";
import { Link, NavLink } from "react-router-dom";

const LINKS = [
  { to: "/", rotulo: "Início" },
  { to: "/quartos", rotulo: "Quartos" },
  { to: "/disponibilidade", rotulo: "Disponibilidade" },
  { to: "/como-chegar", rotulo: "Como chegar" },
  { to: "/contato", rotulo: "Contato" },
];

export default function SiteLayout({ children }: { children: ReactNode }) {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <div className="min-h-screen bg-bg-light flex flex-col">
      <header className="bg-olive text-cream sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" onClick={() => setMenuAberto(false)}>
            <img src="/marca/icone_dourado_transparente.png" alt="" className="h-9 w-auto" />
            <span className="marca-maiuscula text-sm font-medium">Monte Verde</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm transition ${isActive ? "bg-gold text-olive-dark font-medium" : "hover:bg-white/10"}`
                }
              >
                {link.rotulo}
              </NavLink>
            ))}
            <Link
              to="/disponibilidade"
              className="ml-2 rounded-lg bg-gold text-olive-dark px-4 py-2 text-sm font-medium"
            >
              Reservar
            </Link>
          </nav>

          <button
            className="md:hidden text-2xl leading-none"
            onClick={() => setMenuAberto((v) => !v)}
            aria-label="Abrir menu"
          >
            {menuAberto ? "✕" : "☰"}
          </button>
        </div>

        {menuAberto && (
          <nav className="md:hidden flex flex-col px-4 pb-3 gap-1">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={() => setMenuAberto(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm ${isActive ? "bg-gold text-olive-dark font-medium" : "hover:bg-white/10"}`
                }
              >
                {link.rotulo}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-olive-dark text-cream/70 text-sm">
        <div className="max-w-5xl mx-auto px-4 py-8 grid gap-6 md:grid-cols-3">
          <div>
            <p className="marca-maiuscula text-cream text-sm mb-2">Monte Verde Hospedagens</p>
            <p>Itabirito, Minas Gerais</p>
          </div>
          <div className="flex flex-col gap-1">
            {LINKS.map((link) => (
              <Link key={link.to} to={link.to} className="hover:text-cream">
                {link.rotulo}
              </Link>
            ))}
            <Link to="/cadastro" className="hover:text-cream">
              Ficha de cadastro
            </Link>
          </div>
          <div>
            <Link to="/admin" className="hover:text-cream text-xs">
              Acesso da equipe
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
