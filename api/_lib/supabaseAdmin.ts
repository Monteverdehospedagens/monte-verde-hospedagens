// Cliente do Supabase com a chave de serviço (service role) — só pode ser
// usado aqui, do lado do servidor (dentro de api/), nunca no código do
// navegador. Essa chave ignora o RLS, por isso as funções que a usam
// cuidam sozinhas de nunca devolver dado pessoal pra quem não deve ver.
import { createClient } from "@supabase/supabase-js";

export function criarClienteAdmin() {
  const url = process.env.VITE_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) {
    throw new Error(
      "Faltam variáveis de ambiente no servidor: VITE_SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
