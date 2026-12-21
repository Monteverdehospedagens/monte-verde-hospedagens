import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import AppShell from "./components/layout/AppShell";
import LoginPage from "./pages/LoginPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import MapeamentoPage from "./pages/MapeamentoPage";

function Carregando() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-light">
      <p className="text-ink-light/60">Carregando...</p>
    </div>
  );
}

export default function App() {
  const { carregando, usuario } = useAuth();

  if (carregando) return <Carregando />;

  if (!usuario) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/painel" replace />} />
        <Route
          path="/painel"
          element={<PlaceholderPage titulo="Painel" etapa="Etapa 5" />}
        />
        <Route
          path="/calendario"
          element={<PlaceholderPage titulo="Calendário" etapa="Etapa 2" />}
        />
        <Route
          path="/reservas"
          element={<PlaceholderPage titulo="Reservas" etapa="Etapa 2" />}
        />
        <Route
          path="/indicadores"
          element={<PlaceholderPage titulo="Indicadores" etapa="Etapa 5" />}
        />
        <Route
          path="/hospedes"
          element={<PlaceholderPage titulo="Hóspedes" etapa="Etapa 4" />}
        />
        <Route
          path="/financeiro"
          element={<PlaceholderPage titulo="Financeiro" etapa="Etapa 3" />}
        />
        <Route
          path="/quartos"
          element={<PlaceholderPage titulo="Quartos" etapa="Etapa 2" />}
        />
        <Route path="/mapeamento" element={<MapeamentoPage />} />
        <Route path="*" element={<Navigate to="/painel" replace />} />
      </Routes>
    </AppShell>
  );
}
