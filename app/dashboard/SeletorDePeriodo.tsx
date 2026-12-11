"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, Loader2 } from "lucide-react";
import styles from "./dashboard.module.css";

/*
 * O mês do painel.
 *
 * Antes o painel só mostrava o período atual, escrito. Agora dá
 * para olhar um mês anterior: vendas, compras, lucro e "Motos
 * no mês" passam a contar aquele mês. Motos disponíveis é o
 * pátio de hoje e não muda.
 *
 * A escolha vai no endereço (?mes=&ano=), então voltar,
 * recarregar e mandar o link mostram o mesmo mês.
 */

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

/* Os últimos 12 meses, do mais novo para o mais velho. */
function ultimosMeses() {
  const hoje = new Date();
  const lista: Array<{ mes: number; ano: number }> = [];

  for (let i = 0; i < 12; i++) {
    const data = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    lista.push({ mes: data.getMonth() + 1, ano: data.getFullYear() });
  }

  return lista;
}

export default function SeletorDePeriodo({
  mes,
  ano,
}: {
  mes: number;
  ano: number;
}) {
  const router = useRouter();
  const [mudando, iniciar] = useTransition();

  const opcoes = ultimosMeses();

  /* Um mês mais velho que a lista, vindo por link: entra também. */
  if (!opcoes.some((o) => o.mes === mes && o.ano === ano)) {
    opcoes.push({ mes, ano });
  }

  return (
    <label className={styles.seletor}>
      {mudando ? (
        <Loader2 size={16} className="shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <CalendarDays size={16} className="shrink-0" aria-hidden="true" />
      )}

      <span className="sr-only">Mês do painel</span>

      <select
        className={styles.campoMes}
        value={`${ano}-${mes}`}
        onChange={(evento) => {
          const [novoAno, novoMes] = evento.target.value.split("-");
          const primeiro = opcoes[0];
          const ehAtual =
            Number(novoAno) === primeiro.ano && Number(novoMes) === primeiro.mes;

          iniciar(() => {
            router.push(
              ehAtual ? "/dashboard" : `/dashboard?mes=${novoMes}&ano=${novoAno}`
            );
          });
        }}
      >
        {opcoes.map((o) => (
          <option key={`${o.ano}-${o.mes}`} value={`${o.ano}-${o.mes}`}>
            {MESES[o.mes - 1]} de {o.ano}
          </option>
        ))}
      </select>

      <ChevronDown size={16} className="pointer-events-none shrink-0" aria-hidden="true" />
    </label>
  );
}
