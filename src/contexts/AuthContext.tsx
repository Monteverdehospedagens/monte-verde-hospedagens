import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

// Papel do usuário dentro do sistema (controla o que cada pessoa pode ver/fazer)
export type Papel = "admin" | "recepcao";

export interface Perfil {
  id: string;
  nome: string;
  papel: Papel;
}

interface AuthContextValue {
  carregando: boolean;
  usuario: User | null;
  sessao: Session | null;
  perfil: Perfil | null;
  entrar: (email: string, senha: string) => Promise<{ erro: string | null }>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  // Busca o perfil (nome e papel: admin ou recepção) na tabela "perfis"
  async function buscarPerfil(userId: string) {
    const { data, error } = await supabase
      .from("perfis")
      .select("id, nome, papel")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error("Erro ao buscar perfil:", error.message);
      setPerfil(null);
      return;
    }
    setPerfil(data as Perfil | null);
  }

  useEffect(() => {
    // 1) Verifica se já existe uma sessão salva (usuário continua logado).
    // O .catch garante que a tela nunca fique "carregando" para sempre caso
    // a conexão com o Supabase falhe por algum motivo.
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        setSessao(data.session);
        if (data.session?.user) {
          await buscarPerfil(data.session.user.id);
        }
      })
      .catch((erro) => {
        console.error("Erro ao verificar sessão:", erro);
      })
      .finally(() => {
        setCarregando(false);
      });

    // 2) Fica "escutando" mudanças de login/logout em tempo real
    const { data: assinatura } = supabase.auth.onAuthStateChange(
      async (_evento, novaSessao) => {
        setSessao(novaSessao);
        if (novaSessao?.user) {
          await buscarPerfil(novaSessao.user.id);
        } else {
          setPerfil(null);
        }
      }
    );

    return () => {
      assinatura.subscription.unsubscribe();
    };
  }, []);

  async function entrar(email: string, senha: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    });
    if (error) {
      return { erro: traduzErro(error.message) };
    }
    return { erro: null };
  }

  async function sair() {
    await supabase.auth.signOut();
  }

  const valor: AuthContextValue = {
    carregando,
    usuario: sessao?.user ?? null,
    sessao,
    perfil,
    entrar,
    sair,
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error("useAuth precisa ser usado dentro de um <AuthProvider>");
  }
  return contexto;
}

// Traduz as mensagens de erro mais comuns do Supabase para português simples
function traduzErro(mensagem: string): string {
  if (mensagem.includes("Invalid login credentials")) {
    return "E-mail ou senha incorretos.";
  }
  if (mensagem.includes("Email not confirmed")) {
    return "E-mail ainda não confirmado.";
  }
  return "Não foi possível entrar. Verifique sua conexão e tente de novo.";
}
