import { type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import { supabaseConfigurado } from "./lib/supabase";
import AppShell from "./components/layout/AppShell";
import LoginPage from "./pages/LoginPage";
import MapeamentoPage from "./pages/MapeamentoPage";
import MensagensPage from "./pages/MensagensPage";
import QuartosPage from "./pages/QuartosPage";
import ReservasPage from "./pages/ReservasPage";
import CalendarioPage from "./pages/CalendarioPage";
import FinanceiroPage from "./pages/FinanceiroPage";
import HospedesPage from "./pages/HospedesPage";
import PainelPage from "./pages/PainelPage";
import IndicadoresPage from "./pages/IndicadoresPage";
import InicioPage from "./pages/site/InicioPage";
import QuartosSitePage from "./pages/site/QuartosSitePage";
import DisponibilidadePage from "./pages/site/DisponibilidadePage";
import ComoChegarPage from "./pages/site/ComoChegarPage";
import ContatoPage from "./pages/site/ContatoPage";
import CadastroSitePage from "./pages/site/CadastroSitePage";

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

// Protege as telas do painel administrativo (/admin/...): sem login, mostra
// a tela de entrar; com login, mostra a tela pedida dentro do menu (AppShell).
function Protegido({ children }: { children: ReactNode }) {
  const { carregando, usuario } = useAuth();
  if (carregando) return <Carregando />;
  if (!usuario) return <LoginPage />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  if (!supabaseConfigurado) return <ConfiguracaoFaltando />;

  return (
    <Routes>
      {/* Site público — qualquer pessoa pode ver, sem login */}
      <Route path="/" element={<InicioPage />} />
      <Route path="/quartos" element={<QuartosSitePage />} />
      <Route path="/disponibilidade" element={<DisponibilidadePage />} />
      <Route path="/como-chegar" element={<ComoChegarPage />} />
      <Route path="/contato" element={<ContatoPage />} />
      <Route path="/cadastro" element={<CadastroSitePage />} />

      {/* Painel administrativo — exige login */}
      <Route path="/admin" element={<Navigate to="/admin/painel" replace />} />
      <Route path="/admin/painel" element={<Protegido><PainelPage /></Protegido>} />
      <Route path="/admin/calendario" element={<Protegido><CalendarioPage /></Protegido>} />
      <Route path="/admin/reservas" element={<Protegido><ReservasPage /></Protegido>} />
      <Route path="/admin/indicadores" element={<Protegido><IndicadoresPage /></Protegido>} />
      <Route path="/admin/hospedes" element={<Protegido><HospedesPage /></Protegido>} />
      <Route path="/admin/financeiro" element={<Protegido><FinanceiroPage /></Protegido>} />
      <Route path="/admin/quartos" element={<Protegido><QuartosPage /></Protegido>} />
      <Route path="/admin/mensagens" element={<Protegido><MensagensPage /></Protegido>} />
      <Route path="/admin/mapeamento" element={<Protegido><MapeamentoPage /></Protegido>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
