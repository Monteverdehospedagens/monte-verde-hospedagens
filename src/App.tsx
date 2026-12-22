import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import { supabaseConfigurado } from "./lib/supabase";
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

// Aparece no lugar da tela em branco quando o site ainda não está recebendo
// o endereço/chave do Supabase (variáveis de ambiente VITE_SUPABASE_URL e
// VITE_SUPABASE_ANON_KEY faltando na Vercel).
function ConfiguracaoFaltando() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-light px-4">
      <div className="w-full max-w-md bg-card-light rounded-2xl shadow-sm p-8">
        <h1 className="titulo-secao text-xl text-olive mb-3">
          Falta configurar o banco de dados
        </h1>
        <p className="text-sm text-ink-light/80 mb-3">
          O site ainda não está recebendo o endereço do Supabase. Na Vercel,
          vá em <strong>Settings → Environment Variables</strong> do projeto e
          adicione duas variáveis:
        </p>
        <ul className="text-sm text-ink-light/80 list-disc list-inside mb-3 space-y-1">
          <li>
            <code className="numeros">VITE_SUPABASE_URL</code>
          </li>
          <li>
            <code className="numeros">VITE_SUPABASE_ANON_KEY</code>
          </li>
        </ul>
        <p className="text-sm text-ink-light/80">
          Os valores ficam no Supabase, em{" "}
          <strong>Project Settings → API</strong> ("Project URL" e "anon
          public"). Depois de salvar, é preciso publicar de novo (Redeploy).
        </p>
      </div>
    </div>
  );
}

export default function App() {
  const { carregando, usuario } = useAuth();

  if (!supabaseConfigurado) return <ConfiguracaoFaltando />;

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
