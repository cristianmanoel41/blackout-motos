import Link from 'next/link'
import { Download, Printer } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { comecar } from '@/lib/supabase/comecar'
import { formatarMoeda } from '@/lib/formatadores/moeda'
import {
  BANCOS_FINANCIAMENTO,
  OPERADORA_CARTAO,
} from '@/lib/dados/financeiras'

const nomesMeses = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

export default async function RelatorioMensalPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; ano?: string }>
}) {
  const params = await searchParams
  const hoje = new Date()

  const mesSelecionado = params.mes
    ? Number(params.mes)
    : hoje.getMonth() + 1

  const anoSelecionado = params.ano
    ? Number(params.ano)
    : hoje.getFullYear()

  const inicioMes = new Date(
    anoSelecionado,
    mesSelecionado - 1,
    1
  )
    .toISOString()
    .slice(0, 10)

  const fimMes = new Date(
    anoSelecionado,
    mesSelecionado,
    0
  )
    .toISOString()
    .slice(0, 10)

  const supabase = await createClient()

  /*
   * As consultas que nao dependem de nenhuma outra saem todas
   * juntas, logo aqui. Antes cada uma esperava a anterior
   * terminar, em fila, e a tela demorava a soma de todas. Mais
   * abaixo, cada parte so espera a resposta que ja estava a
   * caminho.
   */
  const consultas = {
    motosCompradas: comecar(
      supabase
    .from('motorcycles')
    .select('valor_compra')
    .eq('tipo_entrada', 'compra_nova')
    .gte('data_entrada', inicioMes)
    .lte('data_entrada', fimMes)
    ),
    vendasMes: comecar(
      supabase
    .from('sales')
    .select(`
      id,
      motorcycle_id,
      vendedor,
      valor_total_venda,
      transferencia_cliente,
      documentacao_concluida,
      banco,
      valor_financiado,
      data_venda
    `)
    .eq('status', 'ativa')
    .gte('data_venda', inicioMes)
    .lte('data_venda', fimMes)
    ),
    capacetesNoCartao: comecar(
      supabase
    .from('helmet_sales')
    .select('valor_total')
    .eq('forma_pagamento', 'Cartão')
    .gte('data_venda', inicioMes)
    .lte('data_venda', fimMes)
    ),
    comprasCapacetes: comecar(
      supabase
    .from('helmet_purchases')
    .select(`
      valor_total,
      helmet_purchase_items (
        quantidade
      )
    `)
    .gte('data_compra', inicioMes)
    .lte('data_compra', fimMes)
    ),
    capacetesVendidos: comecar(
      supabase
    .from('helmet_sale_items')
    .select(
      'sale_id, quantidade, valor_unitario, custo_unitario'
    )
    .gte('data', inicioMes)
    .lte('data', fimMes)
    ),
    estoqueCapacetes: comecar(
      supabase
    .from('helmet_models')
    .select('estoque_atual, custo_medio, preco_venda_padrao')
    ),
    gastosMotosMes: comecar(
      supabase
      .from('motorcycle_expenses')
      .select('valor')
      .gte('data', inicioMes)
      .lte('data', fimMes)
    ),
    despesasMes: comecar(
      supabase
      .from('store_expenses')
      .select('valor')
      .gte('data', inicioMes)
      .lte('data', fimMes)
    ),
    entradasMesData: comecar(
      supabase
      .from('cash_transactions')
      .select('valor, origem, descricao')
      .eq('tipo', 'entrada')
      .eq('confirmado', true)
      .gte('data', inicioMes)
      .lte('data', fimMes)
    ),
    saidasMesData: comecar(
      supabase
      .from('cash_transactions')
      .select('valor')
      .eq('tipo', 'saida')
      .eq('confirmado', true)
      .gte('data', inicioMes)
      .lte('data', fimMes)
    ),
    estoqueFinal: comecar(
      supabase
      .from('motorcycles')
      .select('*', {
        count: 'exact',
        head: true,
      })
      .in('status', [
        'disponivel',
        'reservada',
      ])
    ),
    motosEstoque: comecar(
      supabase
      .from('motorcycles')
      .select('valor_compra')
      .in('status', [
        'disponivel',
        'reservada',
      ])
    ),
  }

  // =========================================================
  // MOTOS COMPRADAS NO MÊS
  // =========================================================

  const { data: motosCompradas } = await consultas.motosCompradas

  const qtdMotosCompradas =
    motosCompradas?.length ?? 0

  const valorMotosCompradas =
    motosCompradas?.reduce(
      (soma, moto) =>
        soma + Number(moto.valor_compra || 0),
      0
    ) ?? 0

  // =========================================================
  // VENDAS DO MÊS
  // =========================================================

  const { data: vendasMes } = await consultas.vendasMes

  const qtdMotosVendidas =
    vendasMes?.length ?? 0

  /*
   * MOTO DE OUTRA LOJA
   *
   * O dinheiro passa pela conta, mas é do parceiro: a loja
   * recebe do cliente e repassa inteiro. Contar isso como
   * faturamento infla o mês com dinheiro que não é nosso.
   *
   * Então essas vendas saem da conta de resultado - receita
   * e custo - e aparecem numa linha à parte. No caixa elas
   * continuam aparecendo, porque o dinheiro entrou e saiu de
   * verdade.
   */
  const idsDeOutraLoja = new Set<string>()

  {
    const ids =
      vendasMes
        ?.map((venda) => venda.motorcycle_id)
        .filter(Boolean) ?? []

    if (ids.length > 0) {
      const { data: motosParceiras } = await supabase
        .from('motorcycles')
        .select('id')
        .eq('tipo_entrada', 'outra_loja')
        .in('id', ids)

      motosParceiras?.forEach((moto) =>
        idsDeOutraLoja.add(String(moto.id))
      )
    }
  }

  const ehDeOutraLoja = (venda: any) =>
    idsDeOutraLoja.has(String(venda.motorcycle_id))

  const vendasProprias =
    vendasMes?.filter(
      (venda) => !ehDeOutraLoja(venda)
    ) ?? []

  const vendasDeOutraLoja =
    vendasMes?.filter(ehDeOutraLoja) ?? []

  const totalDeOutraLoja = vendasDeOutraLoja.reduce(
    (soma, venda) =>
      soma + Number(venda.valor_total_venda || 0),
    0
  )

  const faturamento = vendasProprias.reduce(
    (soma, venda) =>
      soma + Number(venda.valor_total_venda || 0),
    0
  )

  const normalizarVendedor = (valor: string | null | undefined) =>
    (valor || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase()

  const vendasCristian =
    vendasMes?.filter(
      (venda) =>
        normalizarVendedor(venda.vendedor).includes('cristian')
    ) ?? []

  const vendasBruno =
    vendasMes?.filter(
      (venda) =>
        normalizarVendedor(venda.vendedor).includes('bruno')
    ) ?? []

  const qtdVendasCristian =
    vendasCristian.length

  const qtdVendasBruno =
    vendasBruno.length

  const faturamentoCristian =
    vendasCristian.reduce(
      (soma, venda) =>
        soma + Number(venda.valor_total_venda || 0),
      0
    )

  const faturamentoBruno =
    vendasBruno.reduce(
      (soma, venda) =>
        soma + Number(venda.valor_total_venda || 0),
      0
    )

  const vendasSemVendedor =
    vendasMes?.filter(
      (venda) => !normalizarVendedor(venda.vendedor)
    ).length ?? 0

  const idsVendasMes =
    vendasMes?.map((venda) => venda.id) ?? []

  const custosDocPorVenda: Record<string, number> = {}

  if (idsVendasMes.length > 0) {
    const { data: custosDoc } =
      await supabase
        .from('sale_documentation_costs')
        .select('sale_id, valor')
        .in('sale_id', idsVendasMes)

    custosDoc?.forEach((custo) => {
      custosDocPorVenda[String(custo.sale_id)] =
        (custosDocPorVenda[String(custo.sale_id)] || 0) +
        Number(custo.valor || 0)
    })
  }

  const resultadoDocumentacao =
    vendasMes?.reduce((soma, venda) => {
      if (!venda.documentacao_concluida) {
        return soma
      }

      const recebido = Number(
        venda.transferencia_cliente || 0
      )

      const custos =
        custosDocPorVenda[String(venda.id)] || 0

      /*
       * Dinheiro de passagem: sobra nao vira lucro. So pesa
       * quando a documentacao custou mais do que o cliente
       * pagou, e a loja bancou a diferenca.
       */
      return soma + Math.min(0, recebido - custos)
    }, 0) ?? 0

  /*
   * Recebido e custo separados por situacao.
   *
   * Somados num numero so eles enganavam: a linha do lucro
   * conta apenas a documentacao concluida, mas os totais
   * juntavam tambem as vendas em aberto - dava a impressao de
   * uma sobra que na verdade ainda vai virar conta do
   * despachante.
   */
  const documentacao = (vendasMes ?? []).reduce(
    (conta, venda) => {
      const onde = venda.documentacao_concluida
        ? conta.concluida
        : conta.aberta

      onde.recebido += Number(
        venda.transferencia_cliente || 0
      )

      onde.custos +=
        custosDocPorVenda[String(venda.id)] || 0

      onde.vendas += 1

      return conta
    },
    {
      concluida: { recebido: 0, custos: 0, vendas: 0 },
      aberta: { recebido: 0, custos: 0, vendas: 0 },
    }
  )

  const documentacaoEmAberto = documentacao.aberta.vendas

  const totalCustosDocumentacao =
    documentacao.concluida.custos +
    documentacao.aberta.custos

  // =========================================================
  // CUSTO DAS MOTOS VENDIDAS
  // =========================================================

  const idsMotosVendidas = vendasProprias
    .map((venda) => venda.motorcycle_id)
    .filter(Boolean)

  let custoMotosVendidas = 0

  /*
   * Lucro moto a moto. O total do mes ja era calculado, mas
   * so como um numero fechado - nao dava para ver qual moto
   * estava puxando o resultado para cima ou para baixo.
   */
  let lucroPorMoto: Array<{
    id: string
    codigo: string
    nome: string
    tipoEntrada: string
    dataVenda: string
    venda: number
    compra: number
    gastos: number
    lucro: number
  }> = []

  if (idsMotosVendidas.length > 0) {
    /* As duas juntas: uma nao depende da outra. */
    const [{ data: motosVendidas }, { data: gastosDessasMotos }] =
      await Promise.all([
        supabase
          .from('motorcycles')
          .select('id, codigo, marca, modelo, versao, valor_compra, tipo_entrada')
          .in('id', idsMotosVendidas),
        supabase
          .from('motorcycle_expenses')
          .select('motorcycle_id, valor')
          .in('motorcycle_id', idsMotosVendidas),
      ])

    const gastosPorMoto: Record<string, number> = {}

    gastosDessasMotos?.forEach((gasto) => {
      gastosPorMoto[gasto.motorcycle_id] =
        (gastosPorMoto[gasto.motorcycle_id] || 0) +
        Number(gasto.valor || 0)
    })

    custoMotosVendidas =
      motosVendidas?.reduce(
        (soma, moto) =>
          soma +
          Number(moto.valor_compra || 0) +
          (gastosPorMoto[moto.id] || 0),
        0
      ) ?? 0

    const mapaMotos = new Map(
      (motosVendidas || []).map((moto) => [
        String(moto.id),
        moto,
      ])
    )

    lucroPorMoto = (vendasMes || [])
      .map((venda) => {
        const moto = mapaMotos.get(
          String(venda.motorcycle_id)
        )

        const compra = Number(
          moto?.valor_compra || 0
        )

        const gastos =
          gastosPorMoto[
            String(venda.motorcycle_id)
          ] || 0

        const valorVenda =
          Number(
            venda.valor_total_venda || 0
          )

        return {
          id: String(venda.id),
          codigo: moto?.codigo || "—",
          nome: [
            moto?.marca,
            moto?.modelo,
            moto?.versao,
          ]
            .filter(Boolean)
            .join(" ") || "Moto",
          tipoEntrada:
            moto?.tipo_entrada || "",
          dataVenda:
            venda.data_venda || "",
          venda: valorVenda,
          compra,
          gastos,
          lucro:
            valorVenda - compra - gastos,
        }
      })
      .sort((a, b) => b.lucro - a.lucro)
  }

  // =========================================================
  // FINANCIAMENTOS POR BANCO
  // =========================================================

  const normalizarBanco = (
    valor: string | null | undefined
  ) =>
    (valor || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase()

  const mapaBancosOficiais = new Map(
    BANCOS_FINANCIAMENTO.map((banco) => [
      normalizarBanco(banco),
      banco,
    ])
  )

  const financiamentosMes =
    vendasMes?.filter(
      (venda) => Number(venda.valor_financiado || 0) > 0
    ) ?? []

  const porBanco = new Map<
    string,
    { quantidade: number; valor: number }
  >()

  // Todos os bancos oficiais aparecem, mesmo com zero contratos.
  BANCOS_FINANCIAMENTO.forEach((banco) => {
    porBanco.set(banco, {
      quantidade: 0,
      valor: 0,
    })
  })

  // Só soma vendas cujo banco exista na lista oficial.
  financiamentosMes.forEach((venda) => {
    const bancoOficial = mapaBancosOficiais.get(
      normalizarBanco(venda.banco)
    )

    if (!bancoOficial) {
      return
    }

    const atual =
      porBanco.get(bancoOficial) ?? {
        quantidade: 0,
        valor: 0,
      }

    porBanco.set(bancoOficial, {
      quantidade: atual.quantidade + 1,
      valor:
        atual.valor + Number(venda.valor_financiado || 0),
    })
  })

  const totalFinanciadoMes =
    Array.from(porBanco.values()).reduce(
      (soma, banco) => soma + banco.valor,
      0
    )

  const bancos = BANCOS_FINANCIAMENTO.map((nome) => {
    const dados =
      porBanco.get(nome) ?? {
        quantidade: 0,
        valor: 0,
      }

    return {
      nome,
      quantidade: dados.quantidade,
      valor: dados.valor,
      participacao:
        totalFinanciadoMes > 0
          ? (dados.valor / totalFinanciadoMes) * 100
          : 0,
    }
  })

  // =========================================================
  // CARTÃO (OPERADORA)
  // =========================================================

  let cartaoMotos = { quantidade: 0, valor: 0 }

  if (idsVendasMes.length > 0) {
    const { data: pagamentosCartao } = await supabase
      .from('sale_payment_components')
      .select('valor, parcelas')
      .eq('tipo', 'Cartão')
      .in('sale_id', idsVendasMes)

    cartaoMotos = (pagamentosCartao ?? []).reduce(
      (resumo, item) => ({
        quantidade: resumo.quantidade + 1,
        valor: resumo.valor + Number(item.valor || 0),
      }),
      { quantidade: 0, valor: 0 }
    )
  }

  const { data: capacetesNoCartao } = await consultas.capacetesNoCartao

  const cartaoCapacetes = (capacetesNoCartao ?? []).reduce(
    (resumo, venda) => ({
      quantidade: resumo.quantidade + 1,
      valor: resumo.valor + Number(venda.valor_total || 0),
    }),
    { quantidade: 0, valor: 0 }
  )

  const totalCartao =
    cartaoMotos.valor + cartaoCapacetes.valor

  const quantidadeCartao =
    cartaoMotos.quantidade + cartaoCapacetes.quantidade

  // =========================================================
  // CAPACETES
  // =========================================================

  const { data: comprasCapacetes } = await consultas.comprasCapacetes

  const valorCapacetesComprados =
    comprasCapacetes?.reduce(
      (soma, nota) =>
        soma + Number(nota.valor_total || 0),
      0
    ) ?? 0

  const qtdCapacetesComprados =
    comprasCapacetes?.reduce(
      (soma, nota) =>
        soma +
        (nota.helmet_purchase_items ?? []).reduce(
          (total, item) =>
            total + Number(item.quantidade || 0),
          0
        ),
      0
    ) ?? 0

  const { data: capacetesVendidos } = await consultas.capacetesVendidos

  const resumoCapacetes =
    capacetesVendidos?.reduce(
      (resumo, item) => {
        const quantidade = Number(item.quantidade || 0)
        const valor = Number(item.valor_unitario || 0)
        const custo = Number(item.custo_unitario || 0)

        return {
          quantidade: resumo.quantidade + quantidade,

          receitaNaMoto:
            resumo.receitaNaMoto +
            (item.sale_id ? quantidade * valor : 0),

          receitaAvulsa:
            resumo.receitaAvulsa +
            (item.sale_id ? 0 : quantidade * valor),

          custo: resumo.custo + quantidade * custo,

          brindes:
            resumo.brindes + (valor === 0 ? quantidade : 0),
        }
      },
      {
        quantidade: 0,
        receitaNaMoto: 0,
        receitaAvulsa: 0,
        custo: 0,
        brindes: 0,
      }
    ) ?? {
      quantidade: 0,
      receitaNaMoto: 0,
      receitaAvulsa: 0,
      custo: 0,
      brindes: 0,
    }

  const receitaCapacetes =
    resumoCapacetes.receitaNaMoto +
    resumoCapacetes.receitaAvulsa

  const lucroCapacetes =
    receitaCapacetes - resumoCapacetes.custo

  const { data: estoqueCapacetes } = await consultas.estoqueCapacetes

  const totaisEstoqueCapacetes =
    estoqueCapacetes?.reduce(
      (resumo, modelo) => {
        const estoque = Math.max(
          Number(modelo.estoque_atual || 0),
          0
        )

        return {
          quantidade: resumo.quantidade + estoque,

          custo:
            resumo.custo +
            estoque * Number(modelo.custo_medio || 0),

          venda:
            resumo.venda +
            estoque * Number(modelo.preco_venda_padrao || 0),
        }
      },
      { quantidade: 0, custo: 0, venda: 0 }
    ) ?? { quantidade: 0, custo: 0, venda: 0 }

  // =========================================================
  // LUCRO BRUTO
  // =========================================================

  /*
   * O faturamento das vendas já inclui os capacetes
   * que saíram junto com a moto. As vendas avulsas
   * de capacete entram aqui, e o custo da mercadoria
   * vendida é descontado.
   */
  const lucroBruto =
    faturamento +
    resultadoDocumentacao +
    resumoCapacetes.receitaAvulsa -
    custoMotosVendidas -
    resumoCapacetes.custo

  // =========================================================
  // GASTOS DAS MOTOS NO MÊS
  // =========================================================

  const { data: gastosMotosMes } =
    await consultas.gastosMotosMes

  const totalGastosMotosMes =
    gastosMotosMes?.reduce(
      (soma, gasto) =>
        soma + Number(gasto.valor || 0),
      0
    ) ?? 0

  // =========================================================
  // DESPESAS DA LOJA
  // =========================================================

  const { data: despesasMes } =
    await consultas.despesasMes

  const totalDespesasMes =
    despesasMes?.reduce(
      (soma, despesa) =>
        soma + Number(despesa.valor || 0),
      0
    ) ?? 0

  const lucroLiquido =
    lucroBruto - totalDespesasMes

  /*
   * O resumo que o tio do Cristian pede: quanto custou a moto,
   * por quanto saiu, quanto se gastou e o que sobrou. Os
   * numeros vem da mesma conta do relatorio - so aparecem
   * separados, porque "custo das motos vendidas" ja soma a
   * compra com os gastos e esconde os dois.
   */
  const compraDasVendidas = lucroPorMoto.reduce(
    (soma, item) => soma + item.compra,
    0
  )

  const gastosDasVendidas = lucroPorMoto.reduce(
    (soma, item) => soma + item.gastos,
    0
  )

  // =========================================================
  // CAIXA DO PERÍODO
  // =========================================================

  const { data: entradasMesData } =
    await consultas.entradasMesData

  const { data: saidasMesData } =
    await consultas.saidasMesData

  // Não contar saldo inicial como entrada operacional
  const entradasCaixa =
    entradasMesData
      ?.filter(
        (t) =>
          !(
            t.origem === 'outro' &&
            t.descricao === 'Saldo inicial do caixa'
          )
      )
      .reduce(
        (soma, transacao) =>
          soma + Number(transacao.valor || 0),
        0
      ) ?? 0

  const saidasCaixa =
    saidasMesData?.reduce(
      (soma, transacao) =>
        soma + Number(transacao.valor || 0),
      0
    ) ?? 0

  const saldoPeriodo =
    entradasCaixa - saidasCaixa

  // =========================================================
  // ESTOQUE ATUAL
  // =========================================================

  const { count: estoqueFinal } =
    await consultas.estoqueFinal

  const { data: motosEstoque } =
    await consultas.motosEstoque

  /*
   * VALOR DO ESTOQUE ATUAL:
   * soma somente o valor de compra das motos que ainda
   * estão disponíveis ou reservadas.
   *
   * Os gastos das motos ficam separados e continuam
   * compondo o custo real da moto para cálculo de lucro.
   */
  const valorEstoque =
    motosEstoque?.reduce(
      (soma, moto) =>
        soma +
        Number(moto.valor_compra || 0),
      0
    ) ?? 0

  // =========================================================
  // ANOS DO FILTRO
  // =========================================================

  const anos = Array.from(
    { length: 5 },
    (_, i) => hoje.getFullYear() - i
  )

  // =========================================================
  // COMPONENTE DE LINHA
  // =========================================================

  const linha = (
    label: string,
    valor: string,
    destaque = false
  ) => (
    <div
      className={`flex items-center justify-between gap-4 px-5 py-3 ${
        destaque
          ? 'bg-grafite-claro'
          : ''
      }`}
    >
      <span className="text-sm text-texto-suave">
        {label}
      </span>

      <span
        className={`whitespace-nowrap font-semibold ${
          destaque
            ? 'text-lg text-dourado'
            : 'text-texto'
        }`}
      >
        {valor}
      </span>
    </div>
  )

  // =========================================================
  // TELA
  // =========================================================

  return (
    <div className="w-full max-w-none">
      <h1 className="mb-6 text-2xl font-bold text-dourado">
        Relatório Mensal
      </h1>

      {/* FILTROS */}

      <form
        method="GET"
        className="mb-6 flex flex-wrap gap-3"
      >
        <select
          name="mes"
          defaultValue={mesSelecionado}
          className="rounded-lg border border-grafite-claro bg-grafite-claro px-4 py-2 text-texto outline-none focus:border-dourado"
        >
          {nomesMeses.map(
            (nome, i) => (
              <option
                key={i}
                value={i + 1}
              >
                {nome}
              </option>
            )
          )}
        </select>

        <select
          name="ano"
          defaultValue={anoSelecionado}
          className="rounded-lg border border-grafite-claro bg-grafite-claro px-4 py-2 text-texto outline-none focus:border-dourado"
        >
          {anos.map((ano) => (
            <option
              key={ano}
              value={ano}
            >
              {ano}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg bg-dourado px-6 py-2 font-semibold text-preto transition hover:bg-dourado-claro"
        >
          Gerar
        </button>

        {/*
          * Os dois jeitos de levar o relatorio embora.
          *
          * A folha e o que se guarda na pasta e se mostra ao
          * contador; o CSV e para conferir numero no Excel.
          * Os dois saem da mesma conta.
          *
          * Eles apontam para o mes JA GERADO, e nao para o que
          * esta escolhido nos seletores - quem mexe no seletor
          * e nao clica em Gerar continua vendo o mes anterior na
          * tela, e levaria outro no papel.
          */}
        <Link
          href={`/relatorios/imprimir?mes=${mesSelecionado}&ano=${anoSelecionado}`}
          className="flex items-center gap-2 rounded-lg border border-dourado px-5 py-2 font-semibold text-dourado transition hover:bg-dourado hover:text-preto"
        >
          <Printer size={17} />
          Imprimir
        </Link>

        <a
          href={`/api/relatorios/mensal?mes=${mesSelecionado}&ano=${anoSelecionado}`}
          className="flex items-center gap-2 rounded-lg border border-grafite-claro px-5 py-2 font-semibold text-texto-suave transition hover:border-dourado hover:text-dourado"
        >
          <Download size={17} />
          Baixar CSV
        </a>
      </form>

      {/* PRIMEIRA LINHA */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {/* RESUMO DO MÊS */}

        <div className="w-full overflow-hidden rounded-xl border border-dourado/60 bg-grafite divide-y divide-grafite-claro xl:col-span-2">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Resumo do mês
            </h2>

            <p className="mt-1 text-xs text-texto-suave">
              O que entrou, o que saiu e o que sobrou.
            </p>
          </div>

          {linha(
            `Vendas (${lucroPorMoto.length} moto${
              lucroPorMoto.length === 1 ? '' : 's'
            })`,
            formatarMoeda(faturamento)
          )}

          {linha(
            'Compra dessas motos',
            `− ${formatarMoeda(compraDasVendidas)}`
          )}

          {linha(
            'Gastos nessas motos',
            `− ${formatarMoeda(gastosDasVendidas)}`
          )}

          {linha(
            'Despesas da loja',
            `− ${formatarMoeda(totalDespesasMes)}`
          )}

          {resultadoDocumentacao !== 0 &&
            linha(
              'Documentação bancada pela loja',
              `− ${formatarMoeda(
                Math.abs(resultadoDocumentacao)
              )}`
            )}

          {(resumoCapacetes.receitaAvulsa > 0 ||
            resumoCapacetes.custo > 0) &&
            linha(
              'Capacetes (venda de balcão)',
              formatarMoeda(
                resumoCapacetes.receitaAvulsa -
                  resumoCapacetes.custo
              )
            )}

          <div className="flex items-center justify-between px-5 py-4">
            <span className="font-semibold text-white">
              Lucro do mês
            </span>

            <span
              className={`text-xl font-bold ${
                lucroLiquido >= 0
                  ? 'text-green-400'
                  : 'text-red-400'
              }`}
            >
              {formatarMoeda(lucroLiquido)}
            </span>
          </div>
        </div>

        {/* MOTOS */}

        <div className="w-full overflow-hidden rounded-xl border border-grafite-claro bg-grafite divide-y divide-grafite-claro">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Motos
            </h2>
          </div>

          {linha(
            'Motos compradas',
            String(qtdMotosCompradas)
          )}

          {linha(
            'Valor das compras',
            formatarMoeda(
              valorMotosCompradas
            )
          )}

          {linha(
            'Motos vendidas',
            String(qtdMotosVendidas)
          )}

          {linha(
            'Estoque final (atual)',
            String(
              estoqueFinal ?? 0
            )
          )}

          {linha(
            'Valor do estoque (atual)',
            formatarMoeda(
              valorEstoque
            )
          )}
        </div>

        {/* FINANCEIRO */}

        <div className="w-full overflow-hidden rounded-xl border border-grafite-claro bg-grafite divide-y divide-grafite-claro">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Financeiro
            </h2>
          </div>

          {linha(
            'Faturamento',
            formatarMoeda(
              faturamento
            )
          )}

          {linha(
            'Custo das motos vendidas',
            formatarMoeda(
              custoMotosVendidas
            )
          )}

          {linha(
            'Gastos das motos (mês)',
            formatarMoeda(
              totalGastosMotosMes
            )
          )}

          {totalDeOutraLoja > 0 &&
            linha(
              `Vendas de outra loja (${vendasDeOutraLoja.length}, fora do faturamento)`,
              formatarMoeda(totalDeOutraLoja)
            )}

          {linha(
            'Documentação recebida',
            formatarMoeda(
              documentacao.concluida.recebido +
                documentacao.aberta.recebido
            )
          )}

          {/*
            * A loja nao lanca mais vistoria e despachante
            * venda a venda - as contas entram como despesa
            * da loja, do jeito que chegam. O detalhe abaixo
            * so aparece nos meses que ainda tem custo
            * lancado por venda, para o historico nao mudar.
            */}
          {totalCustosDocumentacao > 0 && (
            <>
              {linha(
                'Documentação concluída · custos',
                formatarMoeda(
                  documentacao.concluida.custos
                )
              )}

              {linha(
                'Documentação concluída · no lucro',
                resultadoDocumentacao === 0
                  ? 'R$ 0,00 · o cliente cobriu'
                  : formatarMoeda(
                      resultadoDocumentacao
                    )
              )}

              {documentacaoEmAberto > 0 &&
                linha(
                  `Documentação em aberto · custos já pagos (${documentacaoEmAberto} venda${
                    documentacaoEmAberto === 1 ? '' : 's'
                  })`,
                  formatarMoeda(
                    documentacao.aberta.custos
                  )
                )}
            </>
          )}
          {linha(
            'Lucro bruto',
            formatarMoeda(
              lucroBruto
            ),
            true
          )}

          {linha(
            'Despesas da loja',
            formatarMoeda(
              totalDespesasMes
            )
          )}

          {linha(
            'Lucro líquido',
            formatarMoeda(
              lucroLiquido
            ),
            true
          )}
        </div>

        {/* LUCRO POR MOTO VENDIDA */}

        <div className="w-full overflow-hidden rounded-xl border border-grafite-claro bg-grafite xl:col-span-2">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Lucro por moto vendida
            </h2>

            <p className="mt-1 text-xs text-texto-suave">
              {nomesMeses[mesSelecionado - 1]} de{" "}
              {anoSelecionado} · venda menos o valor de compra e
              os gastos de cada moto
            </p>
          </div>

          {lucroPorMoto.length === 0 ? (
            <p className="px-5 py-6 text-sm text-texto-suave">
              Nenhuma moto vendida neste período.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full sm:min-w-[760px] text-sm tabela-em-cartao">
                <thead className="border-b border-grafite-claro text-left text-xs uppercase tracking-wide text-texto-suave">
                  <tr>
                    <th className="px-5 py-3">Moto</th>
                    <th className="px-5 py-3">Vendida em</th>
                    <th className="px-5 py-3 text-right">Venda</th>
                    <th className="px-5 py-3 text-right">Compra</th>
                    <th className="px-5 py-3 text-right">Gastos</th>
                    <th className="px-5 py-3 text-right">Lucro</th>
                  </tr>
                </thead>

                <tbody>
                  {lucroPorMoto.map((item) => {
                    /*
                     * Moto sem custo e sem gasto quase sempre e
                     * lançamento pela metade: ou falta o valor de
                     * compra, ou falta o repasse à outra loja.
                     */
                    const suspeita =
                      item.compra === 0 &&
                      item.gastos === 0

                    return (
                      <tr
                        key={item.id}
                        className="border-b border-grafite-claro/60 last:border-0"
                      >
                        <td className="px-5 py-3">
                          <span className="block font-semibold text-texto">
                            {item.nome}
                          </span>

                          <span className="text-xs text-texto-suave">
                            {item.codigo}
                          </span>
                        </td>

                        <td data-rotulo="Vendida em" className="whitespace-nowrap px-5 py-3 text-texto-suave">
                          {item.dataVenda
                            .split("-")
                            .reverse()
                            .join("/")}
                        </td>

                        <td data-rotulo="Venda" className="whitespace-nowrap px-5 py-3 text-right text-texto">
                          {formatarMoeda(item.venda)}
                        </td>

                        <td data-rotulo="Compra" className="whitespace-nowrap px-5 py-3 text-right text-texto-suave">
                          {formatarMoeda(item.compra)}
                        </td>

                        <td data-rotulo="Gastos" className="whitespace-nowrap px-5 py-3 text-right text-texto-suave">
                          {formatarMoeda(item.gastos)}
                        </td>

                        <td data-rotulo="Lucro" className="whitespace-nowrap px-5 py-3 text-right">
                          <span
                            className={
                              item.lucro >= 0
                                ? "font-bold text-green-400"
                                : "font-bold text-red-400"
                            }
                          >
                            {formatarMoeda(item.lucro)}
                          </span>

                          {suspeita && (
                            <span className="mt-1 block text-xs text-yellow-400">
                              sem custo lançado
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* FINANCIAMENTOS POR BANCO */}

        <div className="w-full overflow-hidden rounded-xl border border-grafite-claro bg-grafite xl:col-span-2">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Financiamentos por Banco
            </h2>

            <p className="mt-1 text-xs text-texto-suave">
              {nomesMeses[mesSelecionado - 1]} de{' '}
              {anoSelecionado} · {financiamentosMes.length}{' '}
              venda
              {financiamentosMes.length === 1 ? '' : 's'}{' '}
              financiada
              {financiamentosMes.length === 1 ? '' : 's'} ·
              total {formatarMoeda(totalFinanciadoMes)}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full sm:min-w-[520px] text-sm tabela-em-cartao">
              <thead className="border-b border-grafite-claro text-left text-xs uppercase tracking-wide text-texto-suave">
                <tr>
                  <th className="px-5 py-3">Banco</th>
                  <th className="px-5 py-3 text-right">
                    Contratos
                  </th>
                  <th className="px-5 py-3 text-right">
                    Valor financiado
                  </th>
                  <th className="px-5 py-3 text-right">
                    Participação
                  </th>
                </tr>
              </thead>

              <tbody>
                {bancos.map((banco) => (
                  <tr
                    key={banco.nome}
                    className="border-b border-grafite-claro/60 text-white last:border-0"
                  >
                    <td className="px-5 py-3 font-medium text-white">
                      {banco.nome}
                    </td>

                    <td data-rotulo="Contratos" className="px-5 py-3 text-right text-white">
                      {banco.quantidade}
                    </td>

                    <td data-rotulo="Valor financiado" className="px-5 py-3 text-right font-semibold text-white">
                      {formatarMoeda(banco.valor)}
                    </td>

                    <td data-rotulo="Participação" className="px-5 py-3 text-right text-white">
                      {banco.participacao.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-grafite-claro px-5 py-4">
            <p className="text-xs text-texto-suave">
              Cartão · operadora {OPERADORA_CARTAO}
            </p>

            <p className="mt-1 font-semibold text-texto">
              {formatarMoeda(totalCartao)}{' '}
              <span className="text-xs font-normal text-texto-suave">
                em {quantidadeCartao} pagamento
                {quantidadeCartao === 1 ? '' : 's'} (
                {formatarMoeda(cartaoMotos.valor)} em motos ·{' '}
                {formatarMoeda(cartaoCapacetes.valor)} em
                capacetes)
              </span>
            </p>
          </div>
        </div>

        {/* CAPACETES */}

        <div className="w-full overflow-hidden rounded-xl border border-grafite-claro bg-grafite divide-y divide-grafite-claro xl:col-span-2">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Capacetes
            </h2>

            <p className="mt-1 text-xs text-texto-suave">
              Compras e vendas de {nomesMeses[mesSelecionado - 1]}{' '}
              de {anoSelecionado} · estoque é sempre o atual
            </p>
          </div>

          {linha(
            'Capacetes comprados no mês',
            String(qtdCapacetesComprados)
          )}

          {linha(
            'Gasto com capacetes no mês',
            formatarMoeda(
              valorCapacetesComprados
            )
          )}

          {linha(
            'Capacetes vendidos no mês',
            String(resumoCapacetes.quantidade)
          )}

          {linha(
            'Dados de brinde no mês',
            String(resumoCapacetes.brindes)
          )}

          {linha(
            'Recebido com capacetes',
            formatarMoeda(receitaCapacetes)
          )}

          {linha(
            'Custo da mercadoria vendida',
            formatarMoeda(resumoCapacetes.custo)
          )}

          {linha(
            'Lucro com capacetes',
            formatarMoeda(lucroCapacetes),
            true
          )}

          {linha(
            'Capacetes em estoque (atual)',
            String(totaisEstoqueCapacetes.quantidade)
          )}

          {linha(
            'Mercadoria disponível (a custo)',
            formatarMoeda(
              totaisEstoqueCapacetes.custo
            ),
            true
          )}

          {linha(
            'Mercadoria disponível (a preço de venda)',
            formatarMoeda(
              totaisEstoqueCapacetes.venda
            )
          )}
        </div>

        {/* VENDAS POR VENDEDOR */}

        <div className="w-full overflow-hidden rounded-xl border border-grafite-claro bg-grafite xl:col-span-2">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Vendas por Vendedor
            </h2>

            <p className="mt-1 text-xs text-texto-suave">
              {nomesMeses[mesSelecionado - 1]} de {anoSelecionado}
            </p>
          </div>

          <div className="grid grid-cols-1 divide-y divide-grafite-claro md:grid-cols-2 md:divide-x md:divide-y-0">
            <div className="p-5">
              <p className="text-sm font-semibold text-white">
                Vendedor Cristian
              </p>

              <p className="mt-3 text-3xl font-bold text-dourado">
                {qtdVendasCristian}
              </p>

              <p className="text-xs text-texto-suave">
                vendas no mês
              </p>

              <div className="mt-4 border-t border-grafite-claro pt-3">
                <p className="text-xs text-texto-suave">
                  Faturamento
                </p>

                <p className="mt-1 font-semibold text-green-400">
                  {formatarMoeda(faturamentoCristian)}
                </p>
              </div>
            </div>

            <div className="p-5">
              <p className="text-sm font-semibold text-white">
                Vendedor Bruno
              </p>

              <p className="mt-3 text-3xl font-bold text-dourado">
                {qtdVendasBruno}
              </p>

              <p className="text-xs text-texto-suave">
                vendas no mês
              </p>

              <div className="mt-4 border-t border-grafite-claro pt-3">
                <p className="text-xs text-texto-suave">
                  Faturamento
                </p>

                <p className="mt-1 font-semibold text-green-400">
                  {formatarMoeda(faturamentoBruno)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 border-t border-grafite-claro md:grid-cols-2">
            <div className="px-5 py-3">
              <span className="text-sm text-texto-suave">
                Total de vendas do mês
              </span>

              <span className="float-right font-bold text-white">
                {qtdMotosVendidas}
              </span>
            </div>

            <div className="border-t border-grafite-claro px-5 py-3 md:border-l md:border-t-0">
              <span className="text-sm text-texto-suave">
                Sem vendedor informado
              </span>

              <span className="float-right font-bold text-yellow-400">
                {vendasSemVendedor}
              </span>
            </div>
          </div>
        </div>

        {/* CAIXA DO PERÍODO */}

        <div className="w-full overflow-hidden rounded-xl border border-grafite-claro bg-grafite divide-y divide-grafite-claro xl:col-span-2">
          <div className="bg-grafite-claro px-5 py-3">
            <h2 className="font-semibold text-dourado">
              Caixa do Período
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3">

            <div className="border-b border-grafite-claro px-5 py-5 md:border-b-0 md:border-r">
              <p className="text-xs text-texto-suave">
                Entradas de caixa
              </p>

              <p className="mt-1 text-xl font-bold text-green-400">
                {formatarMoeda(
                  entradasCaixa
                )}
              </p>
            </div>

            <div className="border-b border-grafite-claro px-5 py-5 md:border-b-0 md:border-r">
              <p className="text-xs text-texto-suave">
                Saídas de caixa
              </p>

              <p className="mt-1 text-xl font-bold text-red-400">
                {formatarMoeda(
                  saidasCaixa
                )}
              </p>
            </div>

            <div className="px-5 py-5">
              <p className="text-xs text-texto-suave">
                Saldo do período
              </p>

              <p
                className={`mt-1 text-xl font-bold ${
                  saldoPeriodo >= 0
                    ? 'text-dourado'
                    : 'text-red-400'
                }`}
              >
                {formatarMoeda(
                  saldoPeriodo
                )}
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}