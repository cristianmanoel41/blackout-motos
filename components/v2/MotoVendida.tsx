import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CardMoto from "@/components/v2/CardMoto";
import AvisarNovidades from "@/components/site/AvisarNovidades";
import { IconeWhatsApp } from "@/components/site/IconeWhatsApp";
import { LOJA, linkWhatsApp } from "@/lib/dados/loja";
import { modelosDoEstoque } from "@/lib/dados/moto-site";
import type { EstoqueDoSite } from "@/lib/dados/estoque-site";
import {
  paginaPorSlug,
  substitutasDe,
  type MotoQueSaiu,
} from "@/lib/dados/paginas-seo";

/*
 * O que aparece no link de uma moto que já saiu do estoque.
 *
 * Em vez do "não encontrada", que faz o cliente fechar a aba:
 * avisa que a moto saiu, mostra as parecidas de hoje e deixa o
 * WhatsApp a um toque. O texto diz "saiu do estoque" e não
 * "foi vendida" porque o link também muda quando alguém corrige
 * o nome da moto no cadastro.
 */
export default function MotoVendida({
  saiu,
  estoque,
}: {
  saiu: MotoQueSaiu;
  estoque: EstoqueDoSite;
}) {
  const { motos, fotos, slugs } = estoque;

  const substitutas = substitutasDe(saiu, motos, 8);

  /* O atalho mais próximo que tem moto hoje: o modelo, senão a marca. */
  const atalhos = [saiu.modelo?.slug, saiu.marca]
    .filter((slug): slug is string => Boolean(slug))
    .map((slug) => paginaPorSlug(motos, slug))
    .map((pagina) =>
      pagina ? { pagina, total: motos.filter(pagina.combina).length } : null
    )
    .filter((item) => item && item.total > 0);

  const atalho = atalhos[0];

  const convite = `Olá! Vi no site a ${saiu.nome} ${saiu.ano}, mas ela já saiu do estoque. Vocês têm alguma parecida?`;

  /* O modelo ("Honda CG 160"), não a versão exata que saiu. */
  const procura = saiu.modelo
    ? `${saiu.modelo.nomeDaMarca} ${saiu.modelo.nome}`
    : saiu.nome;

  return (
    <>
    <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Caminho" className="mb-5 text-[13px] suave">
        <Link href="/estoque" className="inline-flex min-h-10 items-center gap-1.5 font-semibold hover:text-white">
          <ArrowLeft size={15} />
          Estoque
        </Link>
      </nav>

      <header className="vidro max-w-3xl p-6 sm:p-8">
        <p className="rotulo">Não está mais disponível</p>

        <h1 className="titulo mt-3 text-[clamp(1.7rem,4.5vw,2.6rem)] claro">
          Esta <span className="ouro">{saiu.nome} {saiu.ano}</span> já saiu do nosso estoque
        </h1>

        <p className="mt-3 text-sm suave sm:text-base">
          Mas chega moto nova toda semana na {LOJA.nome}. Veja abaixo as
          parecidas que temos hoje, ou chame no WhatsApp que a gente avisa
          quando chegar outra assim.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={linkWhatsApp(convite)}
            target="_blank"
            rel="noopener noreferrer"
            className="botao-ouro inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-3 text-sm"
          >
            <IconeWhatsApp className="h-4 w-4" />
            Quero uma parecida
          </a>

          {atalho && (
            <Link
              href={`/seminovas/${atalho.pagina.slug}`}
              className="botao-vidro inline-flex min-h-11 items-center rounded-full px-5 py-3 text-sm"
            >
              Ver {atalho.pagina.h1.replace(/ seminovas$/, "")} ({atalho.total})
            </Link>
          )}

          <Link
            href="/estoque"
            className="botao-vidro inline-flex min-h-11 items-center rounded-full px-5 py-3 text-sm"
          >
            Ver todo o estoque
          </Link>
        </div>
      </header>

      {substitutas.length > 0 && (
        <section className="mt-12">
          <h2 className="titulo text-[1.6rem] claro">
            Disponíveis <span className="ouro">hoje</span>
          </h2>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {substitutas.map((moto, posicao) => (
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
        </section>
      )}
    </main>

    <AvisarNovidades
      origem="moto-que-saiu"
      sugestoes={modelosDoEstoque(motos)}
      procuraInicial={procura}
    />
    </>
  );
}
