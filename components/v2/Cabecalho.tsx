import Image from "next/image";
import Link from "next/link";
import { Bike, Calculator, Menu, X } from "lucide-react";
import {
  CONVITE_GERAL,
  linkWhatsApp,
  LOJA,
  MENU,
} from "@/lib/dados/loja";
import { IconeWhatsApp } from "@/components/site/IconeWhatsApp";
import Busca, { type MotoBusca } from "@/components/v2/Busca";
import AoRolar from "@/components/v2/AoRolar";
import MenuDoTopo from "@/components/v2/MenuDoTopo";

/*
 * O cabeçalho da versão 2.
 *
 * Grudado no topo porque o WhatsApp é o caminho principal de
 * contato: em qualquer ponto da página ele está a um toque.
 * Por isso o botão aparece também no celular, fora do menu.
 *
 * O menu do celular é <details>, recurso do próprio navegador,
 * e NÃO estado em JavaScript: em aparelho onde o script não
 * roda, botão com clique programado não responde - foi o que
 * já aconteceu no celular da loja.
 *
 * As opções saem da mesma lista do site no ar, então opção
 * nova entra nas duas versões de uma vez.
 */

const INICIO = "/";

function endereco(href: string) {
  return href === "/" ? INICIO : href;
}

export default function Cabecalho({
  motos,
}: {
  motos: MotoBusca[];
}) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[.07] bg-[#08080a]/90 backdrop-blur-md">
      <AoRolar />

      <div className="relative mx-auto max-w-[1400px]">
        <div className="barra flex items-center gap-1.5 px-4 py-2.5 min-[390px]:gap-2 sm:gap-4 sm:px-6">
          <Link
            href={INICIO}
            className="shrink-0"
            aria-label={LOJA.nome}
          >
            <Image
              src="/logo-blackout-marca-360.webp"
              alt={LOJA.nome}
              width={360}
              height={154}
              preload
              className="h-7 w-auto min-[390px]:h-8 sm:h-10"
            />
          </Link>

          <MenuDoTopo />

          <Busca
            motos={motos}
            className="ml-auto hidden w-64 xl:block"
          />

          {/*
            * Simulador ao lado do WhatsApp.
            *
            * Quem pensa em financiar quer saber a parcela antes
            * de falar com alguém - e no celular o menu fica
            * escondido. No celular os botões são menores para
            * caber com a logo e o menu numa linha só.
            *
            * O Estoque aparece aqui só no celular (28/10/2026, a
            * pedido da loja): no computador ele já está no menu,
            * e no celular o menu fica fechado. Para caber, no
            * celular o WhatsApp fica só com o ícone.
            *
            * Abaixo de 380px (celular pequeno) o Simulador sai daqui -
            * continua no menu, como Financiamento - senão o WhatsApp
            * encostava no botão do menu.
            */}
          <Link
            href="/estoque"
            className="botao-vidro ml-auto flex shrink-0 items-center gap-1.5 rounded-full px-2 py-2 text-[11px] min-[390px]:px-2.5 font-bold sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[13px] lg:hidden"
          >
            <Bike className="hidden h-3.5 w-3.5 ouro min-[400px]:block sm:h-4 sm:w-4" />
            Estoque
          </Link>

          <Link
            href="/financiamento"
            className="botao-vidro flex shrink-0 items-center gap-1.5 rounded-full px-2 py-2 text-[11px] max-[379px]:hidden min-[390px]:px-2.5 font-bold sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[13px] lg:ml-auto xl:ml-4"
          >
            <Calculator className="hidden h-3.5 w-3.5 ouro min-[400px]:block sm:h-4 sm:w-4" />
            Simulador
          </Link>

          <a
            href={linkWhatsApp(CONVITE_GERAL)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Fale no WhatsApp"
            className="botao-ouro flex shrink-0 items-center gap-1.5 rounded-full px-2 py-2 text-[11px] min-[390px]:px-2.5 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[13px] xl:px-5"
          >
            <IconeWhatsApp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">
              Fale no WhatsApp
            </span>
          </a>

          {/* Lugar reservado para o botão do menu. */}
          <span
            aria-hidden="true"
            className="h-[42px] w-[42px] shrink-0 lg:hidden"
          />
        </div>

        <details className="group lg:hidden">
          <summary
            aria-label="Menu"
            className="botao-vidro absolute right-4 top-3 flex h-[42px] w-[42px] cursor-pointer list-none items-center justify-center rounded-xl sm:right-6 [&::-webkit-details-marker]:hidden"
          >
            <Menu size={20} className="group-open:hidden" />
            <X size={20} className="hidden group-open:block" />
          </summary>

          <div className="border-t border-white/[.07] bg-[#0c0c10] px-4 py-3 sm:px-6">
            <Busca motos={motos} className="xl:hidden" />

            <nav className="mt-2">
              {MENU.map((item) => (
                <Link
                  key={item.href}
                  href={endereco(item.href)}
                  className={`block rounded-xl px-4 py-3.5 text-sm font-semibold ${
                    item.href === "/" ? "ouro" : "claro"
                  }`}
                >
                  {item.nome}
                </Link>
              ))}
            </nav>
          </div>
        </details>
      </div>
    </header>
  );
}
