import { createClient } from "@supabase/supabase-js";

// Essas duas informações vêm do arquivo .env (que você mesma vai criar
// a partir do .env.example, com os dados do seu projeto no Supabase).
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  // Isso só aparece no console do navegador (F12), para ajudar a identificar
  // esquecimento de configuração — não trava o site.
  console.warn(
    "Atenção: variáveis VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY não configuradas."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
