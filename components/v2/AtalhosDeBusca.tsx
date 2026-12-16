import Link from "next/link";
import { LOJA } from "@/lib/dados/loja";
import type { MotoSite } from "@/lib/dados/moto-site";
import {
  NOMES_DOS_GRUPOS,
  paginasComMoto,
  type PaginaDeBusca,
} from "@/lib/dados/paginas-seo";

/*
 * Os atalhos para as páginas /seminovas/...
 *
 * Servem ao cliente (um toque e ele vê só as Honda) e ao Google:
 * página que nenhum link aponta demora a ser encontrada, mesmo
 * estando no mapa do site. Só aparecem as páginas com moto hoje.
 */

const ORDEM: PaginaDeBusca["grupo"][] = ["marca", "tipo", "cilindrada", "preco"];

export default function AtalhosDeBusca({
  motos,
  atual,
  compacto = false,
  modelosDa,
  naCapa = false,
}: {
  motos: MotoSite[];
  atual?: string;
  /*
   * Só os modelos de uma marca (slug), numa faixa própria: na
   * página da Honda aparecem CG 160, Bros 160, PCX... Os modelos
   * ficam fora da faixa geral, que já é comprida.
   */
  modelosDa?: string;
  /*
   * Faixa única no topo da lista (pedido de 01/12/2026): no
   * celular arrasta para o lado, e as motos continuam logo
   * abaixo em vez de empurradas por um quadro grande.
   */
  compacto?: boolean;
  /*
   * O quadro da página inicial: com título e também os modelos.
   * É por ele que o Google chega às páginas de marca e modelo a
   * partir da capa, que é a página que ele mais visita.
   */
  naCapa?: boolean;
}) {
  const itens = paginasComMoto(motos);

  if (itens.length === 0) return null;

  if (compacto || modelosDa) {
    const ordenados = modelosDa
      ? itens.filter(
          (item) =>
            item.pagina.grupo === "modelo" && item.pagina.marca === modelosDa
        )
      : ORDEM.flatMap((grupo) =>
          itens.filter((item) => item.pagina.grupo === grupo)
        );

    if (ordenados.length === 0) return null;

    return (
      <nav
        aria-label={
          modelosDa ? "Procure por modelo" : "Procure por marca, tipo, cilindrada ou preço"
        }
        className="-mx-4 mb-6 sm:mx-0"
      >
        <ul className="flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
          {ordenados.map(({ pagina, total }, posicao) => {
            const novoGrupo =
              posicao > 0 && ordenados[posicao - 1].pagina.grupo !== pagina.grupo;

            return (
              <li
                key={pagina.slug}
                className={`shrink-0 ${novoGrupo ? "sm:ml-3" : ""}`}
              >
                <Link
                  href={`/seminovas/${pagina.slug}`}
                  aria-current={pagina.slug === atual ? "page" : undefined}
                  className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-[13px] font-semibold transition ${
                    pagina.slug === atual
                      ? "border-[#e0b129] bg-[#e0b129]/15 claro"
                      : "border-white/10 claro hover:border-[#e0b129]/60"
                  }`}
                >
                  {pagina.rotulo}
                  <span className="suave">({total})</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  const grupos: PaginaDeBusca["grupo"][] = naCapa
    ? [...ORDEM, "modelo"]
    : ORDEM;

  return (
    <nav
      aria-label="Procure por marca, modelo, tipo, cilindrada ou preço"
      className={`mx-auto max-w-[1400px] px-4 sm:px-6 ${
        naCapa ? "py-10 sm:py-14" : "pb-12"
      }`}
    >
      <div className="vidro p-5 sm:p-7">
        <p className="rotulo">Procure do seu jeito</p>

        {naCapa && (
          <>
            <h2 className="titulo mt-3 text-[clamp(1.6rem,3.6vw,2.2rem)] claro">
              Motos à venda em{" "}
              <span className="ouro">{LOJA.cidadeCurta}</span>
            </h2>
            <p className="mt-2 max-w-2xl text-sm suave sm:text-base">
              O que temos hoje no pátio, em {LOJA.cidade}, separado por
              marca, modelo e preço.
            </p>
          </>
        )}

        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {grupos.map((grupo) => {
            const doGrupo = itens.filter((item) => item.pagina.grupo === grupo);

            if (doGrupo.length === 0) return null;

            return (
              <div
                key={grupo}
                className={grupo === "modelo" ? "sm:col-span-2 lg:col-span-4" : ""}
              >
                <h3 className="text-[12px] font-bold uppercase tracking-wider suave">
                  {NOMES_DOS_GRUPOS[grupo]}
                </h3>

                <ul className="mt-2 flex flex-wrap gap-2">
                  {doGrupo.map(({ pagina, total }) => (
                    <li key={pagina.slug}>
                      <Link
                        href={`/seminovas/${pagina.slug}`}
                        aria-current={pagina.slug === atual ? "page" : undefined}
                        className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition ${
                          pagina.slug === atual
                            ? "border-[#e0b129] bg-[#e0b129]/15 claro"
                            : "border-white/10 claro hover:border-[#e0b129]/60"
                        }`}
                      >
                        {pagina.rotulo}
                        <span className="suave">({total})</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
