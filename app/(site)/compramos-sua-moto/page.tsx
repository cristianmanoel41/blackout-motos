import type { Metadata } from "next";
import Link from "next/link";
import { Banknote, ChevronDown, FileCheck2, MapPin, ShieldCheck } from "lucide-react";
import FormVenderMoto from "@/components/v4/FormVenderMoto";
import { IconeGoogleMaps, IconeWaze } from "@/components/site/IconeMapa";
import { ENDERECO_COMPLETO, HORARIOS, LOJA, MAPA, WAZE } from "@/lib/dados/loja";
import { ENDERECO_DO_SITE } from "@/lib/dados/moto-site";

/*
 * "COMPRAMOS SUA MOTO" - A PÁGINA
 *
 * Pedida pela loja em 11/11/2026, no desenho da referência que
 * ela mandou: três passos numerados em cima, e o formulário em
 * blocos ("A moto", "A situação", "Seus dados") com campos de
 * linha só embaixo.
 *
 * O envio é pelo WhatsApp (ver components/v4/FormVenderMoto), e
 * a ficha fica também em "Motos oferecidas".
 *
 * Desde 19/12/2026 o título e os textos falam a língua de quem
 * procura no Google "vender moto em sjc", e as dúvidas ficam
 * respondidas embaixo da ficha.
 *
 * CUIDADO AO MEXER: só o que a loja confirmou (19/12/2026).
 * Compra moto financiada e com débitos, de 2016 em diante, com km
 * baixo; avalia na loja, não busca; paga no PIX no ato. Quem quita
 * o banco, leilão e o limite de km ela ainda não disse.
 */

const ANO_MINIMO = 2016;

const TITULO = `Vender moto em ${LOJA.cidade} (${LOJA.cidadeCurta})`;
const DESCRICAO = `Quer vender sua moto em ${LOJA.cidadeCurta}? A ${LOJA.nome} compra à vista, com PIX na hora, inclusive financiada. Mande os dados pelo site e faça a avaliação na loja.`;

export const metadata: Metadata = {
  title: TITULO,
  description: DESCRICAO,
  alternates: { canonical: "/compramos-sua-moto" },
  openGraph: {
    title: TITULO,
    description: DESCRICAO,
    images: ["/logo-blackout-site.png"],
  },
};

const PASSOS = [
  {
    numero: "01",
    titulo: "Você manda a moto",
    texto:
      "Preencha os dados aqui embaixo e mande fotos da moto. Se puder, mande também um vídeo dando a volta nela e outro com o motor ligado.",
  },
  {
    numero: "02",
    titulo: "A gente avalia na loja",
    texto: `Olhamos a ficha e chamamos você no WhatsApp. Depois é só trazer a moto até a loja, no ${LOJA.bairro}, para a avaliação.`,
  },
  {
    numero: "03",
    titulo: "Fechou, PIX na hora",
    texto:
      "O pagamento é à vista, no PIX, no ato da compra. A documentação sai pela loja.",
  },
];

const GARANTIAS = [
  { Icone: Banknote, texto: "Pagamento à vista no PIX" },
  { Icone: FileCheck2, texto: "Documentação feita pela loja" },
  { Icone: ShieldCheck, texto: "Proposta sem compromisso" },
];

const DUVIDAS = [
  {
    pergunta: "Quais motos vocês compram?",
    resposta: `Compramos motos de ${ANO_MINIMO} em diante, com quilometragem baixa. Na dúvida, mande a ficha: a gente olha e responde.`,
  },
  {
    pergunta: "Posso vender uma moto financiada?",
    resposta:
      "Pode, compramos moto financiada. Na ficha, marque “Financiada” e informe quanto falta quitar, para a gente considerar na proposta.",
  },
  {
    pergunta: "Compram moto com multa ou documento atrasado?",
    resposta:
      "Compramos moto com débitos, depois de consultar quais são e quanto somam. Informe a placa na ficha para adiantar a consulta.",
  },
  {
    pergunta: "Como e quando eu recebo?",
    resposta:
      "À vista, no PIX, no ato da compra: fechou o negócio na loja, o pagamento é feito na hora.",
  },
  {
    pergunta: "Vocês buscam a moto em casa?",
    resposta: `Não. A avaliação é feita na loja, em ${LOJA.cidade}. Mande a ficha antes: assim a gente já conversa pelo WhatsApp e você só vem se valer a pena.`,
  },
  {
    pergunta: "Posso trocar por outra moto?",
    resposta:
      "Pode. A sua moto entra como parte do pagamento de outra do nosso estoque. Na ficha, é só marcar que quer trocar.",
  },
];

const DADOS_ESTRUTURADOS = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    name: `Compra de motos usadas em ${LOJA.cidade}`,
    serviceType: "Compra de motos usadas",
    description: DESCRICAO,
    url: `${ENDERECO_DO_SITE}/compramos-sua-moto`,
    provider: { "@id": `${ENDERECO_DO_SITE}/#loja` },
    areaServed: { "@type": "City", name: LOJA.cidade },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Início", item: `${ENDERECO_DO_SITE}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: "Compramos sua moto",
        item: `${ENDERECO_DO_SITE}/compramos-sua-moto`,
      },
    ],
  },
];

export default function CompramosSuaMotoPage() {
  return (
    <main className="mx-auto max-w-[1100px] px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(DADOS_ESTRUTURADOS).replace(/</g, "\\u003c"),
        }}
      />

      <p className="font-mono text-[11px] uppercase tracking-[0.25em] ouro">
        Avaliação sem compromisso
      </p>

      <h1 className="titulo mt-4 max-w-3xl text-[clamp(2rem,5vw,3.2rem)] claro">
        Compramos sua moto em {LOJA.cidade}.{" "}
        <span className="ouro">Pagamento no PIX.</span>
      </h1>

      <p className="mt-4 max-w-2xl text-[15px] leading-7 suave sm:text-base">
        Quer vender sua moto em {LOJA.cidadeCurta} sem anunciar nem receber
        estranho em casa? Preencha os dados, envie pelo WhatsApp e traga a moto
        para avaliar na {LOJA.nome}. Também aceitamos a sua moto na troca por
        outra do nosso estoque.
      </p>

      <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
        {GARANTIAS.map(({ Icone, texto }) => (
          <li key={texto} className="flex items-center gap-2 text-[13.5px] text-white/75">
            <Icone size={16} className="text-[#e0b129]" />
            {texto}
          </li>
        ))}
      </ul>

      {/* Dito antes da ficha, para ninguém preencher à toa. */}
      <p className="mt-6 max-w-2xl rounded-2xl border border-[#e0b129]/25 bg-[#e0b129]/[.06] px-4 py-3 text-[14px] leading-6 text-white/85">
        <strong className="text-white">O que compramos:</strong> motos de{" "}
        {ANO_MINIMO} em diante, com quilometragem baixa. Pode ser quitada,
        financiada ou com débitos, que consultamos antes.
      </p>

      {/* Os três passos, como na referência: número pequeno, título, texto. */}
      <ol className="mt-10 grid gap-8 border-y border-white/[.08] py-9 sm:grid-cols-3 sm:gap-10">
        {PASSOS.map((passo) => (
          <li key={passo.numero}>
            <span className="font-mono text-[12px] ouro">{passo.numero}</span>
            <h2 className="mt-1.5 text-[16.5px] font-semibold text-white">{passo.titulo}</h2>
            <p className="mt-2 text-[14px] leading-6 suave">{passo.texto}</p>
          </li>
        ))}
      </ol>

      <div className="mt-12">
        <FormVenderMoto />
      </div>

      <section className="mt-16 border-t border-white/[.08] pt-10">
        <h2 className="titulo text-[clamp(1.5rem,3.5vw,2.2rem)] claro">
          Dúvidas de quem quer vender a moto
        </h2>

        <div className="mt-6 grid items-start gap-3 sm:grid-cols-2">
          {DUVIDAS.map(({ pergunta, resposta }) => (
            <details key={pergunta} className="vidro group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <h3 className="text-[15.5px] font-semibold claro">{pergunta}</h3>
                <ChevronDown
                  size={18}
                  className="shrink-0 ouro transition group-open:rotate-180"
                />
              </summary>
              <p className="mt-3 text-[14px] leading-6 suave">{resposta}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="vidro mt-10 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <MapPin size={20} className="mt-0.5 shrink-0 ouro" />
          <div>
            <h2 className="font-bold claro">Onde trazer a moto para avaliar</h2>
            <p className="mt-1 text-sm leading-6 suave">{ENDERECO_COMPLETO}</p>
            <p className="text-sm leading-6 suave">
              {HORARIOS.filter((h) => h.abre)
                .map((h) => `${h.texto}, ${h.horas}`)
                .join(" · ")}
            </p>
            <p className="mt-2 text-sm leading-6 suave">
              Vem de Jacareí, Caçapava ou Taubaté?{" "}
              <Link href="/regiao" className="font-semibold ouro hover:underline">
                Veja a distância até a loja
              </Link>
            </p>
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
  );
}
