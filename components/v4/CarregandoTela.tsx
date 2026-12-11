import { Loader2 } from 'lucide-react'

/*
 * O que aparece no lugar da tela enquanto ela carrega.
 *
 * Sem isto, ao tocar num item do menu nada mudava ate o
 * servidor terminar a tela inteira - e parecia que o sistema
 * tinha travado, o que fazia a pessoa tocar de novo. Agora a
 * troca e na hora: aparece o esqueleto, e o conteudo entra
 * no lugar assim que chega.
 *
 * Usado pelos loading.tsx de cada parte do sistema.
 */
export default function CarregandoTela() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6"
    >
      <div className="flex items-center gap-2 text-sm text-white/55">
        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
        Carregando…
      </div>

      <div className="mt-5 h-8 w-56 animate-pulse rounded-lg bg-white/[0.05]" />

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((posicao) => (
          <div
            key={posicao}
            className="h-24 animate-pulse rounded-xl bg-white/[0.04]"
          />
        ))}
      </div>

      <div className="mt-4 h-72 animate-pulse rounded-xl bg-white/[0.03]" />
    </div>
  )
}
