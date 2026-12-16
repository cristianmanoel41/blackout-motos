import { Star } from 'lucide-react'
import { avaliacoesDoGoogle } from '@/lib/dados/avaliacoes-google'
import ResponderAvaliacao from './ResponderAvaliacao'
import styles from '@/app/dashboard/dashboard.module.css'

/* Responder as avaliações do Google (pedido de 16/12/2026). */
export default async function AvaliacoesPage() {
  const google = await avaliacoesDoGoogle()

  return (
    <div className={`${styles.dashboard} mx-auto w-full max-w-[1720px] space-y-4 pb-6`}>
      <div className={styles.panel}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-black">Avaliações do Google</h2>
            <p className="text-xs font-bold text-black/45">
              Cole a avaliação, o sistema escreve a resposta, e você publica no Google.
            </p>
          </div>

          {google?.nota && google.total ? (
            <span
              className={`${styles.dataPill} flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-black text-black/65`}
            >
              <Star size={14} fill="currentColor" className="text-[#a97800]" />
              {google.nota.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} em{' '}
              {google.total} {google.total === 1 ? 'avaliação' : 'avaliações'}
            </span>
          ) : null}
        </div>

        <ResponderAvaliacao />
      </div>
    </div>
  )
}
