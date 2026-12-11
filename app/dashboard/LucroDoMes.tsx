import Link from "next/link";
import { headers } from "next/headers";
import { TrendingUp } from "lucide-react";
import styles from "./dashboard.module.css";

/*
 * O LUCRO LÍQUIDO DO MÊS, NO PAINEL
 *
 * O financeiro saiu do painel em 02/10/2026 e foi morar em
 * Relatórios, a pedido da loja. Este número voltou no dia
 * seguinte: é o único que responde "como está indo o mês" sem
 * precisar abrir outra tela, e sem ele o painel conta só metade
 * da história - quantas motos entraram e saíram, mas não se a
 * loja ganhou dinheiro com isso.
 *
 * O resto do financeiro continua em Relatórios.
 *
 * O NÚMERO VEM DA MESMA CONTA DO RELATÓRIO
 *
 * Não é refeito aqui. Lucro líquido soma faturamento, custo das
 * motos, gastos das motos, capacetes e despesas da loja - são
 * catorze consultas e uma dúzia de decisões, e duas cópias
 * dessa conta acabariam mostrando valores diferentes na mesma
 * tela do mesmo sistema. Um painel que discorda do relatório é
 * pior que um painel sem o número.
 */

const emReais = (valor: number) =>
  valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  });

/* O mês vem do seletor do painel; sem ele, o mês de hoje. */
export default async function LucroDoMes({
  mes,
  ano,
}: {
  mes: number;
  ano: number;
}) {

  const cabecalhos = await headers();
  const host = cabecalhos.get("host") || "localhost:3000";
  /* Pelo IP da rede ou do Tailscale o dev server também é http:
     só olhar "localhost" mandava o card buscar https e voltar vazio. */
  const protocolo =
    cabecalhos.get("x-forwarded-proto")?.split(",")[0] ||
    (process.env.NODE_ENV === "development" ? "http" : "https");

  let linhas: Array<[string, string]> = [];

  try {
    const resposta = await fetch(
      `${protocolo}://${host}/api/relatorios/mensal?mes=${mes}&ano=${ano}&formato=json`,
      {
        headers: { cookie: cabecalhos.get("cookie") || "" },
        cache: "no-store",
      }
    );

    if (resposta.ok) {
      const dados = (await resposta.json()) as {
        linhas: Array<[string, string | number]>;
      };

      linhas = dados.linhas.map(([r, v]) => [String(r), String(v)]);
    }
  } catch {
    /* O painel não cai por causa de um card. Sem o número, ele
       aparece vazio e o resto da tela continua de pé. */
  }

  const achar = (rotulo: string) =>
    linhas.find(([r]) => r === rotulo)?.[1] ?? "";

  const liquido = Number(achar("Lucro líquido"));
  const bruto = Number(achar("Lucro bruto"));

  const temNumero = Number.isFinite(liquido) && achar("Lucro líquido") !== "";
  const negativo = temNumero && liquido < 0;

  /* O card leva ao relatório do mesmo mês. */
  return (
    <Link
      href={`/relatorios?mes=${mes}&ano=${ano}`}
      className={styles.cartaoLink}
    >
      <div className={styles.cartao}>
        <div className="min-w-0">
          <p className={styles.cartaoRotulo}>Lucro líquido do mês</p>

          <p
            className={`${styles.cartaoValor} ${
              negativo ? styles.cartaoNegativo : ""
            }`}
          >
            {temNumero ? emReais(liquido) : "—"}
          </p>

          <p className={styles.cartaoExtra}>
            {temNumero && Number.isFinite(bruto)
              ? `Bruto ${emReais(bruto)}`
              : "Ver em Relatórios"}
          </p>
        </div>

        <span className={styles.cartaoIcone} aria-hidden="true">
          <TrendingUp size={20} strokeWidth={2.2} />
        </span>
      </div>
    </Link>
  );
}
