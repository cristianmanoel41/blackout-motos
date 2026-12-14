import { Suspense } from 'react'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Bike,
  CalendarDays,
  ShoppingCart,
  Warehouse,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { comecar } from '@/lib/supabase/comecar'
import AcessosDoSite from './AcessosDoSite'
import AcessoRapido from './AcessoRapido'
import Aniversariantes from './Aniversariantes'
import Licenciamento from './Licenciamento'
import LucroDoMes from './LucroDoMes'
import Pendencias from './Pendencias'
import SeletorDePeriodo from './SeletorDePeriodo'
import { periodoDoPainel } from './dados'
import LucroPorMes, { LucroPorMesCarregando } from './LucroPorMes'
import DestaquesDoSite from './DestaquesDoSite'
import styles from './dashboard.module.css'


/*
 * Um dos quatro números do topo (redesenho de 12/2026):
 * rótulo, número e o ícone num quadrado de borda dourada.
 * Sem o "Atualizado em tempo real" em cada um - o aviso fica
 * uma vez só, no cabeçalho, porque vale para os quatro.
 */
function Cartao({
  titulo,
  valor,
  icone: Icone,
  extra,
}: {
  titulo: string
  valor: string
  icone: LucideIcon
  extra?: string
}) {
  return (
    <div className={styles.cartao}>
      <div className="min-w-0">
        <p className={styles.cartaoRotulo}>{titulo}</p>
        <p className={styles.cartaoValor}>{valor}</p>
        {extra && <p className={styles.cartaoExtra}>{extra}</p>}
      </div>
      <span className={styles.cartaoIcone} aria-hidden="true">
        <Icone size={20} strokeWidth={2.2} />
      </span>
    </div>
  )
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string; ano?: string }>
}) {
  const supabase = await createClient()

  /* O mês escolhido no seletor (?mes=&ano=); sem escolha, o de hoje. */
  const { mes, ano, inicioMes, fimMes } = periodoDoPainel(await searchParams)

  /*
   * Tudo que nao depende de outra resposta sai junto, aqui.
   * Antes eram sete idas ao banco em fila; agora a tela espera
   * so a mais lenta delas.
   */
  const consultas = {
    disponiveis: comecar(
      supabase
        .from('motorcycles')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'disponivel')
    ),
    compradasMes: comecar(
      supabase
        .from('motorcycles')
        .select('*', { count: 'exact', head: true })
        .eq('tipo_entrada', 'compra_nova')
        .gte('data_entrada', inicioMes)
        .lte('data_entrada', fimMes)
    ),
    trocaMes: comecar(
      supabase
        .from('motorcycles')
        .select('*', { count: 'exact', head: true })
        .eq('tipo_entrada', 'troca')
        .gte('data_entrada', inicioMes)
        .lte('data_entrada', fimMes)
    ),
    vendasMes: comecar(
      supabase
        .from('sales')
        .select('id, motorcycle_id, valor_total_venda, transferencia_cliente, documentacao_concluida')
        .eq('status', 'ativa')
        .gte('data_venda', inicioMes)
        .lte('data_venda', fimMes)
    ),
  }

  const { count: motosDisponiveis } = await consultas.disponiveis

  const { count: motosCompradasMes } = await consultas.compradasMes

  /*
   * Moto recebida na troca de uma venda.
   *
   * Entra no patio como qualquer outra, mas nao e compra: nao
   * houve dinheiro saindo para busca-la. Fica separada para o
   * numero de compradas nao prometer o que nao foi - e porque
   * "entraram 5, sairam 3" so fecha se a troca estiver na
   * conta.
   */
  const { count: motosTrocaMes } = await consultas.trocaMes

  const { data: vendasMes } = await consultas.vendasMes

  const idsDeOutraLoja = new Set<string>()

  {
    const ids = vendasMes?.map((v) => v.motorcycle_id).filter(Boolean) ?? []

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

  const vendasProprias =
    vendasMes?.filter(
      (v) => !idsDeOutraLoja.has(String(v.motorcycle_id))
    ) ?? []

  const motosVendidasMes = vendasProprias.length
  const periodoLabel = `${inicioMes.split('-').reverse().join('/')} - ${fimMes.split('-').reverse().join('/')}`

  /*
   * O patio encheu ou esvaziou no mes.
   *
   * Tudo que entrou menos tudo que saiu. A troca entra na
   * conta porque ela ocupa vaga no patio igual a moto
   * comprada - deixar de fora faria o saldo nao bater com o
   * que a loja ve no estoque.
   */
  const entradasDoMes = (motosCompradasMes ?? 0) + (motosTrocaMes ?? 0)

  const saldoDoMes = entradasDoMes - motosVendidasMes

  return (
    <div className={`${styles.dashboard} mx-auto w-full max-w-[1720px] space-y-4 pb-6`}>
      {/*
        * O cabeçalho: o nome da tela e o mês. A busca e o
        * "+ Novo" continuam na barra do topo, que é a mesma em
        * todas as telas do sistema.
        */}
      <header className="flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <p className={styles.eyebrow}>Blackout Motos</p>
          <h1 className={`${styles.titulo} mt-1`}>Visão geral</h1>
          <p className={`${styles.aoVivo} mt-2`}>Atualizado em tempo real</p>
        </div>

        <SeletorDePeriodo mes={mes} ano={ano} />
      </header>

      <section
        aria-label="Números do mês"
        className={`${styles.numeros} grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4`}
      >
        <Cartao
          titulo="Motos disponíveis"
          valor={String(motosDisponiveis ?? 0)}
          icone={Bike}
        />

        {/* Clicar abre a lista na ordem em que as vendas foram cadastradas. */}
        <Link href="/vendas/historico?ordem=registro" className={styles.cartaoLink}>
          <Cartao
            titulo="Vendas no mês"
            valor={String(motosVendidasMes)}
            icone={ShoppingCart}
          />
        </Link>

        {/*
          * Motos compradas no mês (pedido da loja em 13/11/2026).
          *
          * Só compra de verdade. A moto da troca fica de fora
          * porque não saiu dinheiro para buscá-la - ela aparece em
          * "Motos no mês", mais abaixo, como "+ N na troca".
          */}
        <Cartao
          titulo="Compras no mês"
          valor={String(motosCompradasMes ?? 0)}
          icone={ArrowDownCircle}
          extra={(motosTrocaMes ?? 0) > 0 ? `+ ${motosTrocaMes} na troca` : undefined}
        />

        {/*
          * O único número do financeiro que ficou no painel. Vem
          * da mesma conta do relatório (ver LucroDoMes). Dentro de
          * Suspense porque essa conta é cara: o painel não espera
          * por um card.
          */}
        <Suspense
          fallback={
            <div className={styles.cartao}>
              <div className="min-w-0">
                <p className={styles.cartaoRotulo}>Lucro líquido do mês</p>
                <div className="mt-3 h-7 w-28 animate-pulse rounded-md bg-white/[0.06]" />
              </div>
            </div>
          }
        >
          <LucroDoMes mes={mes} ano={ano} />
        </Suspense>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <AcessoRapido />

        <Suspense
          fallback={
            <div className={styles.bloco}>
              <p className={styles.blocoTitulo}>Pendências da loja</p>
              <div className="mt-4 h-28 animate-pulse rounded-xl bg-white/[0.04]" />
            </div>
          }
        >
          <Pendencias />
        </Suspense>
      </div>

      {/*
        * Os aniversarios vem antes dos numeros do mes.
        *
        * E a unica coisa do painel que vence hoje: faturamento
        * e estoque continuam la amanha, mensagem de
        * aniversario nao.
        */}
      <Aniversariantes />

      {/* O licenciamento das motos do pátio pelo final da placa
          (pedido de 18/11/2026). Junto dos aniversários porque
          também é aviso com prazo. */}
      <Suspense fallback={<div className={styles.panel} />}>
        <Licenciamento />
      </Suspense>

      {/* O lucro mês a mês, logo depois dos números do mês:
          o card diz quanto, o gráfico diz se é bom. */}
      <Suspense fallback={<LucroPorMesCarregando />}>
        <LucroPorMes />
      </Suspense>

      {/*
        * Quantas entraram e quantas sairam no mes.
        *
        * Os dois numeros ja existiam no painel, mas em
        * fileiras diferentes - para compara-los era preciso
        * procurar um e guardar na cabeca ate achar o outro.
        * Juntos, eles respondem de uma olhada a pergunta que a
        * loja faz: o patio esta enchendo ou esvaziando?
        *
        * O saldo vem escrito por extenso em vez de so o sinal:
        * "+2" obriga a lembrar o que e positivo aqui.
        */}
      <div className={styles.panel}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-black">Motos no mês</h2>
            <p className="text-xs font-bold text-black/45">
              O que entrou e o que saiu do pátio
            </p>
          </div>

          <span
            className={`${styles.dataPill} flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-black/65`}
          >
            <CalendarDays size={14} className="text-[#a97800]" />
            {periodoLabel}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className={styles.miniCard}>
            <div className="flex items-center gap-3">
              <div className={styles.icon3d}>
                <ArrowDownCircle size={20} />
              </div>

              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
                  Compradas
                </p>
                <p className="mt-0.5 text-2xl font-black leading-none text-black">
                  {motosCompradasMes ?? 0}
                </p>
                <p className="mt-1 text-[11px] font-bold text-black/45">
                  {(motosTrocaMes ?? 0) > 0
                    ? `+ ${motosTrocaMes} na troca`
                    : 'nenhuma veio de troca'}
                </p>
              </div>
            </div>
          </div>

          <div className={styles.miniCard}>
            <div className="flex items-center gap-3">
              <div className={styles.icon3d}>
                <ArrowUpCircle size={20} />
              </div>

              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
                  Vendidas
                </p>
                <p className="mt-0.5 text-2xl font-black leading-none text-black">
                  {motosVendidasMes}
                </p>
                <p className="mt-1 text-[11px] font-bold text-black/45">
                  sem contar moto de outra loja
                </p>
              </div>
            </div>
          </div>

          <div className={styles.miniCard}>
            <div className="flex items-center gap-3">
              <div className={styles.icon3d}>
                <Warehouse size={20} />
              </div>

              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
                  O pátio
                </p>
                {/*
                  * A cor vem de classe, nunca de estilo: o
                  * AppShell pinta todo span de preto com
                  * !important, e preto some no card escuro.
                  */}
                <p
                  className={`mt-0.5 text-2xl font-black leading-none ${
                    saldoDoMes > 0
                      ? 'text-emerald-400'
                      : saldoDoMes < 0
                        ? 'text-red-400'
                        : 'text-black'
                  }`}
                >
                  {saldoDoMes > 0 ? `+${saldoDoMes}` : saldoDoMes}
                </p>
                {/*
                  * A conta escrita, e nao so o resultado.
                  *
                  * "Saldo -1" fez o Cristian perguntar o que
                  * era - numero com sinal obriga a lembrar o
                  * que e positivo aqui. "1 saiu, nenhuma
                  * entrou" nao precisa de explicacao.
                  */}
                <p className="mt-1 text-[11px] font-bold text-black/45">
                  {entradasDoMes === 0
                    ? 'nenhuma entrou'
                    : `${entradasDoMes} ${entradasDoMes === 1 ? 'entrou' : 'entraram'}`}
                  {', '}
                  {motosVendidasMes === 0
                    ? 'nenhuma saiu'
                    : `${motosVendidasMes} ${motosVendidasMes === 1 ? 'saiu' : 'saíram'}`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/*
        * As tres motos da capa do site.
        *
        * Fica perto dos acessos de proposito: as duas coisas
        * respondem a mesma pergunta - o que o cliente esta
        * vendo, e o que a loja decidiu mostrar.
        */}
      <DestaquesDoSite />

      <AcessosDoSite />

      {/*
        * O painel de anuncios do Meta saiu daqui em 01/10/2026.
        *
        * Sem o token da conta de anuncios ele so sabe dizer o
        * que falta configurar, e um aviso permanente de algo
        * que a loja nao vai mexer agora e ruido no painel.
        *
        * O componente continua inteiro em ./AnunciosMeta.tsx,
        * com a leitura em lib/dados/anuncios-meta.ts. Para
        * trazer de volta: importar e por <AnunciosMeta /> aqui.
        */}

    </div>
  )
}
