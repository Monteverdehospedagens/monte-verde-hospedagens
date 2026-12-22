import { createClient } from "@supabase/supabase-js";

// Essas duas informações vêm das variáveis de ambiente (configuradas na
// Vercel, ou no arquivo .env quando rodando no computador), com os dados
// do projeto no Supabase.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

// Verdadeiro quando as duas variáveis realmente existem. É usado pelo App
// para mostrar uma tela explicando o problema, em vez de uma tela em
// branco, quando a configuração está faltando.
export const supabaseConfigurado = Boolean(supabaseUrl && supabaseAnonKey);

if (!supabaseConfigurado) {
  // Isso aparece no console do navegador (F12), para ajudar a identificar
  // esquecimento de configuração.
  console.warn(
    "Atenção: variáveis VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY não configuradas."
  );
}

// Quando a configuração real não existe, usamos um endereço de mentira só
// para o createClient não quebrar o site inteiro (o que causaria uma tela
// em branco). A tela de aviso (supabaseConfigurado === false) impede que
// esse cliente "de mentira" seja realmente usado para buscar dados.
export const supabase = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseAnonKey || "chave-ausente"
);
