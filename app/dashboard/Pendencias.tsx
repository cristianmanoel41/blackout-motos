import Link from "next/link";
import { CalendarClock, ClipboardCheck, UsersRound } from "lucide-react";
import { lerAniversarios } from "./dados";
import { lerLicenciamento } from "./Licenciamento";
import styles from "./dashboard.module.css";

/*
 * O que a loja precisa resolver, num lugar só.
 *
 * Só resumo: os números vêm das mesmas leituras dos blocos de
 * Aniversários e Licenciamento (com o cache do React, sem
 * consultar duas vezes). Cada linha leva para onde se resolve:
 * a lista de clientes sem data, e a lista completa do
 * licenciamento, com o botão "Conferido", mais abaixo no painel.
 */

function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`;
}

export default async function Pendencias() {
  const [aniversarios, licenciamento] = await Promise.all([
    lerAniversarios(),
    lerLicenciamento(),
  ]);

  const semData = aniversarios.erro ? null : aniversarios.semData;

  const vencidas = licenciamento
    ? licenciamento.avisos.filter((l) => l.situacao.tipo === "vencido").length
    : 0;
  const esteMes = licenciamento
    ? licenciamento.avisos.filter((l) => l.situacao.tipo === "vence-este-mes").length
    : 0;
  const mesQueVem = licenciamento
    ? licenciamento.avisos.filter((l) => l.situacao.tipo === "vence-mes-que-vem").length
    : 0;

  /* O selo diz a pior situação; o detalhe diz o resto. */
  const selo = !licenciamento
    ? null
    : vencidas > 0
      ? { texto: plural(vencidas, "vencida", "vencidas"), classe: styles.seloPerigo }
      : esteMes > 0
        ? { texto: `${esteMes} este mês`, classe: styles.seloAlerta }
        : { texto: "em dia", classe: styles.seloOk };

  const detalhe = !licenciamento
    ? "Não foi possível ler o licenciamento agora"
    : licenciamento.urgentes > 0
      ? `${plural(licenciamento.urgentes, "moto para conferir", "motos para conferir")} · motos do pátio`
      : "Nada vencendo agora · motos do pátio";

  return (
    <section aria-labelledby="titulo-pendencias" className={styles.bloco}>
      <h2 id="titulo-pendencias" className={styles.blocoTitulo}>
        Pendências da loja
      </h2>

      <div className="mt-3">
        {/* Clientes sem data de nascimento: o atalho para a lista
            de cadastros incompletos continua o mesmo de antes. */}
        {semData === null ? (
          <div className={styles.pendencia}>
            <UsersRound size={22} className={styles.ouro} aria-hidden="true" />
            <span className={styles.pendenciaTexto}>
              Cadastros de clientes
              <span className={styles.pendenciaDetalhe}>
                Não foi possível conferir agora
              </span>
            </span>
          </div>
        ) : semData > 0 ? (
          <Link href="/clientes?semData=1" className={styles.pendencia}>
            <UsersRound size={22} className={styles.ouro} aria-hidden="true" />
            <span className={styles.pendenciaTexto}>
              {plural(semData, "cliente sem data de nascimento", "clientes sem data de nascimento")}
              <span className={styles.pendenciaDetalhe}>
                Sem a data, não aparecem nos aniversários · ver quem são
              </span>
            </span>
          </Link>
        ) : (
          <div className={styles.pendencia}>
            <UsersRound size={22} className={styles.ouro} aria-hidden="true" />
            <span className={styles.pendenciaTexto}>
              Todos os clientes com data de nascimento
            </span>
            <span className={`${styles.selo} ${styles.seloOk}`}>ok</span>
          </div>
        )}

        <Link href="#licenciamento" className={styles.pendencia}>
          <ClipboardCheck size={22} className={styles.ouro} aria-hidden="true" />
          <span className={styles.pendenciaTexto}>
            Licenciamento
            <span className={styles.pendenciaDetalhe}>{detalhe}</span>
          </span>
          {selo && (
            <span className={`${styles.selo} ${selo.classe}`}>{selo.texto}</span>
          )}
        </Link>

        {mesQueVem > 0 && (
          <Link href="#licenciamento" className={styles.pendencia}>
            <CalendarClock size={22} className={styles.ouro} aria-hidden="true" />
            <span className={styles.pendenciaTexto}>
              {plural(mesQueVem, "moto vence", "motos vencem")} no mês que vem
              <span className={styles.pendenciaDetalhe}>
                Aviso com antecedência
              </span>
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}
