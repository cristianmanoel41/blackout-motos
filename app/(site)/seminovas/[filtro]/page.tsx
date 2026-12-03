import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { estoqueDoSite } from "@/lib/dados/estoque-site";
import { paginaPorSlug } from "@/lib/dados/paginas-seo";
import CardMoto from "@/components/v2/CardMoto";
import AtalhosDeBusca from "@/components/v2/AtalhosDeBusca";
import AvisarNovidades from "@/components/site/AvisarNovidades";
import { IconeWhatsApp } from "@/components/site/IconeWhatsApp";
import { CONVITE_GERAL, LOJA, linkWhatsApp } from "@/lib/dados/loja";
import {
  ENDERECO_DO_SITE,
  anoDaMoto,
  linkDaFicha,
  modelosDoEstoque,
  nomeDaMoto,
} from "@/lib/dados/moto-site";

/*
 * Uma página de busca: "Honda seminovas", "Motos 160 cc",
 * "Motos até R$ 15 mil". As regras de quais existem e o texto
 * de cada uma ficam em lib/dados/paginas-seo.ts.
 *
 * Marca que a loja não tem mais cai no "não encontrada". As
 * faixas fixas (tipo, cilindrada, preço) sempre abrem; vazias,
 * pedem ao Google para não indexar até chegar moto.
 */

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ filtro: string }>;
}): Promise<Metadata> {
  const { filtro } = await params;
  const { motos, fotos } = await estoqueDoSite();
  const pagina = paginaPorSlug(motos, filtro);

  if (!pagina) return { title: "Página não encontrada" };

  const dela = motos.filter(pagina.combina);
  const capa = dela.map((moto) => fotos.capas[moto.id]).find(Boolean);

  return {
    title: pagina.titulo,
    description: pagina.descricao,
    alternates: { canonical: `/seminovas/${pagina.slug}` },
    robots: dela.length > 0 ? undefined : { index: false, follow: true },
    openGraph: {
      title: pagina.titulo,
      description: pagina.descricao,
      images: capa ? [capa] : undefined,
    },
  };
}

export default async function PaginaDeBuscaPage({
  params,
}: {
  params: Promise<{ filtro: string }>;
}) {
  const { filtro } = await params;
  const { motos, fotos, slugs } = await estoqueDoSite();
  const pagina = paginaPorSlug(motos, filtro);

  if (!pagina) notFound();

  const dela = motos.filter(pagina.combina);

  const endereco = `${ENDERECO_DO_SITE}/seminovas/${pagina.slug}`;

  /* O modelo fica dentro da marca no caminho: Estoque > Honda > CG 160. */
  const daMarca =
    pagina.grupo === "modelo" && pagina.marca
      ? paginaPorSlug(motos, pagina.marca)
      : null;

  const dadosEstruturados = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: pagina.h1,
      description: pagina.descricao,
      url: endereco,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: dela.length,
        itemListElement: dela.map((moto, posicao) => ({
          "@type": "ListItem",
          position: posicao + 1,
          url: linkDaFicha(slugs[moto.id]),
          name: `${nomeDaMoto(moto)} ${anoDaMoto(moto)}`,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${ENDERECO_DO_SITE}/` },
        { "@type": "ListItem", position: 2, name: "Estoque", item: `${ENDERECO_DO_SITE}/estoque` },
        ...(daMarca
          ? [{ "@type": "ListItem", position: 3, name: daMarca.h1, item: `${ENDERECO_DO_SITE}/seminovas/${daMarca.slug}` }]
          : []),
        { "@type": "ListItem", position: daMarca ? 4 : 3, name: pagina.h1, item: endereco },
      ],
    },
  ];

  return (
    <>
      <main className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(dadosEstruturados).replace(/</g, "\\u003c"),
          }}
        />

        <nav aria-label="Caminho" className="mb-5 flex items-center gap-1.5 text-[13px] suave">
          <Link href="/estoque" className="inline-flex min-h-10 items-center gap-1.5 font-semibold hover:text-white">
            <ArrowLeft size={15} />
            Estoque
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          {daMarca && (
            <>
              <Link href={`/seminovas/${daMarca.slug}`} className="inline-flex min-h-10 items-center font-semibold hover:text-white">
                {daMarca.rotulo}
              </Link>
              <ChevronRight size={13} aria-hidden="true" />
            </>
          )}
          <span className="truncate claro">{pagina.rotulo}</span>
        </nav>

        <header className="mb-8">
          <p className="rotulo">
            {dela.length} moto{dela.length === 1 ? "" : "s"} à pronta entrega
          </p>

          <h1 className="titulo mt-3 text-[clamp(2rem,5vw,3.2rem)] claro">
            {pagina.h1} <span className="ouro">em {LOJA.cidade}</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm suave">{pagina.texto}</p>
        </header>

        <AtalhosDeBusca motos={motos} atual={pagina.slug} compacto />

        {/* Na marca e no modelo, a faixa dos modelos daquela marca. */}
        {pagina.marca && (
          <AtalhosDeBusca motos={motos} atual={pagina.slug} modelosDa={pagina.marca} />
        )}

        {dela.length === 0 ? (
          <article className="vidro p-10 text-center text-sm suave">
            <p>
              Nenhuma moto nesta categoria agora, mas chega moto nova toda semana.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href="/estoque"
                className="botao-vidro inline-flex min-h-11 items-center rounded-full px-5 py-3 text-sm"
              >
                Ver todo o estoque
              </Link>
              <a
                href={linkWhatsApp(CONVITE_GERAL)}
                target="_blank"
                rel="noopener noreferrer"
                className="botao-vidro inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-3 text-sm"
              >
                <IconeWhatsApp className="h-4 w-4" />
                Avise-me no WhatsApp
              </a>
            </div>
          </article>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {dela.map((moto, posicao) => (
              <CardMoto
                key={moto.id}
                moto={moto}
                slug={slugs[moto.id]}
                foto={fotos.capas[moto.id]}
                fotos={(fotos.galerias[moto.id] || []).length}
                videos={(fotos.videos[moto.id] || []).length}
                prioridade={posicao < 4}
              />
            ))}
          </div>
        )}
      </main>

      {/* Mesmo cadastro da capa e do estoque; cai na Lista de interesse. */}
      <AvisarNovidades
        origem={`seminovas/${pagina.slug}`.slice(0, 40)}
        sugestoes={modelosDoEstoque(motos)}
        procuraInicial={
          pagina.grupo === "modelo" ? pagina.h1.replace(/ seminovas$/, "") : ""
        }
      />
    </>
  );
}
