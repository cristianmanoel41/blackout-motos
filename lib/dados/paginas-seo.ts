/*
 * AS PÁGINAS DE BUSCA (/seminovas/...)
 *
 * Quem procura no Google não digita "estoque": digita "honda
 * usada são josé dos campos", "moto 160 seminova" ou "moto até
 * 15 mil". Cada uma dessas buscas ganha aqui uma página própria,
 * com título, texto e as motos que respondem a ela.
 *
 * Tudo sai do estoque do dia - nada de lista escrita à mão.
 * Marca que a loja não tem hoje não vira página (o link antigo
 * cai no "não encontrada"). As faixas fixas - tipo, cilindrada,
 * preço - sempre abrem, mas vazias saem do mapa do site e pedem
 * ao Google para não indexar até chegar moto de novo.
 *
 * O caminho é /seminovas e não /motos: /motos/ é tela do sistema
 * e o robots.txt bloqueia.
 */

import {
  CATEGORIAS,
  CILINDRADAS,
  FAIXAS_DE_PRECO,
  cabeNaFaixa,
  categoriaDaMoto,
  cilindradaDaMoto,
  tituloDaMoto,
  type Categoria,
  type MotoSite,
} from "@/lib/dados/moto-site";
import { LOJA } from "@/lib/dados/loja";

export type PaginaDeBusca = {
  slug: string;
  /* Nome curto, para os atalhos: "Honda", "160 cc". */
  rotulo: string;
  grupo: "marca" | "modelo" | "cilindrada" | "preco" | "tipo";
  /* Slug da marca, nas páginas de marca e de modelo. */
  marca?: string;
  titulo: string;
  h1: string;
  descricao: string;
  texto: string;
  combina: (moto: MotoSite) => boolean;
};

function paraSlug(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const CIDADE = LOJA.cidade;

/* As marcas que a loja tem hoje. */
function paginasDeMarca(motos: MotoSite[]): PaginaDeBusca[] {
  const marcas = new Map<string, string>();

  motos.forEach((moto) => {
    if (!moto.marca?.trim()) return;
    const slug = paraSlug(moto.marca);
    if (slug && !marcas.has(slug)) marcas.set(slug, tituloDaMoto(moto.marca));
  });

  return [...marcas].map(([slug, nome]) => ({
    slug,
    rotulo: nome,
    grupo: "marca" as const,
    titulo: `Motos ${nome} seminovas em ${CIDADE}`,
    h1: `${nome} seminovas`,
    descricao: `Motos ${nome} usadas e seminovas à venda em ${CIDADE} (${LOJA.cidadeCurta}), com fotos reais, preço, ano e km. Financiamento e sua moto na troca na ${LOJA.nome}.`,
    texto: `Todas as ${nome} disponíveis hoje no nosso pátio em ${CIDADE}. Cada moto tem fotos reais, ficha com ano e quilometragem, e você simula a parcela direto na página.`,
    marca: slug,
    combina: (moto: MotoSite) => paraSlug(moto.marca || "") === slug,
  }));
}

/*
 * OS MODELOS
 *
 * Muita gente pesquisa o modelo, não a marca: "cg 160 usada",
 * "fazer 250 seminova", "bros 160 são josé". O cadastro escreve
 * o mesmo modelo de vários jeitos ("FZ25 FAZER", "CB 300F" e
 * "CB300F", "CG 160 Fan" e "CG 160 Start"), então os modelos
 * conhecidos ficam nesta lista, com o nome que as pessoas
 * pesquisam. A conferência é feita no texto sem espaços - assim
 * "CB 300F" e "CB300F" caem na mesma página.
 *
 * Modelo que não está na lista ainda ganha página, com o nome
 * tirado do cadastro (veja modeloDoCadastro). Para dar um nome
 * melhor, basta acrescentar uma linha aqui.
 *
 * A ordem importa: vale a primeira que bate (Titan antes da CG).
 */
type ModeloConhecido = {
  marca: string;
  slug: string;
  nome: string;
  casa: RegExp;
};

const MODELOS: ModeloConhecido[] = [
  { marca: "honda", slug: "honda-titan-160", nome: "Titan 160", casa: /titan160|cg160titan/ },
  { marca: "honda", slug: "honda-cg-160", nome: "CG 160", casa: /cg160/ },
  { marca: "honda", slug: "honda-cb-250f-twister", nome: "CB 250F Twister", casa: /cb250f|twister250/ },
  { marca: "honda", slug: "honda-cb-300f-twister", nome: "CB 300F Twister", casa: /cb300f/ },
  { marca: "honda", slug: "honda-bros-160", nome: "Bros 160", casa: /nxr160|bros160/ },
  { marca: "honda", slug: "honda-xre-300", nome: "XRE 300", casa: /xre300/ },
  { marca: "honda", slug: "honda-xre-190", nome: "XRE 190", casa: /xre190/ },
  { marca: "honda", slug: "honda-pcx", nome: "PCX", casa: /pcx/ },
  { marca: "honda", slug: "honda-biz", nome: "Biz", casa: /biz/ },
  { marca: "honda", slug: "honda-pop-110", nome: "Pop 110", casa: /pop110|pop/ },
  { marca: "honda", slug: "honda-elite-125", nome: "Elite 125", casa: /elite/ },
  { marca: "honda", slug: "honda-adv", nome: "ADV", casa: /adv1[56]0/ },
  { marca: "yamaha", slug: "yamaha-fazer-250", nome: "Fazer 250", casa: /fz25|fazer250/ },
  { marca: "yamaha", slug: "yamaha-fazer-150", nome: "Fazer 150", casa: /fz15|fazer150/ },
  { marca: "yamaha", slug: "yamaha-lander-250", nome: "Lander 250", casa: /lander|xtz250/ },
  { marca: "yamaha", slug: "yamaha-factor-125", nome: "Factor 125", casa: /ybr125|factor125/ },
  { marca: "yamaha", slug: "yamaha-factor-150", nome: "Factor 150", casa: /ybr150|factor150/ },
  { marca: "yamaha", slug: "yamaha-crosser-150", nome: "Crosser 150", casa: /crosser/ },
  { marca: "yamaha", slug: "yamaha-nmax", nome: "NMAX", casa: /nmax/ },
  { marca: "yamaha", slug: "yamaha-xmax", nome: "XMAX", casa: /xmax/ },
  { marca: "yamaha", slug: "yamaha-neo-125", nome: "Neo 125", casa: /^neo/ },
  { marca: "yamaha", slug: "yamaha-fluo", nome: "Fluo", casa: /fluo/ },
  { marca: "yamaha", slug: "yamaha-mt-03", nome: "MT-03", casa: /mt03/ },
  { marca: "royal-enfield", slug: "royal-enfield-meteor-350", nome: "Meteor 350", casa: /meteor/ },
  { marca: "royal-enfield", slug: "royal-enfield-classic-350", nome: "Classic 350", casa: /classic/ },
  { marca: "royal-enfield", slug: "royal-enfield-hunter-350", nome: "Hunter 350", casa: /hunter/ },
  { marca: "royal-enfield", slug: "royal-enfield-himalayan", nome: "Himalayan", casa: /himalayan/ },
];

function semEspaco(texto: string) {
  return paraSlug(texto).replace(/-/g, "");
}

/*
 * Modelo fora da lista: as palavras do modelo até o primeiro
 * número ("Meteor 350 Fireball" -> "Meteor 350", "NMAX" ->
 * "NMAX"). Acabamento e versão ficam de fora.
 */
function modeloDoCadastro(modelo: string) {
  const palavras = modelo.trim().split(/\s+/).filter(Boolean);
  const comNumero = palavras.findIndex((palavra) => /\d/.test(palavra));

  return palavras.slice(0, comNumero >= 0 ? comNumero + 1 : 1).join(" ");
}

export type ModeloDaMoto = {
  slug: string;
  marca: string;
  nomeDaMarca: string;
  nome: string;
};

/*
 * O modelo a partir de um texto solto - serve também para o
 * endereço de moto que já foi vendida, que só tem o slug.
 */
export function modeloPeloTexto(
  marca: string,
  texto: string
): ModeloDaMoto | null {
  const daMarca = paraSlug(marca);

  if (!daMarca) return null;

  const nomeDaMarca = tituloDaMoto(marca);
  const compacto = semEspaco(texto);
  const conhecido = MODELOS.find(
    (item) => item.marca === daMarca && item.casa.test(compacto)
  );

  if (conhecido) {
    return { slug: conhecido.slug, marca: daMarca, nomeDaMarca, nome: conhecido.nome };
  }

  const nome = tituloDaMoto(modeloDoCadastro(texto));
  const slug = paraSlug(`${daMarca} ${nome}`);

  if (!nome || slug === daMarca) return null;

  return { slug, marca: daMarca, nomeDaMarca, nome };
}

export function modeloDaMoto(moto: MotoSite) {
  return modeloPeloTexto(
    moto.marca || "",
    [moto.modelo, moto.versao].filter(Boolean).join(" ")
  );
}

function paginaDeModelo(modelo: ModeloDaMoto): PaginaDeBusca {
  const nome = `${modelo.nomeDaMarca} ${modelo.nome}`;

  return {
    slug: modelo.slug,
    rotulo: modelo.nome,
    grupo: "modelo",
    marca: modelo.marca,
    titulo: `${nome} usada e seminova em ${CIDADE}`,
    h1: `${nome} seminovas`,
    descricao: `${nome} usada à venda em ${CIDADE} (${LOJA.cidadeCurta}): fotos reais, preço, ano e km de cada uma. Financiamento e sua moto na troca na ${LOJA.nome}.`,
    texto: `Todas as ${nome} disponíveis hoje no nosso pátio em ${CIDADE}, de anos e versões diferentes. Compare preço, ano e quilometragem e simule a parcela na página de cada uma.`,
    combina: (moto: MotoSite) => modeloDaMoto(moto)?.slug === modelo.slug,
  };
}

/*
 * Os modelos da lista sempre abrem (vazios, com "não indexar",
 * como as faixas fixas): o link de uma CG 160 continua de pé
 * quando a última é vendida. Os de fora da lista só existem
 * enquanto houver moto deles.
 */
function paginasDeModelo(motos: MotoSite[]): PaginaDeBusca[] {
  const marcas = new Map<string, string>();

  motos.forEach((moto) => {
    if (moto.marca?.trim()) marcas.set(paraSlug(moto.marca), moto.marca);
  });

  const daLista = MODELOS.map((item) =>
    paginaDeModelo({
      slug: item.slug,
      marca: item.marca,
      nomeDaMarca: tituloDaMoto(
        marcas.get(item.marca) || item.marca.replace(/-/g, " ")
      ),
      nome: item.nome,
    })
  );

  const doEstoque = motos
    .map(modeloDaMoto)
    .filter((modelo): modelo is ModeloDaMoto => Boolean(modelo))
    .map(paginaDeModelo);

  return [...daLista, ...doEstoque];
}

const PAGINAS_DE_CILINDRADA: PaginaDeBusca[] = CILINDRADAS.map((cc) => ({
  slug: `${cc}cc`,
  rotulo: `${cc} cc`,
  grupo: "cilindrada" as const,
  titulo: `Motos ${cc} cc seminovas em ${CIDADE}`,
  h1: `Motos ${cc} cc seminovas`,
  descricao: `Motos ${cc} cilindradas usadas à venda em ${CIDADE} (${LOJA.cidadeCurta}): fotos reais, preço, ano e km. Financiamento facilitado e troca na ${LOJA.nome}.`,
  texto: `As motos de ${cc} cc disponíveis hoje na ${LOJA.nome}, em ${CIDADE}. Fotos do nosso pátio, ficha completa e simulação de parcela em cada uma.`,
  combina: (moto: MotoSite) => cilindradaDaMoto(moto) === cc,
}));

const PAGINAS_DE_PRECO: PaginaDeBusca[] = FAIXAS_DE_PRECO.map((faixa) => {
  const mil = faixa.ate !== null ? faixa.ate / 1000 : faixa.de / 1000;
  const frase = faixa.ate !== null ? `até R$ ${mil} mil` : `acima de R$ ${mil} mil`;

  return {
    slug: faixa.chave,
    rotulo: faixa.nome,
    grupo: "preco" as const,
    titulo: `Motos usadas ${frase} em ${CIDADE}`,
    h1: `Motos seminovas ${frase}`,
    descricao: `Motos usadas ${frase} à venda em ${CIDADE} (${LOJA.cidadeCurta}). Fotos reais, preço à vista, financiamento e sua moto na troca na ${LOJA.nome}.`,
    texto: `As motos do nosso estoque ${frase}, com preço à vista na ficha. Quer parcelar? Simule direto na página de cada moto.`,
    combina: (moto: MotoSite) => cabeNaFaixa(moto, faixa.chave),
  };
});

const TEXTO_DO_TIPO: Record<Exclude<Categoria, "todas">, string> = {
  street: "para o dia a dia e o trabalho na cidade",
  trail: "para asfalto e terra, com posição alta e suspensão longa",
  scooter: "automáticas, práticas e econômicas para a cidade",
  esportiva: "para quem quer desempenho e estilo",
};

const PAGINAS_DE_TIPO: PaginaDeBusca[] = CATEGORIAS.filter(
  (item) => item.chave !== "todas"
).map((item) => {
  const chave = item.chave as Exclude<Categoria, "todas">;
  const nome = chave === "esportiva" ? "esportivas" : chave;

  return {
    slug: chave === "esportiva" ? "esportivas" : chave,
    rotulo: item.nome,
    grupo: "tipo" as const,
    titulo: `Motos ${nome} seminovas em ${CIDADE}`,
    h1: `Motos ${nome} seminovas`,
    descricao: `Motos ${nome} usadas à venda em ${CIDADE} (${LOJA.cidadeCurta}): fotos reais, preço, ano e km. Financiamento e troca na ${LOJA.nome}.`,
    texto: `Motos ${nome} ${TEXTO_DO_TIPO[chave]}. Estas são as disponíveis hoje no nosso pátio em ${CIDADE}.`,
    combina: (moto: MotoSite) => categoriaDaMoto(moto) === chave,
  };
});

/*
 * Todas as páginas possíveis para o estoque de hoje.
 *
 * Se um slug de marca coincidir com outro grupo (improvável),
 * vale o primeiro da lista: tipo, cilindrada, preço, marca,
 * modelo.
 */
export function paginasDeBusca(motos: MotoSite[]): PaginaDeBusca[] {
  const todas = [
    ...PAGINAS_DE_TIPO,
    ...PAGINAS_DE_CILINDRADA,
    ...PAGINAS_DE_PRECO,
    ...paginasDeMarca(motos),
    ...paginasDeModelo(motos),
  ];

  const vistos = new Set<string>();

  return todas.filter((pagina) => {
    if (vistos.has(pagina.slug)) return false;
    vistos.add(pagina.slug);
    return true;
  });
}

/* Só as que têm moto hoje: são estas que entram no mapa e nos atalhos. */
export function paginasComMoto(motos: MotoSite[]) {
  return paginasDeBusca(motos)
    .map((pagina) => ({
      pagina,
      total: motos.filter(pagina.combina).length,
    }))
    .filter((item) => item.total > 0);
}

export function paginaPorSlug(motos: MotoSite[], slug: string) {
  return paginasDeBusca(motos).find((pagina) => pagina.slug === slug) || null;
}

export const NOMES_DOS_GRUPOS: Record<PaginaDeBusca["grupo"], string> = {
  marca: "Por marca",
  modelo: "Por modelo",
  tipo: "Por tipo",
  cilindrada: "Por cilindrada",
  preco: "Por preço",
};

/*
 * O LINK DE UMA MOTO QUE JÁ SAIU DO ESTOQUE
 *
 * Moto vendida some da função do banco, e o link dela (no
 * Instagram, no WhatsApp, no Google) caía no "não encontrada":
 * o cliente ia embora. Agora o link mostra que a moto saiu e
 * oferece as parecidas de hoje.
 *
 * O banco não guarda o slug, então a moto é lida do próprio
 * endereço: "honda-cg-160-fan-2022" -> Honda, CG 160 Fan, 2022.
 * Só vale endereço com marca conhecida e ano no fim; o resto
 * continua no "não encontrada".
 */
const MARCAS_CONHECIDAS = [
  "royal-enfield",
  "harley-davidson",
  "honda",
  "yamaha",
  "suzuki",
  "kawasaki",
  "bmw",
  "triumph",
  "ktm",
  "ducati",
  "dafra",
  "shineray",
  "haojue",
  "kymco",
  "bajaj",
];

export type MotoQueSaiu = {
  nome: string;
  ano: string;
  marca: string;
  nomeDaMarca: string;
  modelo: ModeloDaMoto | null;
};

export function motoQueSaiu(
  slug: string,
  motos: MotoSite[]
): MotoQueSaiu | null {
  const partes = /^([a-z0-9-]+?)-((?:19|20)\d{2})(?:-[0-9a-f]{6})?$/.exec(slug);

  if (!partes) return null;

  const [, resto, ano] = partes;

  const marcas = new Set(MARCAS_CONHECIDAS);
  motos.forEach((moto) => {
    if (moto.marca) marcas.add(paraSlug(moto.marca));
  });

  /* A marca mais comprida primeiro: "royal-enfield" antes de "royal". */
  const marca = [...marcas]
    .sort((a, b) => b.length - a.length)
    .find((item) => resto.startsWith(`${item}-`));

  if (!marca) return null;

  const modelo = resto.slice(marca.length + 1).replace(/-/g, " ");

  if (!modelo.trim()) return null;

  const nomeDaMarca = tituloDaMoto(marca.replace(/-/g, " "));

  return {
    nome: `${nomeDaMarca} ${tituloDaMoto(modelo)}`,
    ano,
    marca,
    nomeDaMarca,
    modelo: modeloPeloTexto(marca.replace(/-/g, " "), modelo),
  };
}

/*
 * As motos de hoje para quem chegou num link antigo: primeiro o
 * mesmo modelo, depois a mesma marca, depois as mais novas.
 */
export function substitutasDe(
  saiu: MotoQueSaiu,
  motos: MotoSite[],
  quantas = 8
) {
  const nota = (moto: MotoSite) => {
    if (saiu.modelo && modeloDaMoto(moto)?.slug === saiu.modelo.slug) return 2;
    if (paraSlug(moto.marca || "") === saiu.marca) return 1;
    return 0;
  };

  /* sort é estável: dentro da mesma nota fica a ordem do estoque. */
  return [...motos].sort((a, b) => nota(b) - nota(a)).slice(0, quantas);
}
