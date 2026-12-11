import { cache } from "react";
import { aniversariantes } from "@/lib/dados/aniversariantes";

/*
 * Leituras que mais de um bloco do painel usa.
 *
 * "Aniversários" e "Pendências da loja" leem a mesma lista de
 * clientes: um mostra quem faz aniversário, o outro quantos
 * estão sem a data. Com o cache do React a consulta sai uma
 * vez só por abertura do painel.
 */
export const lerAniversarios = cache(aniversariantes);

/*
 * O mês que o painel está mostrando.
 *
 * Vem do endereço (?mes=12&ano=2026), os mesmos nomes que a
 * tela de Relatórios usa - assim um link de um para o outro
 * leva o mesmo mês. Sem nada no endereço, ou com valor que não
 * faz sentido, é o mês de hoje, como sempre foi.
 */
export function periodoDoPainel(params: { mes?: string; ano?: string }) {
  const hoje = new Date();
  const mesHoje = hoje.getMonth() + 1;
  const anoHoje = hoje.getFullYear();

  let mes = Number(params.mes);
  let ano = Number(params.ano);

  const valido =
    Number.isInteger(mes) &&
    mes >= 1 &&
    mes <= 12 &&
    Number.isInteger(ano) &&
    ano >= 2020 &&
    /* Mês que ainda não chegou não tem o que mostrar. */
    (ano < anoHoje || (ano === anoHoje && mes <= mesHoje));

  if (!valido) {
    mes = mesHoje;
    ano = anoHoje;
  }

  /* A mesma conta de datas que o painel sempre usou. */
  const inicioMes = new Date(ano, mes - 1, 1).toISOString().slice(0, 10);
  const fimMes = new Date(ano, mes, 0).toISOString().slice(0, 10);

  return {
    mes,
    ano,
    inicioMes,
    fimMes,
    ehMesAtual: mes === mesHoje && ano === anoHoje,
  };
}
