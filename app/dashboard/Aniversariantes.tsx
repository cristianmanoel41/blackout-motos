import Link from "next/link";
import { Gift, MessageCircle } from "lucide-react";
import type { Aniversariante } from "@/lib/dados/aniversariantes";
import { lerAniversarios } from "./dados";
import { linkWhatsapp } from "@/components/CardWhatsapp";
import MandarParabens from "@/components/MandarParabens";
import styles from "./dashboard.module.css";

/*
 * Os aniversários dos clientes.
 *
 * Mensagem de aniversário só vale no dia - depois é pior do
 * que não ter mandado. Por isso ela mora no painel, que a loja
 * abre todo dia, e não numa tela que alguém precisa lembrar de
 * visitar.
 *
 * A semana seguinte aparece junto para quem fecha no domingo
 * ou tira folga não perder ninguém.
 */

function Quando({ faltam }: { faltam: number }) {
  const texto =
    faltam === 1
      ? "amanhã"
      : faltam === 2
        ? "depois de amanhã"
        : `em ${faltam} dias`;

  return (
    <span className={styles.suave}>{texto}</span>
  );
}

/*
 * O botão abre a janela de escolher e editar a mensagem antes
 * de ir para o WhatsApp.
 *
 * Quando o telefone do cadastro não dá para usar, mostra "sem
 * telefone" - melhor não ter botão do que ter um que abre o
 * WhatsApp num número quebrado.
 */
function Parabenizar({
  pessoa,
  destaque,
}: {
  pessoa: Aniversariante;
  destaque?: boolean;
}) {
  if (!linkWhatsapp(pessoa.telefone)) {
    return (
      <span className={`${styles.suave} text-[12px]`}>sem telefone</span>
    );
  }

  return (
    <MandarParabens
      nome={pessoa.nome}
      telefone={pessoa.telefone}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-black transition ${
        destaque
          ? "bg-emerald-500 text-black hover:bg-emerald-400"
          : "border border-emerald-400/40 text-emerald-400 hover:bg-emerald-400/10"
      }`}
    >
      <MessageCircle size={14} />
      Parabenizar
    </MandarParabens>
  );
}

export default async function Aniversariantes() {
  const dados = await lerAniversarios();

  if (dados.erro) return null;

  const ninguem = dados.hoje.length === 0 && dados.proximos.length === 0;

  /*
   * Compacto (redesenho de 12/2026): sem aniversariante, o
   * bloco é uma faixa de uma linha. Com aniversariante, a lista
   * aparece embaixo da faixa, com o de hoje em destaque - é o
   * único que não pode esperar.
   *
   * Os clientes sem data de nascimento passaram para
   * "Pendências da loja", com o mesmo link de antes.
   */
  return (
    <section aria-labelledby="titulo-aniversarios" className={styles.bloco}>
      <div className={styles.faixa}>
        <div className="flex items-center gap-3">
          <Gift size={22} className={styles.ouro} aria-hidden="true" />
          <h2 id="titulo-aniversarios" className={styles.blocoTitulo}>
            Aniversários
          </h2>
        </div>

        <span className={styles.faixaDivisor} aria-hidden="true" />

        <p className={`${styles.claro} text-[15px]`}>
          {ninguem
            ? "Nenhum aniversário nos próximos 7 dias"
            : dados.hoje.length > 0
              ? `${dados.hoje.length} hoje${
                  dados.proximos.length > 0
                    ? ` · ${dados.proximos.length} nos próximos 7 dias`
                    : ""
                }`
              : `${dados.proximos.length} nos próximos 7 dias`}
        </p>
      </div>

      {!ninguem && (
        <div className="mt-3 space-y-1.5">
          {dados.hoje.map((pessoa) => (
            <div key={pessoa.id} className={`${styles.pessoa} ${styles.pessoaHoje}`}>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/clientes/${pessoa.id}`}
                  className={`${styles.claro} block truncate text-sm hover:underline`}
                >
                  <span className="font-bold">{pessoa.nome}</span>
                </Link>

                <p className={`${styles.suave} text-[12px]`}>
                  faz aniversário hoje
                  {pessoa.idade ? ` · completa ${pessoa.idade} anos` : ""}
                </p>
              </div>

              <Parabenizar pessoa={pessoa} destaque />
            </div>
          ))}

          {dados.proximos.map((pessoa) => (
            <div key={pessoa.id} className={styles.pessoa}>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/clientes/${pessoa.id}`}
                  className={`${styles.claro} block truncate text-sm hover:underline`}
                >
                  <span className="font-semibold">{pessoa.nome}</span>
                </Link>

                <p className={`${styles.suave} text-[12px]`}>
                  {pessoa.dia} · <Quando faltam={pessoa.faltam} />
                </p>
              </div>

              <Parabenizar pessoa={pessoa} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
