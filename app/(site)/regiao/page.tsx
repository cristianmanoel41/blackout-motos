import type { Metadata } from "next";
import Link from "next/link";
import {
  Camera,
  MapPin,
  Repeat,
  Route,
  Wallet,
} from "lucide-react";
import { estoqueDoSite } from "@/lib/dados/estoque-site";
import CardMoto from "@/components/v2/CardMoto";
import AtalhosDeBusca from "@/components/v2/AtalhosDeBusca";
import AvisarNovidades from "@/components/site/AvisarNovidades";
import { IconeWhatsApp } from "@/components/site/IconeWhatsApp";
import { IconeGoogleMaps, IconeWaze } from "@/components/site/IconeMapa";
import {
  ENDERECO_COMPLETO,
  LOJA,
  MAPA,
  WAZE,
  linkWhatsApp,
} from "@/lib/dados/loja";
import { ENDERECO_DO_SITE, modelosDoEstoque } from "@/lib/dados/moto-site";

/*
 * Para quem mora nas cidades vizinhas.
 *
 * Quem pesquisa "moto usada Jacareí" não encontra uma loja que
 * só fala de São José dos Campos. Esta página diz, com verdade,
 * por que vale vir até aqui: a distância, o que dá para resolver
 * pelo WhatsApp antes de sair de casa, e as motos do dia.
 *
 * CUIDADO AO MEXER: só promessa que a loja cumpre. Nada de
 * "entregamos" ou "financiamos para qualquer cidade" sem a loja
 * confirmar - o Google pune página de cidade feita de enfeite, e
 * cliente que chega enganado não compra.
 *
 * As distâncias são aproximadas, pela Via Dutra.
 */

export const dynamic = "force-dynamic";

const CIDADES = [
  { nome: "Jacareí", distancia: "cerca de 15 km", tempo: "uns 20 minutos" },
  { nome: "Caçapava", distancia: "cerca de 20 km", tempo: "uns 25 minutos" },
  { nome: "Taubaté", distancia: "cerca de 40 km", tempo: "uns 40 minutos" },
];

const NOMES = CIDADES.map((cidade) => cidade.nome);
/* Só vírgulas: o texto sempre termina em "... e região". */
const LISTA = NOMES.join(", ");

const TITULO = `Motos seminovas para ${LISTA} e região`;
const DESCRICAO = `Mora em ${LISTA} ou no Vale do Paraíba? A ${LOJA.nome} fica em ${LOJA.cidade}, pertinho pela Via Dutra. Fotos e vídeos pelo WhatsApp, financiamento e sua moto na troca.`;

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: "/regiao" },
  openGraph: { title: TITULO, description: DESCRICAO },
};

const CONVITE = `Olá! Sou da região e vi o site da ${LOJA.nome}. Quero saber mais sobre as motos.`;

export default async function RegiaoPage() {
  const { motos, fotos, slugs, falhou } = await estoqueDoSite();

  const vitrine = motos.slice(0, 8);

  const passos = [
    {
      Icone: Camera,
      titulo: "Veja a moto sem sair de casa",
      texto: "Chame no WhatsApp e receba fotos e vídeos reais da moto que te interessou.",
    },
    {
      Icone: Wallet,
      titulo: "Simule a parcela",
      texto: "Faça a simulação de financiamento pelo site e já venha sabendo o valor.",
      href: "/financiamento",
      link: "Simular agora",
    },
    {
      Icone: Repeat,
      titulo: "Sua moto entra na troca",
      texto: "Mande os dados da sua moto e a gente avalia como parte do pagamento.",
      href: "/compramos-sua-moto",
      link: "Avaliar minha moto",
    },
    {
      Icone: Route,
      titulo: "Venha buscar",
      texto: `Com tudo combinado, é só vir até a loja em ${LOJA.cidade}, pela Via Dutra.`,
    },
  ];

  const dadosEstruturados = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: TITULO,
      description: DESCRICAO,
      url: `${ENDERECO_DO_SITE}/regiao`,
      about: { "@id": `${ENDERECO_DO_SITE}/#loja` },
      spatialCoverage: NOMES.map((nome) => ({ "@type": "City", name: nome })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: `${ENDERECO_DO_SITE}/` },
        { "@type": "ListItem", position: 2, name: "Atendemos a região", item: `${ENDERECO_DO_SITE}/regiao` },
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

      <header className="max-w-3xl">
        <p className="rotulo">Atendemos a região</p>

        <h1 className="titulo mt-3 text-[clamp(2rem,5vw,3.2rem)] claro">
          Motos seminovas para <span className="ouro">{LISTA}</span> e região
        </h1>

        <p className="mt-4 text-sm suave sm:text-base">
          A {LOJA.nome} fica em {LOJA.cidade}, no bairro {LOJA.bairro}, com
          acesso fácil pela Via Dutra. Muita coisa se resolve pelo WhatsApp
          antes de você sair de casa - e você só vem quando já sabe qual moto
          quer.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={linkWhatsApp(CONVITE)}
            target="_blank"
            rel="noopener noreferrer"
            className="botao-vidro inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-3 text-sm font-bold"
          >
            <IconeWhatsApp className="h-4 w-4" />
            Chamar no WhatsApp
          </a>
          <Link
            href="/estoque"
            className="botao-vidro inline-flex min-h-11 items-center rounded-full px-5 py-3 text-sm"
          >
            Ver o estoque completo
          </Link>
        </div>
      </header>

      {/* A distância de cada cidade */}
      <section aria-label="Distância até a loja" className="mt-10 grid gap-3 sm:grid-cols-3">
        {CIDADES.map((cidade) => (
          <article key={cidade.nome} className="vidro p-5">
            <p className="text-[12px] font-bold uppercase tracking-wider ouro">
              De {cidade.nome}
            </p>
            <p className="titulo mt-2 text-2xl claro">{cidade.tempo}</p>
            <p className="mt-1 text-sm suave">
              {cidade.distancia} até a loja, pela Via Dutra
            </p>
          </article>
        ))}
      </section>

      {/* Como funciona para quem é de fora */}
      <section className="mt-12">
        <h2 className="titulo text-[clamp(1.5rem,3.5vw,2.2rem)] claro">
          Como funciona para quem é de fora
        </h2>

        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {passos.map((passo, posicao) => (
            <li key={passo.titulo} className="vidro flex flex-col p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e0b129]/15 text-sm font-bold ouro">
                  {posicao + 1}
                </span>
                <passo.Icone size={18} className="ouro" />
              </div>
              <h3 className="mt-3 font-bold claro">{passo.titulo}</h3>
              <p className="mt-1 text-sm suave">{passo.texto}</p>
              {passo.href && (
                <Link
                  href={passo.href}
                  className="mt-3 text-sm font-semibold ouro hover:underline"
                >
                  {passo.link} →
                </Link>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* As motos do dia */}
      {!falhou && vitrine.length > 0 && (
        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 className="titulo text-[clamp(1.5rem,3.5vw,2.2rem)] claro">
              Motos à pronta entrega
            </h2>
            <Link href="/estoque" className="text-sm font-semibold ouro hover:underline">
              Ver todas as {motos.length} motos →
            </Link>
          </div>

          <AtalhosDeBusca motos={motos} compacto />

          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {vitrine.map((moto, posicao) => (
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

      {/* Onde fica */}
      <section className="vidro mt-12 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <MapPin size={20} className="mt-0.5 shrink-0 ouro" />
          <div>
            <h2 className="font-bold claro">Onde fica a loja</h2>
            <p className="mt-1 text-sm suave">{ENDERECO_COMPLETO}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:max-w-sm">
          <a
            href={MAPA}
            target="_blank"
            rel="noopener noreferrer"
            className="botao-vidro flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[13px] font-bold"
          >
            <IconeGoogleMaps className="h-4 w-4" />
            Google Maps
          </a>
          <a
            href={WAZE}
            target="_blank"
            rel="noopener noreferrer"
            className="botao-vidro flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[13px] font-bold"
          >
            <IconeWaze className="h-4 w-4" />
            Waze
          </a>
        </div>
      </section>
    </main>

    {/* Para quem é de longe, ser avisado vale mais que voltar ao site. */}
    <AvisarNovidades origem="regiao" sugestoes={modelosDoEstoque(motos)} />
    </>
  );
}
