import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import DestaquesDoSite from './DestaquesDoSite'
import styles from '@/app/dashboard/dashboard.module.css'

/*
 * As motos da capa do site, numa tela só delas.
 *
 * Saiu da dashboard em 16/12/2026, a pedido da loja: o painel
 * fica para olhar a loja, e o que muda o site tem lugar próprio
 * no menu, no grupo "Site".
 */
export default function DestaquesPage() {
  return (
    <div className={`${styles.dashboard} mx-auto w-full max-w-[1720px] space-y-4 pb-6`}>
      <div className={styles.panel}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-black">Motos em destaque</h2>
            <p className="text-xs font-bold text-black/45">
              As motos que abrem a página inicial do site, até quatro. Sem
              nenhuma marcada, o site mostra as últimas que entraram.
            </p>
          </div>

          <Link
            href="https://blackoutmotos.com.br/"
            target="_blank"
            className={`${styles.dataPill} flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-black/65`}
          >
            <ExternalLink size={14} className="text-[#a97800]" />
            Ver o site
          </Link>
        </div>

        <DestaquesDoSite />
      </div>
    </div>
  )
}
