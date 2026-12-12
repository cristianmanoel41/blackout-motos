import { Loader2 } from 'lucide-react'

/*
 * O "carregando" das telas de documento (contrato, recibo,
 * relatórios para imprimir).
 *
 * Elas abrem fora do painel, numa folha branca; o esqueleto
 * escuro do CarregandoTela ficaria estranho ali. Este é só o
 * aviso, em cinza, que se lê em fundo claro ou escuro.
 */
export default function CarregandoDocumento() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] w-full items-center justify-center gap-2 text-sm text-neutral-500"
    >
      <Loader2 size={18} className="animate-spin" aria-hidden="true" />
      Preparando o documento…
    </div>
  )
}
