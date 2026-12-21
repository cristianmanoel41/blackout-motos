/*
 * O que o Google Search Console sabe do site, para o painel.
 *
 * As visitas (visitas-site.ts) contam quem ENTROU. Isto conta o
 * passo anterior: quantas vezes a loja apareceu na busca do
 * Google, o que a pessoa digitou e em que posição o site estava.
 *
 * Roda só no servidor. O acesso é de leitura, autorizado uma vez
 * pela conta Google da loja em 16/12/2026, e mora em três
 * variáveis sem o prefixo NEXT_PUBLIC_:
 *
 *   GOOGLE_BUSCA_CLIENT_ID
 *   GOOGLE_BUSCA_CLIENT_SECRET
 *   GOOGLE_BUSCA_REFRESH_TOKEN
 *
 * Se a conta Google retirar o acesso ou trocar a senha, pode ser
 * preciso autorizar de novo. O painel avisa em vez de quebrar.
 *
 * O resultado fica guardado por 6 horas: o Google fecha os
 * números com uns dois dias de atraso, então perguntar a cada
 * abertura da tela só a deixaria lenta.
 */

import { unstable_cache } from "next/cache";

/* O endereço exato cadastrado no Search Console, com a barra. */
const SITE = "https://blackoutmotos.com.br/";
const SEIS_HORAS = 6 * 60 * 60;
const UM_DIA = 24 * 60 * 60 * 1000;
const QUANTOS = 10;

export type NumerosDaBusca = {
  cliques: number;
  aparicoes: number;
  /* Média, pesada pelas aparições. 1 é o topo da busca. */
  posicao: number;
};

export type LinhaDaBusca = NumerosDaBusca & { chave: string };

/*
 * A última mexida grande no site pensada para o Google.
 *
 * A tela compara os dias antes e depois desta data e responde,
 * sozinha, "já deu diferença?". Fez outra mudança grande? Troque
 * a data e o texto aqui.
 */
export const MUDANCA = {
  dia: "2026-12-16",
  oque: "SJC nos títulos e atalhos de busca na página inicial",
  /* Quantas páginas o Google listava naquele dia. */
  paginasDentro: 18,
  paginasTotal: 56,
};

/* Menos que isto depois da mudança, ainda é cedo para concluir. */
export const DIAS_PARA_CONCLUIR = 14;

export type MediaPorDia = {
  dias: number;
  cliques: number;
  aparicoes: number;
};

export type GrupoDeBusca = {
  nome: string;
  exemplo: string;
  agora: NumerosDaBusca;
  antes: NumerosDaBusca;
};

export type DiaDaBusca = {
  dia: string;
  cliques: number;
  aparicoes: number;
  /* O Google ainda não fechou: pode subir. */
  parcial: boolean;
};

export type BuscaNoGoogle = {
  dias: DiaDaBusca[];
  mudanca: { antes: MediaPorDia; depois: MediaPorDia };
  grupos: GrupoDeBusca[];
  semana: NumerosDaBusca;
  mes: NumerosDaBusca;
  /* Nulo enquanto não houver uma semana anterior inteira. */
  semanaAnterior: NumerosDaBusca | null;
  /* Último dia com número fechado, AAAA-MM-DD. */
  ate: string;
  pesquisas: LinhaDaBusca[];
  paginas: LinhaDaBusca[];
  aparelhos: LinhaDaBusca[];
};

export type RespostaDaBusca =
  | { estado: "ok"; dados: BuscaNoGoogle }
  | { estado: "sem-chave" | "sem-dados" | "falhou" };

type LinhaDoGoogle = {
  keys?: string[];
  clicks?: number;
  impressions?: number;
  position?: number;
};

function diaISO(data: Date) {
  return data.toISOString().slice(0, 10);
}

function somarDias(dia: string, quantos: number) {
  return diaISO(
    new Date(new Date(`${dia}T00:00:00Z`).getTime() + quantos * UM_DIA)
  );
}

async function pegarAcesso(): Promise<string> {
  const resposta = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_BUSCA_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_BUSCA_CLIENT_SECRET || "",
      refresh_token: process.env.GOOGLE_BUSCA_REFRESH_TOKEN || "",
      grant_type: "refresh_token",
    }),
  });

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok || !dados?.access_token) {
    throw new Error(
      `acesso recusado (${dados?.error || resposta.status})`
    );
  }

  return dados.access_token;
}

async function consultar(
  acesso: string,
  inicio: string,
  fim: string,
  dimensao: "date" | "query" | "page" | "device",
  limite: number,
  /* Traz também os últimos dias, que o Google ainda não fechou. */
  comParciais = false
): Promise<LinhaDaBusca[]> {
  const resposta = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
      SITE
    )}/searchAnalytics/query`,
    {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${acesso}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: inicio,
        endDate: fim,
        dimensions: [dimensao],
        rowLimit: limite,
        dataState: comParciais ? "all" : "final",
      }),
    }
  );

  if (!resposta.ok) {
    throw new Error(`consulta por ${dimensao}: ${resposta.status}`);
  }

  const dados = await resposta.json();

  return ((dados?.rows || []) as LinhaDoGoogle[]).map((linha) => ({
    chave: linha.keys?.[0] || "",
    cliques: linha.clicks || 0,
    aparicoes: linha.impressions || 0,
    posicao: linha.position || 0,
  }));
}

function somar(linhas: LinhaDaBusca[]): NumerosDaBusca {
  const aparicoes = linhas.reduce((t, l) => t + l.aparicoes, 0);

  return {
    cliques: linhas.reduce((t, l) => t + l.cliques, 0),
    aparicoes,
    posicao:
      aparicoes > 0
        ? linhas.reduce((t, l) => t + l.posicao * l.aparicoes, 0) /
          aparicoes
        : 0,
  };
}

/* O Google desempata por ordem alfabética; para a loja, entre
   duas sem clique, importa a que mais apareceu. */
function maiores(linhas: LinhaDaBusca[]) {
  return [...linhas]
    .sort((a, b) => b.cliques - a.cliques || b.aparicoes - a.aparicoes)
    .slice(0, QUANTOS);
}

/*
 * As buscas que interessam à loja, juntas por intenção.
 *
 * Uma por uma são duas ou três aparições, e a posição pula sem
 * motivo; somadas dão para acompanhar. A ordem importa: cada
 * pesquisa entra no primeiro grupo que servir.
 */
const GRUPOS: { nome: string; exemplo: string; serve: RegExp }[] = [
  {
    nome: "Pelo nome da loja",
    exemplo: "blackout motos",
    serve: /black ?out|black motos/,
  },
  {
    nome: "Perto de mim",
    exemplo: "loja de moto perto de mim",
    serve: /perto|proxim/,
  },
  {
    nome: "Na cidade",
    exemplo: "loja de moto sjc",
    serve: /\bsjc\b|sao jose dos campos/,
  },
  {
    nome: "Loja ou moto, sem dizer a cidade",
    exemplo: "loja de motos, fazer 250 usada",
    serve: /./,
  },
];

function agrupar(agora: LinhaDaBusca[], antes: LinhaDaBusca[]): GrupoDeBusca[] {
  const separar = (linhas: LinhaDaBusca[]) => {
    const caixas = GRUPOS.map(() => [] as LinhaDaBusca[]);

    for (const linha of linhas) {
      const texto = linha.chave
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
      const qual = GRUPOS.findIndex((grupo) => grupo.serve.test(texto));
      if (qual >= 0) caixas[qual].push(linha);
    }

    return caixas.map(somar);
  };

  const a = separar(agora);
  const b = separar(antes);

  return GRUPOS.map(({ nome, exemplo }, i) => ({
    nome,
    exemplo,
    agora: a[i],
    antes: b[i],
  }));
}

/* Dia sem linha é dia zerado: entra na conta da média. */
function mediaPorDia(
  linhas: LinhaDaBusca[],
  de: string,
  ate: string
): MediaPorDia {
  const dias =
    Math.round(
      (new Date(`${ate}T00:00:00Z`).getTime() -
        new Date(`${de}T00:00:00Z`).getTime()) /
        UM_DIA
    ) + 1;

  if (dias <= 0) return { dias: 0, cliques: 0, aparicoes: 0 };

  const soma = somar(linhas.filter((l) => l.chave >= de && l.chave <= ate));

  return {
    dias,
    cliques: soma.cliques / dias,
    aparicoes: soma.aparicoes / dias,
  };
}

/*
 * Erro aqui dentro SOBE, de propósito: o cache só guarda o que
 * deu certo. Se devolvesse "falhou", uma queda de um minuto do
 * Google ficaria seis horas na tela.
 */
const buscarGuardado = unstable_cache(
  async (): Promise<BuscaNoGoogle | null> => {
    const acesso = await pegarAcesso();
    const agora = new Date();

    const hoje = diaISO(agora);
    const comeco = somarDias(hoje, -45);
    const porDia = (parciais: boolean) =>
      consultar(acesso, comeco, hoje, "date", 60, parciais).then((linhas) =>
        linhas.sort((a, b) => a.chave.localeCompare(b.chave))
      );

    const [dias, diasComParciais] = await Promise.all([
      porDia(false),
      porDia(true),
    ]);

    if (dias.length === 0) return null;

    /* Os períodos terminam no último dia FECHADO, não hoje: contar
       dia que o Google ainda não somou faria a semana parecer pior
       do que foi. */
    const primeiro = dias[0].chave;
    const ate = dias[dias.length - 1].chave;
    const inicioMes = somarDias(ate, -29);
    const inicioSemana = somarDias(ate, -6);
    const inicioAnterior = somarDias(ate, -13);

    const entre = (de: string, a: string) =>
      dias.filter((dia) => dia.chave >= de && dia.chave <= a);

    const [pesquisas, paginas, aparelhos, daSemana, daAnterior] =
      await Promise.all([
        consultar(acesso, inicioMes, ate, "query", 250).then(maiores),
        consultar(acesso, inicioMes, ate, "page", 250).then(maiores),
        consultar(acesso, inicioMes, ate, "device", 3),
        consultar(acesso, inicioSemana, ate, "query", 1000),
        consultar(acesso, inicioAnterior, somarDias(ate, -7), "query", 1000),
      ]);

    /* Hoje fica de fora: de manhã ele está quase zerado e puxaria
       a média para baixo. */
    const ontem = somarDias(hoje, -1);
    const antesDaMudanca = somarDias(MUDANCA.dia, -DIAS_PARA_CONCLUIR);
    const fimDoDepois = somarDias(MUDANCA.dia, DIAS_PARA_CONCLUIR * 2);

    const calendario: DiaDaBusca[] = [];
    for (
      let dia = primeiro > inicioMes ? primeiro : inicioMes;
      dia <= ontem;
      dia = somarDias(dia, 1)
    ) {
      const linha = diasComParciais.find((l) => l.chave === dia);
      /* Dia novo sem linha ainda não chegou; não é zero. */
      if (!linha && dia > ate) break;
      calendario.push({
        dia,
        cliques: linha?.cliques || 0,
        aparicoes: linha?.aparicoes || 0,
        parcial: dia > ate,
      });
    }

    const ultimoDia = calendario[calendario.length - 1]?.dia || ate;

    return {
      dias: calendario,
      mudanca: {
        antes: mediaPorDia(
          diasComParciais,
          primeiro > antesDaMudanca ? primeiro : antesDaMudanca,
          somarDias(MUDANCA.dia, -1)
        ),
        depois: mediaPorDia(
          diasComParciais,
          somarDias(MUDANCA.dia, 1),
          ultimoDia < fimDoDepois ? ultimoDia : fimDoDepois
        ),
      },
      grupos: agrupar(daSemana, daAnterior),
      semana: somar(entre(inicioSemana, ate)),
      mes: somar(entre(inicioMes, ate)),
      semanaAnterior:
        primeiro <= inicioAnterior
          ? somar(entre(inicioAnterior, somarDias(ate, -7)))
          : null,
      ate,
      pesquisas,
      paginas,
      aparelhos,
    };
  },
  ["google-busca-v3"],
  { revalidate: SEIS_HORAS }
);

/*
 * QUAIS PÁGINAS O GOOGLE JÁ LISTA
 *
 * Pergunta ao Google página por página do mapa do site. Leva
 * vários segundos, então fica guardado por um dia e tem espaço
 * próprio na tela. A cota é de 2.000 perguntas por dia.
 */

export type PaginasNoGoogle = {
  total: number;
  dentro: number;
  /* Sabe que existe, ainda não listou. */
  conhecidas: string[];
  /* Nem descobriu. */
  desconhecidas: string[];
  semResposta: number;
  /* Última vez que o robô leu alguma página. */
  ultimaLeitura: string | null;
  /* Quando esta conferência foi feita (botão "Conferir agora"). */
  conferidoEm?: string;
};

/* A etiqueta que o botão "Conferir agora" usa para renovar a conferência. */
export const ETIQUETA_PAGINAS = "google-paginas";

const perguntarPaginas = unstable_cache(
  async (): Promise<PaginasNoGoogle> => {
    const mapa = await fetch(`${SITE}sitemap.xml`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!mapa.ok) throw new Error(`mapa do site: ${mapa.status}`);

    const enderecos = [
      ...(await mapa.text()).matchAll(/<loc>(.*?)<\/loc>/g),
    ]
      .map((achado) => achado[1])
      .slice(0, 300);
    if (enderecos.length === 0) throw new Error("mapa do site vazio");

    const acesso = await pegarAcesso();
    const resultado: PaginasNoGoogle = {
      total: enderecos.length,
      dentro: 0,
      conhecidas: [],
      desconhecidas: [],
      semResposta: 0,
      ultimaLeitura: null,
    };

    const perguntar = async (endereco: string) => {
      try {
        const resposta = await fetch(
          "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
          {
            method: "POST",
            cache: "no-store",
            signal: AbortSignal.timeout(20000),
            headers: {
              Authorization: `Bearer ${acesso}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ inspectionUrl: endereco, siteUrl: SITE }),
          }
        );
        const indice = (await resposta.json())?.inspectionResult
          ?.indexStatusResult;
        if (!resposta.ok || !indice) throw new Error(String(resposta.status));

        const leitura = indice.lastCrawlTime as string | undefined;
        if (leitura && leitura > (resultado.ultimaLeitura || "")) {
          resultado.ultimaLeitura = leitura;
        }

        if (indice.verdict === "PASS") resultado.dentro += 1;
        else if (/unknown/i.test(indice.coverageState || "")) {
          resultado.desconhecidas.push(endereco);
        } else resultado.conhecidas.push(endereco);
      } catch {
        resultado.semResposta += 1;
      }
    };

    /* Cada resposta leva uns 7 segundos. Trinta por vez fecham o
       site inteiro dentro do tempo do servidor (60 s) e longe do
       limite do Google (600 por minuto). */
    const fila = [...enderecos];
    await Promise.all(
      Array.from({ length: 30 }, async () => {
        for (let proximo = fila.shift(); proximo; proximo = fila.shift()) {
          await perguntar(proximo);
        }
      })
    );

    /* Resposta pela metade não vai para o cache de um dia. */
    if (resultado.semResposta > enderecos.length * 0.1) {
      throw new Error(`${resultado.semResposta} páginas sem resposta`);
    }

    resultado.conhecidas.sort();
    resultado.desconhecidas.sort();
    resultado.conferidoEm = new Date().toISOString();
    return resultado;
  },
  ["google-paginas-v1"],
  { revalidate: 24 * 60 * 60, tags: [ETIQUETA_PAGINAS] }
);

function temChave() {
  return Boolean(
    process.env.GOOGLE_BUSCA_CLIENT_ID &&
      process.env.GOOGLE_BUSCA_CLIENT_SECRET &&
      process.env.GOOGLE_BUSCA_REFRESH_TOKEN
  );
}

export async function paginasNoGoogle(): Promise<PaginasNoGoogle | null> {
  if (!temChave()) return null;

  try {
    return await perguntarPaginas();
  } catch (erro) {
    console.error(
      "Páginas no Google:",
      erro instanceof Error ? erro.message : "erro desconhecido"
    );
    return null;
  }
}

export async function buscaNoGoogle(): Promise<RespostaDaBusca> {
  if (!temChave()) {
    return { estado: "sem-chave" };
  }

  try {
    const dados = await buscarGuardado();
    return dados ? { estado: "ok", dados } : { estado: "sem-dados" };
  } catch (erro) {
    console.error(
      "Busca do Google:",
      erro instanceof Error ? erro.message : "erro desconhecido"
    );
    return { estado: "falhou" };
  }
}
