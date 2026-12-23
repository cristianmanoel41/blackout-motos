"use client";

import Link from "next/link";
import { Landmark } from "lucide-react";
import { formatarMoeda } from "@/lib/formatadores/moeda";

/*
 * QUANTO DE IPVA A LOJA VAI PAGAR NO ANO QUE VEM (pedido de 23/12/2026)
 *
 * Regra de SP, confirmada pela loja:
 *   - até 180cc no nome de pessoa física (antigo dono) não paga;
 *   - no nome da loja (pessoa jurídica) paga, mesmo até 180cc;
 *   - acima de 180cc paga sempre.
 *
 * Valor: alíquota de moto em SP (2%) sobre o valor venal. O valor
 * venal da Sefaz segue a média de mercado e sai em dezembro; aqui
 * se usa a FIPE da ficha, que é a referência mais próxima. É uma
 * ESTIMATIVA - o valor oficial está no site da Sefaz-SP.
 *
 * Entram só as motos que ainda estão na loja. Moto vendida antes
 * de 1º de janeiro sai da conta sozinha.
 */

const ALIQUOTA_MOTO_SP = 0.02;
const LIMITE_CC = 180;
const NA_LOJA = new Set(["disponivel", "reservada", "manutencao"]);

type MotoDaConta = {
  id: string | number;
  codigo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  ano_modelo?: number | string | null;
  placa?: string | null;
  status?: string | null;
  cilindrada?: number | string | null;
  fipe_valor?: number | string | null;
  documento_na_loja?: boolean | null;
};

function nomeDa(m: MotoDaConta) {
  return [m.marca, m.modelo, m.ano_modelo].filter(Boolean).join(" ") || "Moto sem nome";
}

export default function IpvaDoAno({
  motos,
  className = "",
}: {
  motos: MotoDaConta[];
  className?: string;
}) {
  const ano = new Date().getFullYear() + 1;
  const doPatio = motos.filter((m) => NA_LOJA.has(String(m.status || "")));

  const pagam: (MotoDaConta & { ipva: number | null; motivo: string })[] = [];
  let isentas = 0;
  const aConfirmar: MotoDaConta[] = [];
  const semCilindrada: MotoDaConta[] = [];

  doPatio.forEach((m) => {
    const cc = Number(m.cilindrada || 0);
    const temCc = Number.isFinite(cc) && cc > 0;
    const fipe = Number(m.fipe_valor || 0);
    const ipva = fipe > 0 ? Math.round(fipe * ALIQUOTA_MOTO_SP * 100) / 100 : null;

    if (m.documento_na_loja === true) {
      pagam.push({ ...m, ipva, motivo: "no nome da loja" });
      return;
    }
    if (!temCc) {
      semCilindrada.push(m);
      return;
    }
    if (cc > LIMITE_CC) {
      pagam.push({ ...m, ipva, motivo: `${Math.round(cc)}cc` });
      return;
    }
    /* Até 180cc: só não paga se estiver no nome do antigo dono (pessoa física). */
    if (m.documento_na_loja === false) isentas += 1;
    else aConfirmar.push(m);
  });

  const total = pagam.reduce((s, m) => s + (m.ipva || 0), 0);
  const semFipe = pagam.filter((m) => m.ipva === null);

  /* Se as de até 180cc ainda não marcadas forem para o nome da loja. */
  const seTodasForemDaLoja = aConfirmar.reduce(
    (s, m) => s + (Number(m.fipe_valor) > 0 ? Number(m.fipe_valor) * ALIQUOTA_MOTO_SP : 0),
    0
  );

  if (doPatio.length === 0) return null;

  return (
    <section className={className}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-black text-[#a97800]">
            <Landmark size={17} aria-hidden="true" />
            IPVA {ano} (estimativa)
          </h2>
          <p className="mt-1 text-xs text-black/55">
            Em SP, moto até {LIMITE_CC}cc no nome de pessoa física (antigo dono) não paga. Pagam
            as que estão no nome da loja (pessoa jurídica), mesmo até {LIMITE_CC}cc, e todas acima
            de {LIMITE_CC}cc. Conta: 2% (alíquota de
            moto em SP) sobre a FIPE da ficha. O valor oficial sai no site da Sefaz-SP.
          </p>
        </div>

        <div className="text-right">
          <p className="text-2xl font-black text-black">{formatarMoeda(total)}</p>
          <p className="text-xs text-black/55">
            {pagam.length} {pagam.length === 1 ? "moto paga" : "motos pagam"} · {isentas}{" "}
            {isentas === 1 ? "não paga" : "não pagam"}
          </p>
        </div>
      </div>

      {(aConfirmar.length > 0 || semCilindrada.length > 0 || semFipe.length > 0) && (
        <div className="mt-3 space-y-1 text-xs text-black/55">
          {aConfirmar.length > 0 && (
            <p>
              <strong className="text-[#a97800]">{aConfirmar.length}</strong>{" "}
              {aConfirmar.length === 1 ? "moto até 180cc está" : "motos até 180cc estão"} com o
              documento <strong>não marcado</strong> e {aConfirmar.length === 1 ? "ficou" : "ficaram"} fora da conta.
              Se {aConfirmar.length === 1 ? "estiver" : "estiverem"} no nome da loja, somam mais{" "}
              {formatarMoeda(seTodasForemDaLoja)}. Marque no cartão da foto.
            </p>
          )}
          {semCilindrada.length > 0 && (
            <p>
              <strong className="text-[#a97800]">{semCilindrada.length}</strong> sem cilindrada na ficha
              (não dá para saber se paga):{" "}
              {semCilindrada.map((m, i) => (
                <span key={String(m.id)}>
                  {i > 0 && ", "}
                  <Link href={`/motos/${m.id}`} className="underline">
                    {nomeDa(m)}
                  </Link>
                </span>
              ))}
            </p>
          )}
          {semFipe.length > 0 && (
            <p>
              <strong className="text-[#a97800]">{semFipe.length}</strong> que{" "}
              {semFipe.length === 1 ? "paga está" : "pagam estão"} sem FIPE e{" "}
              {semFipe.length === 1 ? "entrou" : "entraram"} com R$ 0 na soma.
            </p>
          )}
        </div>
      )}

      {pagam.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-bold text-[#a97800]">
            Ver moto por moto
          </summary>
          <div className="mt-2 space-y-1">
            {[...pagam]
              .sort((a, b) => (b.ipva || 0) - (a.ipva || 0))
              .map((m) => (
                <Link
                  key={String(m.id)}
                  href={`/motos/${m.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5"
                >
                  <span className="min-w-0 truncate text-black">
                    {nomeDa(m)}
                    {m.placa ? ` · ${m.placa}` : ""}
                    <span className="text-black/55"> · {m.motivo}</span>
                  </span>
                  <span className="shrink-0 font-bold text-[#a97800]">
                    {m.ipva === null ? "sem FIPE" : formatarMoeda(m.ipva)}
                  </span>
                </Link>
              ))}
          </div>
        </details>
      )}
    </section>
  );
}
