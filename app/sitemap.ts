import type { MetadataRoute } from "next";
import { estoqueDoSite } from "@/lib/dados/estoque-site";
import type { MotoSite } from "@/lib/dados/moto-site";
import { paginasComMoto } from "@/lib/dados/paginas-seo";

/*
 * O mapa do site para os buscadores.
 *
 * As páginas de moto entram uma a uma, com o endereço que o
 * cliente vê. Moto vendida sai do estoque e some daqui na
 * mesma hora - o Google não fica insistindo num link morto.
 *
 * As páginas de busca (/seminovas/honda, /seminovas/160cc...)
 * entram só quando têm moto hoje.
 *
 * As telas do sistema (dashboard, caixa, vendas) nunca entram:
 * são privadas e o robots.txt já as bloqueia.
 *
 * A DATA DE CADA PÁGINA
 *
 * Antes toda página saía com "alterada agora", a cada visita do
 * robô. O Google percebe que a data é sempre a do momento e passa
 * a ignorá-la. Agora a data é a de verdade: a última alteração da
 * moto (se a migração 0048 rodou) ou o dia em que ela entrou.
 * Página institucional fica sem data - ela quase nunca muda.
 */

export const dynamic = "force-dynamic";

/*
 * O endereço do site. A variável manda; o valor abaixo é o
 * domínio da loja, usado quando ela não está definida.
 *
 * Ele precisa bater com o domínio que o visitante digitou:
 * endereço errado aqui faz o Google indexar um site que
 * ninguém acessa.
 */
const ENDERECO = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://blackoutmotos.com.br"
).replace(/\/+$/, "");

function dataDaMoto(moto: MotoSite): Date | undefined {
  const texto = moto.atualizado_em || moto.data_entrada;
  if (!texto) return undefined;
  const data = new Date(texto);
  return Number.isNaN(data.getTime()) ? undefined : data;
}

function maisRecente(motos: MotoSite[]): Date | undefined {
  let maior: Date | undefined;
  motos.forEach((moto) => {
    const data = dataDaMoto(moto);
    if (data && (!maior || data > maior)) maior = data;
  });
  return maior;
}

const FIXAS: { url: string; prioridade: number; segueEstoque?: boolean }[] = [
  { url: "/", prioridade: 1, segueEstoque: true },
  { url: "/estoque", prioridade: 0.9, segueEstoque: true },
  { url: "/encontre-sua-moto", prioridade: 0.7 },
  { url: "/financiamento", prioridade: 0.7 },
  { url: "/compramos-sua-moto", prioridade: 0.7 },
  { url: "/sobre", prioridade: 0.6 },
  { url: "/contato", prioridade: 0.6 },
  { url: "/regiao", prioridade: 0.7, segueEstoque: true },
  { url: "/privacidade", prioridade: 0.2 },
  { url: "/termos", prioridade: 0.2 },
];

function paginasFixas(ultimaDoEstoque?: Date): MetadataRoute.Sitemap {
  return FIXAS.map((pagina) => ({
    url: `${ENDERECO}${pagina.url}`,
    lastModified: pagina.segueEstoque ? ultimaDoEstoque : undefined,
    changeFrequency: pagina.segueEstoque ? ("daily" as const) : ("monthly" as const),
    priority: pagina.prioridade,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const { motos, slugs, falhou } = await estoqueDoSite();

    /* Banco fora: só as fixas, sem fingir que o estoque sumiu. */
    if (falhou) return paginasFixas();

    const dasMotos = motos.map((moto) => ({
      url: `${ENDERECO}/estoque/${slugs[moto.id]}`,
      lastModified: dataDaMoto(moto),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

    const deBusca = paginasComMoto(motos).map(({ pagina }) => ({
      url: `${ENDERECO}/seminovas/${pagina.slug}`,
      lastModified: maisRecente(motos.filter(pagina.combina)),
      changeFrequency: "daily" as const,
      priority: 0.75,
    }));

    return [...paginasFixas(maisRecente(motos)), ...deBusca, ...dasMotos];
  } catch {
    /*
     * Se o banco não responder, o mapa sai só com as páginas
     * fixas em vez de a rota inteira falhar.
     */
    return paginasFixas();
  }
}
