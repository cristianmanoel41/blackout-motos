import { Suspense } from 'react'
import AcessosDoSite from './AcessosDoSite'
import BuscaNoGoogle, { BuscaCarregando } from './BuscaNoGoogle'
import styles from '@/app/dashboard/dashboard.module.css'

/*
 * Todas as métricas do site, numa tela só.
 *
 * Saiu de dentro da dashboard em 16/12/2026, a pedido da loja,
 * para o painel não ficar comprido. Aqui fica tudo: visitas de
 * hoje, 7 e 30 dias, simulações, motos mais vistas, de onde vem
 * a gente e a busca do Google. O login é conferido no layout.
 */
/* Conferir as páginas no Google, uma vez por dia, é demorado. */
export const maxDuration = 60

export default function AcessosPage() {
  return (
    <div className={`${styles.dashboard} mx-auto w-full max-w-[1720px] space-y-4 pb-6`}>
      <AcessosDoSite />

      {/* Separado para o Google lento não segurar o resto. */}
      <Suspense fallback={<BuscaCarregando />}>
        <BuscaNoGoogle />
      </Suspense>
    </div>
  )
}
