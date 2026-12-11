import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { comecar } from "@/lib/supabase/comecar";
import { formatarMoeda } from "@/lib/formatadores/moeda";
import { formatarData } from "@/lib/formatadores/data";
import { formatarPlaca } from "@/lib/formatadores/placa";
import { comLogradouro } from "@/lib/formatadores/endereco";
import HistoricoGeral, {
  type RegistroHistorico,
} from "@/components/HistoricoGeral";
import { Plus, HardHat, TrendingUp } from "lucide-react";

/*
 * Histórico geral: vendas de moto e vendas de capacete
 * de balcão na mesma tela.
 *
 * Capacete vendido JUNTO com uma moto não vira uma linha
 * separada: ele já está dentro do valor da venda da moto,
 * e aparece como um selo "+ N capacete(s)" na linha dela.
 */

function moeda(valor: number | string | null | undefined) {
  return formatarMoeda(valor);
}

function horaBrasil(hora: string | null | undefined) {
  if (!hora) return null;

  return String(hora).slice(0, 5);
}

type MotoHistorico = {
  id: string;
  codigo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  ano_modelo?: string | number | null;
  cor?: string | null;
  placa?: string | null;
  valor_compra?: number | string | null;
  ano_fabricacao?: string | number | null;
  chassi?: string | null;
  renavam?: string | null;
  quilometragem?: number | string | null;
  tipo_entrada?: string | null;
};

type ClienteHistorico = {
  id: string;
  nome?: string | null;
  cpf?: string | null;
  rg?: string | null;
  data_nascimento?: string | null;
  telefone?: string | null;
  email?: string | null;
  rua?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
};

function formatarCPF(valor: unknown) {
  const numeros = String(valor || "").replace(/\D/g, "");

  if (numeros.length !== 11) return String(valor || "").trim();

  return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

/* Garantia da loja: 90 dias contados da data da venda. */
const DIAS_DE_GARANTIA = 90;

function fimDaGarantia(dataVenda: string | null | undefined) {
  const [ano, mes, dia] = String(dataVenda || "").split("-").map(Number);

  if (!ano || !mes || !dia) return "";

  const fim = new Date(Date.UTC(ano, mes - 1, dia + DIAS_DE_GARANTIA));

  return fim.toISOString().slice(0, 10);
}

/* Só as linhas que têm valor: campo vazio não vira "-" na ficha. */
function linhas(pares: Array<[string, unknown]>): Array<[string, string]> {
  return pares
    .map(([rotulo, valor]) => [rotulo, String(valor ?? "").trim()] as [string, string])
    .filter(([, valor]) => valor !== "");
}

function enderecoDoCliente(cliente: ClienteHistorico) {
  const rua = [comLogradouro(cliente.rua), cliente.numero, cliente.complemento]
    .filter(Boolean)
    .join(", ");

  const cidade = [cliente.cidade, cliente.estado].filter(Boolean).join("/");

  return [rua, cliente.bairro, cidade, cliente.cep ? `CEP ${cliente.cep}` : ""]
    .filter(Boolean)
    .join(" · ");
}

function erro(mensagem: string) {
  return (
    <div className="p-6">
      <div className="rounded-xl border border-red-700 bg-red-950/30 p-4 text-red-300">
        {mensagem}
      </div>
    </div>
  );
}

export default async function HistoricoVendasPage({
  searchParams,
}: {
  searchParams: Promise<{
    ordem?: string;
  }>;
}) {
  const { ordem } = await searchParams;
  const supabase = await createClient();

  /*
   * As consultas que nao dependem das vendas saem ja, junto
   * com elas. Antes cada uma esperava a anterior, em fila.
   */
  const consultas = {
    capacetesDasMotos: comecar(
      supabase
    .from("helmet_sale_items")
    .select("sale_id, quantidade")
    .not("sale_id", "is", null)
    ),
    vendasCapacete: comecar(
      supabase
      .from("helmet_sales")
      .select(
        `
        id,
        data_venda,
        cliente_nome,
        cliente_cpf,
        cliente_telefone,
        vendedor,
        forma_pagamento,
        parcelas,
        valor_total,
        criado_em,
        helmet_sale_items (
          produto,
          marca,
          modelo,
          cor,
          tamanho,
          quantidade
        )
      `
      )
      .order("data_venda", { ascending: false })
    ),
  };

  // ==========================================
  // 1. VENDAS DE MOTO
  // ==========================================

  const { data: vendas, error: vendasError } = await supabase
    .from("sales")
    .select("*")
    .order("data_venda", { ascending: false })
    .order("hora_venda", { ascending: false });

  if (vendasError) {
    return erro(
      `Erro ao carregar vendas: ${vendasError.message}`
    );
  }

  const listaVendas = vendas || [];

  // ==========================================
  // 2. MOTOS DESSAS VENDAS
  // ==========================================

  const idsMotos = Array.from(
    new Set(
      listaVendas
        .map((venda) => venda.motorcycle_id)
        .filter(Boolean)
        .map(String)
    )
  );

  const idsClientes = Array.from(
    new Set(
      listaVendas
        .map((venda) => venda.customer_id)
        .filter(Boolean)
        .map(String)
    )
  );

  /* Clientes e gastos dependem so das vendas: saem junto com
     as motos, em vez de esperar por elas. */
  const clientesPedido =
    idsClientes.length > 0
      ? comecar(
          supabase
            .from("customers")
            .select(
              "id, nome, cpf, rg, data_nascimento, telefone, email, rua, numero, complemento, bairro, cidade, estado, cep"
            )
            .in("id", idsClientes)
        )
      : null;

  const gastosPedido =
    idsMotos.length > 0
      ? comecar(
          supabase
            .from("motorcycle_expenses")
            .select("motorcycle_id, valor")
            .in("motorcycle_id", idsMotos)
        )
      : null;

  let motos: MotoHistorico[] = [];

  if (idsMotos.length > 0) {
    const { data: motosData, error: motosError } =
      await supabase
        .from("motorcycles")
        .select(
          `
          id,
          codigo,
          marca,
          modelo,
          versao,
          ano_modelo,
          cor,
          placa,
          valor_compra,
          ano_fabricacao,
          chassi,
          renavam,
          quilometragem,
          tipo_entrada
        `
        )
        .in("id", idsMotos);

    if (motosError) {
      return erro(
        `Erro ao carregar motos: ${motosError.message}`
      );
    }

    motos = (motosData || []) as MotoHistorico[];
  }

  const mapaMotos = new Map<string, MotoHistorico>();

  motos.forEach((moto) => {
    mapaMotos.set(String(moto.id), moto);
  });

  // ==========================================
  // 2b. CLIENTES DESSAS VENDAS (ficha da venda)
  // ==========================================

  const mapaClientes = new Map<string, ClienteHistorico>();

  if (clientesPedido) {
    const { data: clientesData } = await clientesPedido;

    ((clientesData || []) as ClienteHistorico[]).forEach((cliente) => {
      mapaClientes.set(String(cliente.id), cliente);
    });
  }

  /*
   * O lucro de uma moto é o que ela vendeu menos o que ela
   * custou: a compra mais tudo que foi gasto nela - mecânico,
   * peça, lavagem. É a mesma conta do relatório mensal.
   */
  const gastosPorMoto = new Map<string, number>();

  if (gastosPedido) {
    const { data: gastosDasMotos } = await gastosPedido;

    (gastosDasMotos || []).forEach((gasto) => {
      const chave = String(gasto.motorcycle_id);

      gastosPorMoto.set(
        chave,
        (gastosPorMoto.get(chave) || 0) +
          (Number(gasto.valor) || 0)
      );
    });
  }

  // ==========================================
  // 3. CAPACETES QUE SAÍRAM JUNTO COM AS MOTOS
  // ==========================================

  const { data: capacetesDasMotos } = await consultas.capacetesDasMotos;

  const capacetesPorVenda = new Map<string, number>();

  (capacetesDasMotos || []).forEach((item) => {
    const chave = String(item.sale_id);

    capacetesPorVenda.set(
      chave,
      (capacetesPorVenda.get(chave) || 0) +
        (Number(item.quantidade) || 0)
    );
  });

  // ==========================================
  // 4. VENDAS DE CAPACETE (BALCÃO)
  // ==========================================

  const { data: vendasCapacete, error: capaceteError } =
    await consultas.vendasCapacete;

  if (capaceteError) {
    return erro(
      `Erro ao carregar vendas de capacete: ${capaceteError.message}`
    );
  }

  // ==========================================
  // 5. JUNTA TUDO NUMA LISTA SÓ
  // ==========================================

  const registrosMotos: RegistroHistorico[] = listaVendas.map(
    (venda) => {
      const moto = venda.motorcycle_id
        ? mapaMotos.get(String(venda.motorcycle_id))
        : undefined;

      const quantidadeCapacetes =
        capacetesPorVenda.get(String(venda.id)) || 0;

      const financiado = Number(venda.valor_financiado) || 0;

      const valorVenda =
        Number(
          venda.valor_total_venda ?? venda.valor_venda
        ) || 0;

      const custoCompra = moto
        ? Number(moto.valor_compra) || 0
        : null;

      const gastos = moto
        ? gastosPorMoto.get(String(moto.id)) || 0
        : null;

      const cliente = venda.customer_id
        ? mapaClientes.get(String(venda.customer_id))
        : undefined;

      /*
       * Moto de outra loja (tipo_entrada outra_loja) é do
       * Edvaldo: o dinheiro da venda é repassado, então não é
       * lucro da loja - a mesma regra do relatório mensal. Com
       * valor de compra zero, a conta mostraria a venda inteira
       * como lucro.
       */
      const repasse = moto?.tipo_entrada === "outra_loja";

      const lucro =
        moto && !repasse
          ? valorVenda -
            (custoCompra || 0) -
            (gastos || 0)
          : null;

      return {
        id: String(venda.id),
        tipo: "moto",
        data: venda.data_venda || "",
        hora: horaBrasil(venda.hora_venda),
        registradoEm: venda.criado_em || null,
        titulo: moto
          ? `${moto.marca || ""} ${moto.modelo || ""}`.trim() ||
            "Moto"
          : "Moto não encontrada",
        detalhe: [
          moto?.codigo,
          moto?.ano_modelo,
          moto?.cor,
          moto?.placa,
        ]
          .filter(Boolean)
          .join(" · "),
        cliente: venda.cliente || "Não informado",
        contato: venda.telefone || "",
        telefone: venda.telefone || null,
        vendedor: venda.vendedor || "",
        valor: valorVenda,
        lucro,
        repasse,
        custoCompra,
        gastos,
        pagamento: venda.forma_pagamento || "-",
        observacaoPagamento:
          financiado > 0
            ? `Financiado ${moeda(financiado)}${
                venda.banco ? ` · ${venda.banco}` : ""
              }`
            : `Entrada ${moeda(
                venda.entrada_total ?? venda.entrada
              )}`,
        ficha: {
          cliente: cliente
            ? linhas([
                ["Nome", cliente.nome],
                ["CPF", formatarCPF(cliente.cpf)],
                ["RG", cliente.rg],
                [
                  "Nascimento",
                  cliente.data_nascimento
                    ? formatarData(cliente.data_nascimento)
                    : "",
                ],
                ["Telefone", cliente.telefone || venda.telefone],
                ["E-mail", cliente.email],
                ["Endereço", enderecoDoCliente(cliente)],
              ])
            : linhas([
                ["Nome", venda.cliente],
                ["Telefone", venda.telefone],
                [
                  "Observação",
                  venda.loja_parceira
                    ? `Vendida pela loja do ${venda.loja_parceira}. Comprador ainda não informado.`
                    : "Cliente sem cadastro ligado a esta venda.",
                ],
              ]),
          moto: moto
            ? linhas([
                ["Código", moto.codigo],
                [
                  "Moto",
                  [moto.marca, moto.modelo, moto.versao]
                    .filter(Boolean)
                    .join(" "),
                ],
                [
                  "Ano",
                  moto.ano_fabricacao && moto.ano_modelo
                    ? `${moto.ano_fabricacao}/${moto.ano_modelo}`
                    : moto.ano_modelo || moto.ano_fabricacao,
                ],
                ["Cor", moto.cor],
                ["Placa", moto.placa ? formatarPlaca(moto.placa) : ""],
                [
                  "KM",
                  moto.quilometragem != null && moto.quilometragem !== ""
                    ? `${new Intl.NumberFormat("pt-BR").format(Number(moto.quilometragem) || 0)} km`
                    : "",
                ],
                ["Chassi", moto.chassi],
                ["Renavam", moto.renavam],
              ])
            : [],
          garantiaAte: fimDaGarantia(venda.data_venda),
          observacoes: String(venda.observacoes || "").trim(),
        },
        extra:
          quantidadeCapacetes > 0
            ? `+ ${quantidadeCapacetes} capacete${
                quantidadeCapacetes === 1 ? "" : "s"
              }`
            : "",
      };
    }
  );

  const registrosCapacetes: RegistroHistorico[] = (
    vendasCapacete || []
  ).map((venda: any) => {
    const itens = venda.helmet_sale_items || [];

    const quantidade = itens.reduce(
      (soma: number, item: any) =>
        soma + (Number(item.quantidade) || 0),
      0
    );

    const primeiro = itens[0];

    const titulo = primeiro
      ? [primeiro.produto, primeiro.marca, primeiro.modelo]
          .filter(Boolean)
          .join(" ")
      : "Capacete";

    const detalhe = primeiro
      ? [
          primeiro.cor,
          primeiro.tamanho,
          itens.length > 1
            ? `+ ${itens.length - 1} item(ns)`
            : "",
        ]
          .filter(Boolean)
          .join(" · ")
      : "";

    return {
      id: String(venda.id),
      tipo: "capacete",
      data: venda.data_venda || "",
      hora: null,
      registradoEm: venda.criado_em || null,
      titulo,
      detalhe,
      cliente: venda.cliente_nome || "Não informado",
      contato: venda.cliente_telefone || venda.cliente_cpf || "",
      telefone: venda.cliente_telefone || null,
      vendedor: venda.vendedor || "",
      valor: Number(venda.valor_total) || 0,
      pagamento: venda.forma_pagamento || "-",
      observacaoPagamento:
        venda.parcelas && Number(venda.parcelas) > 1
          ? `${venda.parcelas}x`
          : "",
      extra:
        quantidade > 1 ? `${quantidade} unidades` : "",
    };
  });

  const registros = [
    ...registrosMotos,
    ...registrosCapacetes,
  ].sort((a, b) => {
    if (a.data !== b.data) {
      return a.data < b.data ? 1 : -1;
    }

    return (b.hora || "").localeCompare(a.hora || "");
  });

  // ==========================================
  // 6. TELA
  // ==========================================

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dourado">
            Histórico de Vendas
          </h1>

          <p className="mt-1 text-sm text-texto-suave">
            Motos e capacetes na mesma lista. Gere contratos e
            recibos direto daqui.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/vendas/entradas"
            className="flex items-center justify-center gap-2 rounded-lg border border-grafite-claro px-4 py-2 font-semibold text-texto transition hover:border-dourado hover:text-dourado"
          >
            <TrendingUp size={18} />
            Entradas
          </Link>

          <Link
            href="/capacetes/vendas/nova"
            className="flex items-center justify-center gap-2 rounded-lg border border-grafite-claro px-4 py-2 font-semibold text-texto transition hover:border-dourado hover:text-dourado"
          >
            <HardHat size={18} />
            Vender Capacete
          </Link>

          <Link
            href="/vendas"
            className="flex items-center justify-center gap-2 rounded-lg bg-dourado px-4 py-2 font-semibold text-preto transition hover:bg-dourado-claro"
          >
            <Plus size={18} />
            Nova Venda
          </Link>
        </div>
      </div>

      <HistoricoGeral
        registros={registros}
        ordemInicial={
          ordem === "registro"
            ? "registro"
            : "venda"
        }
      />
    </div>
  );
}
