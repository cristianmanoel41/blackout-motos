import type { Metadata } from "next";
import "./site.css";
import "./v2.css";
import "./simulador.css";
import "./v4.css";
import "./cores-arte.css";
/* O padrão do sistema no site (fundo, vidro, dourado): por último. */
import "./site-tema.css";
import {
  fonteSite,
  fonteTitulo,
} from "@/lib/fonte-site";
import { Analytics } from "@vercel/analytics/next";
import Pixel from "@/components/site/Pixel";
import Medidor from "@/components/site/Medidor";
import LuzDoMouse from "@/components/site/LuzDoMouse";
import { scriptDoWhatsApp } from "@/components/site/medicao";
import Cabecalho from "@/components/v2/Cabecalho";
import Rodape from "@/components/v2/Rodape";
import ChatEstoque from "@/components/v4/ChatEstoque";
import AtualizarSozinho from "@/components/site/AtualizarSozinho";
import { estoqueDoSite } from "@/lib/dados/estoque-site";
import { avaliacoesDoGoogle } from "@/lib/dados/avaliacoes-google";
import { anoDaMoto, nomeDaMoto } from "@/lib/dados/moto-site";
import type { MotoBusca } from "@/components/v2/Busca";
import {
  ENDERECO_COMPLETO,
  GEO,
  GOOGLE,
  HORARIOS,
  LOJA,
  REDES,
} from "@/lib/dados/loja";

/*
 * Moldura do site público.
 *
 * O AppShell já deixa estas rotas passarem sem o menu do
 * sistema; aqui entra a moldura do site: cabeçalho fixo,
 * rodapé e o tema escuro.
 *
 * O cabeçalho traz a busca, e a busca precisa saber o que a
 * loja tem hoje - por isso a moldura carrega o estoque. A
 * função é envolvida em cache(), então a capa pede o mesmo
 * estoque sem custar uma segunda ida ao banco.
 *
 * "only light" do painel não vale aqui - este é o único canto
 * escuro de propósito, e color-scheme dark evita que o
 * navegador clareie campo e barra de rolagem.
 */

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      "https://blackoutmotos.com.br"
  ),
  title: {
    default: `${LOJA.nome.toUpperCase()} | Loja de Motos em ${LOJA.cidade}, ${LOJA.cidadeCurta}`,
    template: `%s | ${LOJA.nome.toUpperCase()}`,
  },

  /*
   * Prova ao Meta que este domínio é da loja.
   *
   * Sem isso ele recusa o catálogo inteiro: entende que os
   * links das motos não são "do domínio da sua empresa" e não
   * carrega item nenhum. Também é o que libera anúncio com
   * link para o site.
   */
  verification: {
    /* Search Console (Google), cadastrado em 03/12/2026. Não
       remover: sem esta tag o site perde a verificação. */
    google: "HUW5nmrL3JNI6SfS-FTXyyRMau8VkY4Lbu0lVT6c0OM",
    other: {
      "facebook-domain-verification":
        "y375blqoxqyb5qrls92mo7ssk6m187",
    },
  },
  description: `Loja de motos usadas e seminovas em ${LOJA.cidade} (${LOJA.cidadeCurta}): fotos reais, preço na tela, financiamento e sua moto na troca. Veja o estoque de hoje.`,
  keywords: [
    "motos seminovas",
    "moto usada",
    LOJA.cidade,
    "financiamento de moto",
    LOJA.nome,
  ],
  openGraph: {
    siteName: LOJA.nome,
    locale: "pt_BR",
    type: "website",
    title: `${LOJA.nome.toUpperCase()} | Loja de Motos em ${LOJA.cidade}, ${LOJA.cidadeCurta}`,
    description: ENDERECO_COMPLETO,
    images: ["/logo-blackout-site.png"],
  },
  /* Ícones pequenos: o PNG da logo tem 500 KB e era baixado
     em toda visita só para virar a figurinha da aba. */
  icons: {
    icon: "/icone-192.png",
    apple: "/icone-apple-180.png",
  },
  robots: { index: true, follow: true },
};

/*
 * A ficha da loja em linguagem de buscador.
 *
 * É por aqui que o Google entende endereço, telefone e
 * horário de funcionamento - e pode mostrar "aberto agora"
 * direto no resultado da busca, sem a pessoa entrar no site.
 */
const ENDERECO_DO_SITE = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://blackoutmotos.com.br"
).replace(/\/+$/, "");

const FICHA_DA_LOJA = {
  "@context": "https://schema.org",
  "@type": "MotorcycleDealer",
  /*
   * Identidade fixa da loja: a página de cada moto aponta para
   * este mesmo "#loja" como vendedor, e o Google entende que é
   * tudo a mesma empresa.
   */
  "@id": `${ENDERECO_DO_SITE}/#loja`,
  name: LOJA.nome,
  /*
   * O endereço do site e a ficha no Google, juntos: é assim
   * que o buscador entende que o site e a loja do mapa são
   * a mesma empresa, e não dois resultados concorrendo.
   */
  url: ENDERECO_DO_SITE,
  /* Endereço completo: com caminho relativo o Google ignora. */
  image: `${ENDERECO_DO_SITE}/logo-blackout-site.png`,
  logo: `${ENDERECO_DO_SITE}/logo-blackout-site.png`,
  priceRange: "$",
  /* O fixo é o telefone do perfil no Google: os dois batendo
     reforçam que site e mapa são a mesma loja. */
  telephone: LOJA.telefoneLink,
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "sales",
      telephone: `+${LOJA.whatsapp}`,
      availableLanguage: "Portuguese",
    },
  ],
  geo: {
    "@type": "GeoCoordinates",
    latitude: GEO.latitude,
    longitude: GEO.longitude,
  },
  areaServed: [
    LOJA.cidade,
    "Jacareí",
    "Taubaté",
    "Caçapava",
    "Vale do Paraíba",
  ],
  address: {
    "@type": "PostalAddress",
    streetAddress: LOJA.endereco,
    addressLocality: LOJA.cidade,
    addressRegion: LOJA.estado,
    postalCode: LOJA.cep,
    addressCountry: "BR",
  },
  openingHoursSpecification: HORARIOS.filter(
    (item) => item.dias.length > 0
  ).map((item) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: item.dias,
    opens: item.abre,
    closes: item.fecha,
  })),
  sameAs: REDES.filter((rede) => rede.url).map(
    (rede) => rede.url
  ),
  hasMap: GOOGLE.perfil,
};

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  /*
   * Agora TODA página do site passa por aqui, inclusive as que
   * não dependem de banco - privacidade, termos, contato. Se o
   * estoque falhar, o cabeçalho fica sem busca e o resto da
   * página continua de pé: site no ar vale mais que caixa de
   * procura na tela.
   */
  let paraBusca: MotoBusca[] = [];

  try {
    const { motos, slugs } = await estoqueDoSite();

    paraBusca = motos.map((moto) => ({
      nome: nomeDaMoto(moto),
      slug: slugs[moto.id],
      ano: anoDaMoto(moto),
    }));
  } catch {
    paraBusca = [];
  }

  /*
   * A nota da loja na ficha para o Google, só quando é a nota
   * de verdade do perfil (guardada por 24 horas). Sem chave ou
   * sem resposta, a ficha sai sem nota - nunca com número
   * inventado.
   */
  const google = await avaliacoesDoGoogle();

  const fichaDaLoja =
    google?.nota && google?.total
      ? {
          ...FICHA_DA_LOJA,
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: google.nota,
            reviewCount: google.total,
            bestRating: 5,
          },
        }
      : FICHA_DA_LOJA;

  return (
    <div
      className={`${fonteSite.variable} ${fonteTitulo.variable} site-blackout v2 min-h-screen`}
    >
      <style>{`
        html, body {
          background-color: #0a0a0c;
          color-scheme: dark;
          /* Celular: nada passa da largura da tela, então a página
             não arrasta para os lados. clip (e não hidden) para o
             cabeçalho fixo continuar grudado no topo. */
          overflow-x: clip;
        }
      `}</style>

      {/*
        * Avisa a página que tem JS antes do primeiro quadro.
        * As seções que sobem ao entrar na tela só se escondem
        * quando esta etiqueta existe - sem script, elas
        * aparecem normalmente em vez de ficarem invisíveis.
        */}
      <script
        dangerouslySetInnerHTML={{
          __html: `document.documentElement.dataset.js="sim"`,
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(fichaDaLoja),
        }}
      />

      {/*
        * O clique no WhatsApp, escutado desde o primeiro
        * instante.
        *
        * O botao do WhatsApp e um link comum: funciona assim
        * que o HTML aparece na tela, bem antes de o React
        * terminar de carregar. Quem clica rapido - e no
        * celular, na rua, e quase sempre rapido - cairia numa
        * fresta onde o WhatsApp abre e o clique nao conta.
        *
        * Por isso este vem plantado no HTML, e nao dentro do
        * <Medidor />. E o unico numero que liga visita a
        * conversa; nao pode depender de carregamento.
        */}
      <script
        dangerouslySetInnerHTML={{ __html: scriptDoWhatsApp() }}
      />

      {/*
        * A luz que segue o mouse.
        *
        * Fica antes do cabecalho para nascer junto com a
        * pagina. So existe onde ha mouse de verdade: no
        * celular o componente nao cria elemento nenhum.
        */}
      <LuzDoMouse />

      <Cabecalho motos={paraBusca} />

      {children}

      <Rodape />

      {/*
        * "Ache sua moto": o chat que procura no estoque de hoje
        * pelo que a pessoa escreve ("até 20 mil", "automática").
        */}
      <ChatEstoque />
      <AtualizarSozinho />

      {/*
        * A contagem de acessos, da propria Vercel.
        *
        * So no site: o sistema da loja fica de fora, senao o
        * dia inteiro de trabalho de voces entraria na conta e
        * o numero de visitante deixaria de valer.
        *
        * Nao usa cookie e nao segue ninguem de site em site,
        * entao nao pede aviso de cookies. Nada roda no
        * localhost - so no que esta publicado.
        */}
      <Analytics />

      {/*
        * A nossa propria contagem, do lado da Vercel.
        *
        * A dela diz quanta gente entrou; esta diz QUAL MOTO a
        * pessoa abriu e se ela chamou no WhatsApp - o que a
        * Vercel nao tem como saber, porque para ela o endereco
        * da ficha e so um texto.
        *
        * Tambem nao usa cookie e tambem nao segue ninguem, por
        * isso fica fora do aviso. E so mede no site publicado.
        */}
      <Medidor />

      {/*
        * O pixel do Meta e o aviso de cookies. Sem a
        * variavel de ambiente, nao renderiza nada.
        */}
      <Pixel />
    </div>
  );
}
