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

export type BuscaNoGoogle = {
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
  limite: number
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
 * Erro aqui dentro SOBE, de propósito: o cache só guarda o que
 * deu certo. Se devolvesse "falhou", uma queda de um minuto do
 * Google ficaria seis horas na tela.
 */
const buscarGuardado = unstable_cache(
  async (): Promise<BuscaNoGoogle | null> => {
    const acesso = await pegarAcesso();
    const agora = new Date();

    const dias = (
      await consultar(
        acesso,
        diaISO(new Date(agora.getTime() - 45 * UM_DIA)),
        diaISO(agora),
        "date",
        60
      )
    ).sort((a, b) => a.chave.localeCompare(b.chave));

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

    const [pesquisas, paginas, aparelhos] = await Promise.all([
      consultar(acesso, inicioMes, ate, "query", 250).then(maiores),
      consultar(acesso, inicioMes, ate, "page", 250).then(maiores),
      consultar(acesso, inicioMes, ate, "device", 3),
    ]);

    return {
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
  ["google-busca-v2"],
  { revalidate: SEIS_HORAS }
);

export async function buscaNoGoogle(): Promise<RespostaDaBusca> {
  if (
    !process.env.GOOGLE_BUSCA_CLIENT_ID ||
    !process.env.GOOGLE_BUSCA_CLIENT_SECRET ||
    !process.env.GOOGLE_BUSCA_REFRESH_TOKEN
  ) {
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
