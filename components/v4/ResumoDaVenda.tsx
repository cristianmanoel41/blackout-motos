import { CheckCircle2, AlertCircle } from "lucide-react";
import { formatarMoeda } from "@/lib/formatadores/moeda";

/*
 * O RESUMO AO VIVO DA TELA DE VENDA
 *
 * A venda e feita em seis etapas, e os numeros so apareciam
 * juntos na ultima (Revisao). No meio do caminho, para saber
 * quanto ainda faltava compor, era preciso ir e voltar.
 *
 * Este resumo acompanha todas as etapas: no computador fica
 * parado na lateral enquanto a pessoa preenche; no celular
 * aparece logo abaixo da barra de etapas, numa faixa curta.
 *
 * So mostra - nao calcula nada. Os valores chegam prontos da
 * tela de venda, as mesmas contas que ela ja usa para gravar.
 */

export type DadosDoResumo = {
  moto: string | null;
  detalheDaMoto: string | null;
  cliente: string | null;
  tipo: string;
  valorDaMoto: number;
  capacetes: number;
  total: number;
  pago: number;
  troca: number;
  financiado: number;
  /* O que ainda nao foi coberto por pagamento (nem pelo banco). */
  falta: number;
};

function Linha({
  rotulo,
  valor,
  forte = false,
}: {
  rotulo: string;
  valor: string;
  forte?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt className="text-xs text-zinc-500">{rotulo}</dt>
      <dd
        className={`text-right tabular-nums ${
          forte ? "text-base font-bold text-white" : "text-sm text-zinc-200"
        }`}
      >
        {valor}
      </dd>
    </div>
  );
}

function Situacao({ dados }: { dados: DadosDoResumo }) {
  if (dados.total <= 0) {
    return (
      <p className="text-xs text-zinc-500">
        Informe o valor da moto para ver a conta.
      </p>
    );
  }

  if (dados.falta > 0.009) {
    return (
      <p className="flex items-center gap-2 rounded-lg border border-yellow-700/50 bg-yellow-950/30 px-3 py-2 text-sm text-yellow-300">
        <AlertCircle size={16} className="shrink-0" />
        <span>
          Falta compor <strong className="tabular-nums">{formatarMoeda(dados.falta)}</strong>
        </span>
      </p>
    );
  }

  return (
    <p className="flex items-center gap-2 rounded-lg border border-emerald-700/50 bg-emerald-950/30 px-3 py-2 text-sm text-emerald-300">
      <CheckCircle2 size={16} className="shrink-0" />
      Valores fechados
    </p>
  );
}

/* No computador: o cartao da lateral, parado enquanto a tela rola. */
export function ResumoLateral({ dados }: { dados: DadosDoResumo }) {
  return (
    <aside
      aria-label="Resumo da venda"
      className="sticky top-6 hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-5 lg:block"
    >
      <p className="text-xs font-bold uppercase tracking-wider text-yellow-500">
        Resumo da venda
      </p>

      <div className="mt-3 border-b border-zinc-800 pb-3">
        <p className="font-semibold text-white">
          {dados.moto || <span className="text-zinc-500">Moto não escolhida</span>}
        </p>
        {dados.detalheDaMoto && (
          <p className="mt-0.5 text-xs text-zinc-500">{dados.detalheDaMoto}</p>
        )}
        <p className="mt-2 text-sm text-zinc-300">
          {dados.cliente || <span className="text-zinc-500">Cliente não escolhido</span>}
        </p>
        <p className="mt-0.5 text-xs text-zinc-500">{dados.tipo}</p>
      </div>

      <dl className="mt-2">
        <Linha rotulo="Valor da moto" valor={formatarMoeda(dados.valorDaMoto)} />
        {dados.capacetes > 0 && (
          <Linha rotulo="Capacetes" valor={formatarMoeda(dados.capacetes)} />
        )}
        <Linha rotulo="Total" valor={formatarMoeda(dados.total)} forte />

        <div className="my-2 border-t border-zinc-800" />

        <Linha rotulo="Pagamentos lançados" valor={formatarMoeda(dados.pago)} />
        {dados.troca > 0 && (
          <Linha rotulo="… dos quais moto na troca" valor={formatarMoeda(dados.troca)} />
        )}
        {dados.financiado > 0 && (
          <Linha rotulo="Financiado pelo banco" valor={formatarMoeda(dados.financiado)} />
        )}
      </dl>

      <div className="mt-3">
        <Situacao dados={dados} />
      </div>
    </aside>
  );
}

/* No celular: uma faixa curta abaixo das etapas. */
export function ResumoCompacto({ dados }: { dados: DadosDoResumo }) {
  return (
    <div
      aria-label="Resumo da venda"
      className="rounded-xl border border-zinc-800 bg-black/40 p-3 lg:hidden"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {dados.moto || <span className="text-zinc-500">Moto não escolhida</span>}
          </p>
          <p className="truncate text-xs text-zinc-500">
            {dados.cliente || "Cliente não escolhido"} · {dados.tipo}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="text-[11px] text-zinc-500">Total</p>
          <p className="font-bold tabular-nums text-white">
            {formatarMoeda(dados.total)}
          </p>
        </div>
      </div>

      {dados.total > 0 && (
        <div className="mt-2">
          <Situacao dados={dados} />
        </div>
      )}
    </div>
  );
}
