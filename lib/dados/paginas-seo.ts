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
  grupo: "marca" | "cilindrada" | "preco" | "tipo";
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
const UF = LOJA.estado;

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
    descricao: `Motos ${nome} usadas e seminovas à venda em ${CIDADE}/${UF}, com fotos reais, preço, ano e km. Financiamento e sua moto na troca na ${LOJA.nome}.`,
    texto: `Todas as ${nome} disponíveis hoje no nosso pátio em ${CIDADE}. Cada moto tem fotos reais, ficha com ano e quilometragem, e você simula a parcela direto na página.`,
    combina: (moto: MotoSite) => paraSlug(moto.marca || "") === slug,
  }));
}

const PAGINAS_DE_CILINDRADA: PaginaDeBusca[] = CILINDRADAS.map((cc) => ({
  slug: `${cc}cc`,
  rotulo: `${cc} cc`,
  grupo: "cilindrada" as const,
  titulo: `Motos ${cc} cc seminovas em ${CIDADE}`,
  h1: `Motos ${cc} cc seminovas`,
  descricao: `Motos ${cc} cilindradas usadas à venda em ${CIDADE}/${UF}: fotos reais, preço, ano e km. Financiamento facilitado e troca na ${LOJA.nome}.`,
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
    descricao: `Motos usadas ${frase} à venda em ${CIDADE}/${UF}. Fotos reais, preço à vista, financiamento e sua moto na troca na ${LOJA.nome}.`,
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
    descricao: `Motos ${nome} usadas à venda em ${CIDADE}/${UF}: fotos reais, preço, ano e km. Financiamento e troca na ${LOJA.nome}.`,
    texto: `Motos ${nome} ${TEXTO_DO_TIPO[chave]}. Estas são as disponíveis hoje no nosso pátio em ${CIDADE}.`,
    combina: (moto: MotoSite) => categoriaDaMoto(moto) === chave,
  };
});

/*
 * Todas as páginas possíveis para o estoque de hoje.
 *
 * Se um slug de marca coincidir com outro grupo (improvável),
 * vale o primeiro da lista: tipo, cilindrada, preço, marca.
 */
export function paginasDeBusca(motos: MotoSite[]): PaginaDeBusca[] {
  const todas = [
    ...PAGINAS_DE_TIPO,
    ...PAGINAS_DE_CILINDRADA,
    ...PAGINAS_DE_PRECO,
    ...paginasDeMarca(motos),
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
  tipo: "Por tipo",
  cilindrada: "Por cilindrada",
  preco: "Por preço",
};
