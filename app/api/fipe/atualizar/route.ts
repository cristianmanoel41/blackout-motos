import { createClient } from "@/lib/supabase/server";
import { tabelaAtual, valor } from "@/lib/fipe-oficial";

export const dynamic = "force-dynamic";

/*
 * ATUALIZA A FIPE DAS MOTOS DO PÁTIO (21/12/2026)
 *
 * A FIPE publica uma tabela nova todo mês, mas o valor ficava
 * salvo na moto do dia em que ela foi vinculada - o selo
 * "abaixo da FIPE" e o limite do Santander podiam estar meses
 * atrasados. A tela do Estoque chama esta rota ao abrir: toda
 * moto ainda não vendida, com vínculo e com mês diferente do
 * mês atual da FIPE, ganha o valor novo do site oficial.
 *
 * No mesmo mês não faz nada (só uma consulta, guardada), então
 * abrir o Estoque várias vezes por dia não pesa.
 */
export async function POST() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "Faça login no sistema para continuar." }, { status: 401 });
  }

  let mes: string;
  try {
    mes = (await tabelaAtual()).mes;
  } catch (erro) {
    console.error(erro);
    return Response.json({ error: "O site da FIPE não respondeu." }, { status: 502 });
  }

  const { data: motos, error } = await supabase
    .from("motorcycles")
    .select("id, status, fipe_marca_codigo, fipe_modelo_codigo, fipe_ano_codigo, fipe_mes_referencia")
    .not("fipe_marca_codigo", "is", null)
    .not("fipe_modelo_codigo", "is", null)
    .not("fipe_ano_codigo", "is", null)
    .neq("status", "vendida");

  if (error) {
    console.error(error);
    return Response.json({ error: "Não foi possível ler o estoque." }, { status: 500 });
  }

  /* "dezembro/2026" (lista de tabelas) e "dezembro de 2026" (valor) são o mesmo mês. */
  const igual = (a?: string | null) =>
    String(a || "").replace(/\s+de\s+|\//g, " ").trim().toLowerCase() ===
    mes.replace(/\s+de\s+|\//g, " ").trim().toLowerCase();

  const atrasadas = (motos || []).filter((m) => !igual(m.fipe_mes_referencia));

  let atualizadas = 0;
  let falharam = 0;

  /* Uma por vez: o site da FIPE recusa muitas consultas juntas. */
  for (const moto of atrasadas) {
    try {
      const novo = await valor(
        String(moto.fipe_marca_codigo),
        String(moto.fipe_modelo_codigo),
        String(moto.fipe_ano_codigo)
      );

      const { error: erroSalvar } = await supabase
        .from("motorcycles")
        .update({
          fipe_valor: novo.valor,
          fipe_mes_referencia: novo.mesReferencia,
          fipe_atualizado_em: new Date().toISOString(),
        })
        .eq("id", moto.id);

      if (erroSalvar) throw erroSalvar;
      atualizadas += 1;
    } catch (erro) {
      console.error("FIPE da moto", moto.id, erro);
      falharam += 1;
    }
  }

  return Response.json({ mes, conferidas: (motos || []).length, atualizadas, falharam });
}
