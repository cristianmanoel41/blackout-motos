/*
 * Dados fixos da loja, usados pelo site público.
 *
 * Ficam aqui para endereço, telefone e redes mudarem num lugar
 * só - hoje eles aparecem no cabeçalho, no rodapé, nos links
 * de WhatsApp, no mapa e nos dados de SEO.
 */

export const LOJA = {
  nome: "Blackout Motos",
  endereco: "Avenida Andrômeda, 3521",
  bairro: "Bosque dos Eucaliptos",
  cidade: "São José dos Campos",
  /* Como a cidade é digitada no Google: "loja de moto sjc" é a
     busca mais comum sem o nome da loja (Search Console, 12/2026). */
  cidadeCurta: "SJC",
  estado: "SP",
  cep: "12233-000",
  telefone: "(12) 3917-3777",
  telefoneLink: "+551239173777",
  whatsapp: "5512996626666",
  whatsappExibicao: "(12) 99662-6666",
};

/*
 * Horário de atendimento.
 *
 * Fica em dados, não escrito na tela, porque aparece em
 * três lugares - rodapé, página de contato e os dados que o
 * Google lê - e mudar em um só deixaria os outros mentindo.
 *
 * `dias` é o que o Google entende (Mo, Tu...); `texto` é o
 * que o cliente lê.
 */
/*
 * O ponto da loja no mapa, tirado do próprio perfil do Google
 * (Places API, 01/12/2026). Vai na ficha para o Google: ajuda a
 * loja a aparecer em "perto de mim". Mudou de endereço, muda aqui.
 */
export const GEO = {
  latitude: -23.2440608,
  longitude: -45.8850422,
};

export const HORARIOS = [
  {
    texto: "Segunda a sexta",
    horas: "09h às 18h",
    dias: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
    ],
    abre: "09:00",
    fecha: "18:00",
  },
  {
    texto: "Sábado",
    horas: "09h às 14h",
    dias: ["Saturday"],
    abre: "09:00",
    fecha: "14:00",
  },
  {
    texto: "Domingo",
    horas: "Fechado",
    dias: [],
    abre: "",
    fecha: "",
  },
];

/*
 * O endereco como se escreve num documento: com CEP.
 *
 * Ele aparece na privacidade, nos termos e nos dados que o
 * Google le - lugares onde endereco pela metade nao serve.
 */
export const ENDERECO_COMPLETO = `${LOJA.endereco} · ${LOJA.bairro} · ${LOJA.cidade}/${LOJA.estado} · CEP ${LOJA.cep}`;

/*
 * Como chegar na loja.
 *
 * Dois aplicativos porque as pessoas usam os dois: quem já
 * conhece a cidade costuma abrir o Waze pelo trânsito; quem
 * é de fora abre o Maps. Oferecer só um manda metade dos
 * clientes copiar o endereço na mão.
 *
 * Os dois buscam pelo nome e endereço, não por coordenada -
 * assim o pino continua certo mesmo se a loja mudar de
 * ponto e alguém esquecer de atualizar aqui.
 */
const ONDE = `${LOJA.nome} ${LOJA.endereco} ${LOJA.cidade} ${LOJA.estado}`;

export const MAPA = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  ONDE
)}`;

export const WAZE = `https://waze.com/ul?q=${encodeURIComponent(
  ONDE
)}&navigate=yes`;

/*
 * Redes sociais.
 *
 * Só entra no rodapé a que tiver endereço preenchido: ícone
 * que não leva a lugar nenhum passa a impressão de site
 * abandonado. O YouTube fica em branco até a loja abrir o
 * canal - basta preencher aqui que ele aparece.
 */
export const REDES = [
  {
    nome: "Instagram",
    url: "https://www.instagram.com/blackoutmotos_/",
  },
  {
    /*
     * Endereço do perfil, sem o "sk=directory_links" do fim:
     * aquele pedaço abre uma aba interna do Facebook e some
     * quando eles mudam a interface.
     */
    nome: "Facebook",
    url: "https://www.facebook.com/profile.php?id=100095473686769",
  },
  {
    nome: "TikTok",
    url: "https://www.tiktok.com/@blackout.motos",
  },
  { nome: "YouTube", url: "" },
];
/*
 * Avaliações no Google.
 *
 * O site não copia as avaliações: ele manda o cliente ler
 * no próprio Google, onde ele confia mais e onde elas estão
 * sempre atualizadas. Sem chave de API, sem conta de
 * cobrança e sem serviço de terceiro para pagar.
 *
 * `perfil` abre a ficha da loja; `avaliar` abre a caixa de
 * escrever avaliação. Enquanto não vierem os endereços
 * curtos do Perfil da Empresa, os dois caem numa busca pelo
 * nome e endereço da loja, que chega na ficha do mesmo
 * jeito.
 */
export const GOOGLE = {
  /*
   * O endereço curto do Perfil da Empresa. Sem o /review no
   * fim ele abre a ficha da loja; com o /review, abre direto
   * a caixa de escrever - é o link que a loja já manda para
   * o cliente depois da venda.
   */
  /*
   * O identificador da loja no Google. Com ele o site pede a
   * ficha direto, sem antes procurar pelo nome - uma consulta
   * a menos, e consulta ao Google e paga.
   */
  placeId: "ChIJJQFbMn9LzJQR7m8nkBQoDUM",

  perfil: `https://search.google.com/local/reviews?placeid=ChIJJQFbMn9LzJQR7m8nkBQoDUM`,
  avaliar: "https://g.page/r/Ce5vJ5AUKA1DEAI/review",

  /*
   * Nota e total só aparecem na tela quando preenchidos - e
   * só devem ser preenchidos com o que está no Google de
   * verdade. Número inventado aqui vira propaganda enganosa
   * e o cliente confere em dois toques.
   *
   * Fica fixo no código: quando a nota mudar, muda aqui.
   */
  nota: "",
  avaliacoes: "",
};

/* Link do WhatsApp já com a mensagem escrita. */
export function linkWhatsApp(mensagem: string) {
  return `https://wa.me/${
    LOJA.whatsapp
  }?text=${encodeURIComponent(mensagem)}`;
}

export const CONVITE_GERAL =
  "Olá! Vi o site da Blackout Motos e quero falar sobre uma moto.";

export const MENU = [
  { nome: "Início", href: "/" },
  { nome: "Estoque", href: "/estoque" },
  { nome: "Financiamento", href: "/financiamento" },
  { nome: "Compramos sua moto", href: "/compramos-sua-moto" },
  { nome: "Sobre nós", href: "/sobre" },
  { nome: "Contato", href: "/contato" },
];

/*
 * O menu do topo, no computador: Início e os três caminhos que a loja
 * quer à vista (11/11/2026) - o estoque, a simulação e a compra
 * da moto do cliente. Sobre e Contato ficam no
 * rodapé e no menu do celular (MENU, acima).
 */
export const MENU_DO_TOPO = [
  { nome: "Início", href: "/" },
  { nome: "Estoque", href: "/estoque" },
  { nome: "Simulação", href: "/financiamento" },
  { nome: "Compramos sua moto", href: "/compramos-sua-moto" },
];
