"use server";

import { refresh, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ETIQUETA_PAGINAS } from "@/lib/dados/google-busca";

/*
 * "Conferir agora" (pedido de 21/12/2026): joga fora a
 * conferência guardada das páginas no Google e a tela já volta
 * com a nova, sem esperar o dia seguinte.
 *
 * Cada conferência pergunta ao Google sobre todas as páginas do
 * sitemap (56 hoje); o limite gratuito é 2.000 por dia, então
 * dá para clicar dezenas de vezes. Só para quem está logado: a
 * ação do servidor também pode ser chamada de fora da tela.
 */
export async function conferirPaginasAgora() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false };

  updateTag(ETIQUETA_PAGINAS);
  refresh();
  return { ok: true };
}
