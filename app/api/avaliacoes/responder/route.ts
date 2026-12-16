import { recusarSemLogin } from "@/lib/supabase/exigir-login";
import {
  emoldurar,
  instrucoes,
  primeiroNome,
  respostaPronta,
  type PedidoDeResposta,
} from "@/lib/dados/resposta-avaliacao";

/*
 * Escreve a resposta de uma avaliação do Google.
 *
 * Só escreve: quem publica é a loja, depois de ler. A OpenAI
 * recebe o primeiro nome, as estrelas e o texto - o que já está
 * público no Google - e nada do cadastro do cliente.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function daIA(pedido: PedidoDeResposta): Promise<string | null> {
  const chave = process.env.OPENAI_API_KEY;
  if (!chave) return null;

  const avaliacao = JSON.stringify({
    nome: primeiroNome(pedido.nome),
    estrelas: pedido.estrelas,
    avaliacao: pedido.texto || "(só deu as estrelas, sem escrever nada)",
    escreva_diferente_desta: pedido.anterior || undefined,
  });

  try {
    const resposta = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${chave}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          { role: "system", content: instrucoes(pedido.estrelas) },
          { role: "user", content: avaliacao },
        ],
        response_format: { type: "json_object" },
        temperature: 0.8,
        max_tokens: 400,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!resposta.ok) {
      console.error("[avaliações] OpenAI respondeu", resposta.status);
      return null;
    }

    const corpo = await resposta.json();
    const conteudo = JSON.parse(corpo?.choices?.[0]?.message?.content || "{}");

    const miolo = String(conteudo?.resposta || "").trim().slice(0, 1400);
    return miolo ? emoldurar(pedido.nome, miolo) : null;
  } catch (erro) {
    console.error("[avaliações] OpenAI falhou:", (erro as Error)?.message);
    return null;
  }
}

export async function POST(requisicao: Request) {
  const semLogin = await recusarSemLogin();
  if (semLogin) return semLogin;

  const corpo = await requisicao.json().catch(() => null);
  const estrelas = Number(corpo?.estrelas);

  if (!Number.isInteger(estrelas) || estrelas < 1 || estrelas > 5) {
    return Response.json(
      { error: "Marque quantas estrelas o cliente deu." },
      { status: 400 }
    );
  }

  const pedido: PedidoDeResposta = {
    nome: String(corpo?.nome || "").trim().slice(0, 80),
    estrelas,
    texto: String(corpo?.texto || "").trim().slice(0, 4000),
    anterior: String(corpo?.anterior || "").trim().slice(0, 1500),
  };

  const escrita = await daIA(pedido);

  return Response.json({
    resposta: escrita || respostaPronta(pedido),
    pronta: !escrita,
  });
}
