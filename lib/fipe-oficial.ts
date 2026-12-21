/*
 * TABELA FIPE DIRETO DA FONTE OFICIAL (21/12/2026)
 *
 * A loja pediu que os valores da FIPE do sistema acompanhem o
 * site da própria Fundação (fipe.org.br), que é a referência de
 * mercado. Até aqui a consulta ia para fipe.parallelum.com.br,
 * uma cópia gratuita dos mesmos dados. Conferido em 21/12/2026:
 * os códigos de marca/modelo/ano são os mesmos nas duas, então
 * os vínculos já salvos nas motos continuam valendo.
 *
 * O serviço usado é o mesmo que a página de consulta do site
 * oficial chama (veiculos.fipe.org.br/api/veiculos). Ele só
 * aceita POST de formulário e não libera chamada do navegador,
 * por isso roda aqui, no servidor (rota /api/fipe).
 *
 * Moto é o tipo de veículo 2. O ano vem como "2022-1": ano do
 * modelo e código do combustível. "32000" é como a FIPE chama a
 * moto zero km.
 */

const BASE = "https://veiculos.fipe.org.br/api/veiculos";
const TIPO_MOTO = "2";

export type Opcao = { code: string; name: string };

export type ValorFipe = {
  valor: number;
  mesReferencia: string;
  codigoFipe: string;
  modelo: string;
};

async function chamar<T>(servico: string, campos: Record<string, string>, guardarPor = 0): Promise<T> {
  const corpo = new URLSearchParams(campos).toString();

  const resposta = await fetch(`${BASE}/${servico}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Referer: "https://veiculos.fipe.org.br/",
    },
    body: corpo,
    ...(guardarPor > 0 ? { next: { revalidate: guardarPor } } : { cache: "no-store" as const }),
  });

  if (!resposta.ok) throw new Error(`FIPE respondeu ${resposta.status}`);

  const dados = await resposta.json();

  /* Erro vem no corpo com HTTP 200: {"codigo":"2","erro":"Parâmetros inválidos"}. */
  if (dados && !Array.isArray(dados) && dados.erro) {
    throw new Error(`FIPE: ${dados.erro}`);
  }

  return dados as T;
}

/* A tabela do mês (a primeira da lista é a mais nova). Guardada por 6 horas. */
export async function tabelaAtual() {
  const lista = await chamar<Array<{ Codigo: number; Mes: string }>>(
    "ConsultarTabelaDeReferencia",
    {},
    6 * 60 * 60
  );
  const atual = lista[0];
  if (!atual) throw new Error("FIPE sem tabela de referência");
  return { codigo: String(atual.Codigo), mes: atual.Mes.trim() };
}

export async function marcas(): Promise<Opcao[]> {
  const { codigo } = await tabelaAtual();
  const lista = await chamar<Array<{ Label: string; Value: string }>>(
    "ConsultarMarcas",
    { codigoTabelaReferencia: codigo, codigoTipoVeiculo: TIPO_MOTO },
    6 * 60 * 60
  );
  return lista.map((m) => ({ code: String(m.Value), name: m.Label.trim() }));
}

export async function modelos(marca: string): Promise<Opcao[]> {
  const { codigo } = await tabelaAtual();
  const dados = await chamar<{ Modelos: Array<{ Label: string; Value: number }> }>(
    "ConsultarModelos",
    { codigoTabelaReferencia: codigo, codigoTipoVeiculo: TIPO_MOTO, codigoMarca: marca },
    6 * 60 * 60
  );
  return (dados.Modelos || []).map((m) => ({ code: String(m.Value), name: m.Label.trim() }));
}

export async function anos(marca: string, modelo: string): Promise<Opcao[]> {
  const { codigo } = await tabelaAtual();
  const lista = await chamar<Array<{ Label: string; Value: string }>>(
    "ConsultarAnoModelo",
    {
      codigoTabelaReferencia: codigo,
      codigoTipoVeiculo: TIPO_MOTO,
      codigoMarca: marca,
      codigoModelo: modelo,
    },
    6 * 60 * 60
  );
  return lista.map((a) => ({
    code: String(a.Value),
    name: a.Label.trim().startsWith("32000") ? "Zero km" : a.Label.trim(),
  }));
}

function numeroDoPreco(texto: string) {
  return Number(String(texto).replace(/[^\d,]/g, "").replace(",", "."));
}

/* O valor do mês atual para marca, modelo e ano ("2022-1"). */
export async function valor(marca: string, modelo: string, ano: string): Promise<ValorFipe> {
  const { codigo } = await tabelaAtual();
  const [anoModelo, combustivel] = ano.split("-");

  const dados = await chamar<{
    Valor: string;
    MesReferencia: string;
    CodigoFipe: string;
    Modelo: string;
  }>("ConsultarValorComTodosParametros", {
    codigoTabelaReferencia: codigo,
    codigoTipoVeiculo: TIPO_MOTO,
    codigoMarca: marca,
    codigoModelo: modelo,
    anoModelo: anoModelo || "",
    codigoTipoCombustivel: combustivel || "1",
    tipoVeiculo: "moto",
    modeloCodigoExterno: "",
    tipoConsulta: "tradicional",
  });

  const numero = numeroDoPreco(dados.Valor);
  if (!Number.isFinite(numero) || numero <= 0) throw new Error("FIPE sem valor para esse ano");

  return {
    valor: numero,
    mesReferencia: dados.MesReferencia.trim(),
    codigoFipe: dados.CodigoFipe,
    modelo: dados.Modelo,
  };
}
