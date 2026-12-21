import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Camera,
  KeyRound,
  PlayCircle,
  UserCheck,
  Wallet,
} from "lucide-react";
import {
  anoDaMoto,
  chegouAgora,
  convitePelaMoto,
  kmDaMoto,
  linkDaFicha,
  nomeDaMoto,
  nomeParaSimular,
  numero,
  precoDaMoto,
  selosDaMoto,
  type MotoSite,
} from "@/lib/dados/moto-site";
import { linkWhatsApp } from "@/lib/dados/loja";
import { IconeWhatsApp } from "@/components/site/IconeWhatsApp";
import { formatarMoeda } from "@/lib/formatadores/moeda";
import { TAXA_MINIMA, parcelaPrice } from "@/lib/dados/parcela";

/*
 * Os selos em uma linha só, com ícone e nome curto. Escritos
 * por extenso e em caixa alta, os três quebravam em duas linhas
 * e o card ficava poluído. O nome inteiro vai no title.
 */
const SELO_CURTO: Record<string, { Icone: typeof UserCheck; curto: string }> = {
  "Único dono": { Icone: UserCheck, curto: "1 dono" },
  "Com manual": { Icone: BookOpen, curto: "Manual" },
  "Chave reserva": { Icone: KeyRound, curto: "Chave reserva" },
};

/* O prazo da parcela que o card mostra. */
const MESES_DO_CARD = 48;

/*
 * O card de moto do site - um só, para a capa, o estoque, a
 * ferramenta de escolha e as parecidas da ficha.
 *
 * Eram dois cards com desenhos diferentes (este e o antigo
 * components/site/CardMoto), e a mesma moto aparecia de um
 * jeito na capa e de outro no estoque. Agora o que muda entre
 * os lugares é só o tamanho: `compacto` tira os botões, para a
 * vitrine da capa.
 *
 * O preço é a informação que decide, então tem corpo de título
 * e é a única coisa dourada grande do card. Marca, ano e km
 * ficam em cinza: quem já decidiu o modelo lê; quem não
 * decidiu, pula.
 *
 * Dois caminhos saem daqui - a ficha, para quem quer olhar com
 * calma, e o WhatsApp, para quem já quer falar. O do WhatsApp
 * já vai com a moto e o link da ficha escritos na mensagem,
 * senão a loja recebe "oi" e perde a conversa perguntando qual
 * é a moto.
 *
 * O card inteiro não é um link só porque o botão do WhatsApp
 * ficaria dentro dele, e link dentro de link não é permitido.
 *
 * Os selos saem do cadastro, não de texto fixo: "Único dono"
 * só aparece quando está marcado na ficha. Prometer o que não
 * está no dado seria inventar.
 */

export default function CardMoto({
  moto,
  slug,
  foto,
  fotos = 0,
  videos = 0,
  prioridade = false,
  compacto = false,
}: {
  moto: MotoSite;
  slug: string;
  foto?: string;
  fotos?: number;
  videos?: number;
  prioridade?: boolean;
  compacto?: boolean;
}) {
  const nome = nomeDaMoto(moto);
  const cilindrada = numero(moto.cilindrada);
  const selos = compacto ? [] : selosDaMoto(moto);
  const novidade = chegouAgora(moto);

  /*
   * A menor parcela possível: sem entrada, na taxa mais baixa
   * do simulador (lib/dados/parcela). Por isso "a partir de" e
   * "estimativa" - o simulador mostra a faixa e o aviso inteiro.
   */
  const preco = numero(moto.preco_anunciado) || 0;
  const parcela = parcelaPrice(preco, TAXA_MINIMA, MESES_DO_CARD);

  /*
   * VISUAL ESTILO EPIC GAMES (21/12/2026), o mesmo das capas do
   * Estoque do sistema: foto em pé, arredondada e sem caixa em
   * volta; embaixo, ano e km em cinza, o nome em negrito e o
   * preço. Sem FIPE: FIPE é só do sistema interno.
   * O WhatsApp ficou num botão redondo ao lado do preço.
   */
  return (
    <article className="group relative flex h-full min-w-0 flex-col">
      <Link
        href={`/estoque/${slug}`}
        className="block rounded-[10px]"
        aria-label={`Ver ${nome}`}
      >
        <div className="relative aspect-[3/4] overflow-hidden rounded-[10px] bg-[#18181c]">
          {foto ? (
            <Image
              src={foto}
              alt={`${nome} ${anoDaMoto(moto)}`}
              fill
              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 32vw, 24vw"
              quality={80}
              priority={prioridade}
              className="object-cover transition duration-300 group-hover:brightness-110"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-xs suave">
              Foto a caminho
            </span>
          )}

          {/* Clareia de leve com o mouse em cima, como na Epic. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-white/0 transition duration-200 group-hover:bg-white/[0.06]"
          />

          {/* Só entra no site moto disponível - o selo diz isso. */}
          <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
            <span className={`h-1.5 w-1.5 rounded-full ${novidade ? "bg-[#e0b129]" : "bg-[#4ade80]"}`} />
            {novidade ? "Chegou agora" : "Disponível"}
          </span>

          {(fotos > 1 || videos > 0) && (
            <span className="absolute bottom-2.5 right-2.5 flex items-center gap-2 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
              {fotos > 1 && (
                <span className="flex items-center gap-1">
                  <Camera size={12} aria-hidden="true" />
                  {fotos}
                  <span className="sr-only"> fotos</span>
                </span>
              )}

              {videos > 0 && (
                <span className="flex items-center gap-1 ouro">
                  <PlayCircle size={12} aria-hidden="true" />
                  Vídeo
                </span>
              )}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col pt-3">
        <Link href={`/estoque/${slug}`} className="block min-w-0">
          <p className="text-[11.5px] suave sm:text-[12.5px]">
            {anoDaMoto(moto)} · {kmDaMoto(moto.quilometragem)}
            {cilindrada ? (
              <span className="max-sm:hidden">{` · ${cilindrada} cc`}</span>
            ) : null}
          </p>

          <h3 className="mt-1 truncate text-[.92rem] font-bold leading-snug text-white sm:text-[1rem]">
            {nome}
          </h3>
        </Link>

        {selos.length > 0 && (
          <ul className="mt-1.5 hidden flex-wrap gap-x-3 gap-y-1 sm:flex">
            {selos.map((selo) => {
              const { Icone, curto } = SELO_CURTO[selo] || {
                Icone: UserCheck,
                curto: selo,
              };

              return (
                <li
                  key={selo}
                  title={selo}
                  className="flex items-center gap-1 whitespace-nowrap text-[11px] font-medium suave"
                >
                  <Icone size={12} className="ouro" />
                  {curto}
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="min-w-0">
            <Link
              href={`/estoque/${slug}`}
              className="block whitespace-nowrap text-[clamp(.95rem,4.4vw,1.05rem)] font-semibold text-white sm:text-[1.15rem]"
            >
              {precoDaMoto(moto)}
            </Link>

            {/*
              * "Quanto fica por mês?" logo embaixo do preço: é a
              * pergunta de quem lê o valor à vista.
              */}
            {!compacto && (
              <Link
                href={`/financiamento?moto=${encodeURIComponent(nomeParaSimular(moto))}`}
                title="Estimativa sem entrada, com a menor taxa do simulador. Sujeita à análise de crédito do banco."
                className="mt-0.5 inline-flex w-fit items-center gap-1.5 py-0.5 text-[11px] font-bold ouro sm:text-[12px]"
              >
                <Wallet size={13} className="shrink-0 max-sm:hidden" />
                {parcela > 0 ? (
                  <span>
                    {MESES_DO_CARD}x <span className="max-sm:hidden">a partir </span>de {formatarMoeda(parcela)}
                  </span>
                ) : (
                  "Simular parcela"
                )}
              </Link>
            )}
          </div>

          {/*
            * O WhatsApp já vai com a moto e o link da ficha na
            * mensagem, senão a loja recebe "oi" e perde a conversa
            * perguntando qual é a moto. data-moto-card conta o
            * clique - não tirar.
            */}
          {!compacto && (
            <a
              href={linkWhatsApp(
                convitePelaMoto(moto, linkDaFicha(slug))
              )}
              target="_blank"
              rel="noopener noreferrer"
              data-moto-card={moto.id}
              aria-label={`Chamar no WhatsApp sobre a ${nome}`}
              title="Chamar no WhatsApp"
              className="botao-ouro flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            >
              <IconeWhatsApp className="h-5 w-5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
