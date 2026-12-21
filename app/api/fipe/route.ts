import { NextRequest } from "next/server";
import { recusarSemLogin } from "@/lib/supabase/exigir-login";
import { anos, marcas, modelos, valor } from "@/lib/fipe-oficial";

export const dynamic = "force-dynamic";

/*
 * Ponte entre a ficha da moto e o site oficial da FIPE
 * (lib/fipe-oficial.ts). Só para quem está logado.
 *
 *   ?o=marcas
 *   ?o=modelos&marca=192
 *   ?o=anos&marca=192&modelo=11671
 *   ?o=valor&marca=192&modelo=11671&ano=2026-1
 */
export async function GET(pedido: NextRequest) {
  const semLogin = await recusarSemLogin();
  if (semLogin) return semLogin;

  const p = pedido.nextUrl.searchParams;
  const o = p.get("o");
  const marca = p.get("marca") || "";
  const modelo = p.get("modelo") || "";
  const ano = p.get("ano") || "";

  try {
    if (o === "marcas") return Response.json(await marcas());
    if (o === "modelos" && marca) return Response.json(await modelos(marca));
    if (o === "anos" && marca && modelo) return Response.json(await anos(marca, modelo));
    if (o === "valor" && marca && modelo && ano) return Response.json(await valor(marca, modelo, ano));
    return Response.json({ error: "Pedido inválido." }, { status: 400 });
  } catch (erro) {
    console.error(erro);
    return Response.json(
      { error: "O site da FIPE não respondeu. Tente de novo em instantes." },
      { status: 502 }
    );
  }
}
