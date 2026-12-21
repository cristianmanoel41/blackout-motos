"use client";

import Link from "next/link";
import { Scale } from "lucide-react";

/*
 * As motos sem vínculo com a FIPE (pedido de 21/12/2026).
 *
 * O valor da FIPE vem do site oficial e se atualiza sozinho todo
 * mês - mas só para a moto que já foi vinculada na ficha (marca,
 * modelo e ano da FIPE). Sem vínculo não há selo "abaixo da
 * FIPE" nem limite do Santander, e ninguém percebia.
 *
 * Entram as que ainda estão na loja (disponível, reservada, em
 * manutenção). Cada uma leva para a ficha, no quadro "Tabela
 * FIPE". Quando a última for vinculada, o aviso some.
 */

type MotoDaLista = {
  id: string | number;
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  ano_modelo?: number | string | null;
  placa?: string | null;
  status?: string | null;
  fipe_valor?: number | string | null;
};

const NA_LOJA = new Set(["disponivel", "reservada", "manutencao"]);

export default function FaltaFipe({
  motos,
  className = "",
}: {
  motos: MotoDaLista[];
  className?: string;
}) {
  const faltam = motos.filter(
    (m) => NA_LOJA.has(String(m.status || "")) && !(Number(m.fipe_valor) > 0)
  );

  if (faltam.length === 0) return null;

  return (
    <section className={className}>
      <div className="flex items-center gap-2">
        <Scale size={17} className="text-[#a97800]" />
        <h2 className="font-semibold text-black">
          {faltam.length === 1
            ? "1 moto sem vínculo com a FIPE"
            : `${faltam.length} motos sem vínculo com a FIPE`}
        </h2>
      </div>
      <p className="mt-1 text-xs text-black/70">
        Sem o vínculo o sistema não sabe o valor da FIPE: não aparece o selo &quot;abaixo da FIPE&quot; nem o limite do Santander. Clique para abrir a ficha e, no quadro Tabela FIPE, use &quot;Vincular à FIPE&quot;. Depois disso o valor se atualiza sozinho todo mês pelo site oficial.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {faltam.map((moto) => {
          const nome =
            [moto.marca, moto.modelo, moto.versao, moto.ano_modelo]
              .map((p) => String(p || "").trim())
              .filter(Boolean)
              .join(" ") || "Moto";
          return (
            <Link
              key={String(moto.id)}
              href={`/motos/${moto.id}`}
              className="rounded-xl border border-amber-400/60 px-3 py-2 text-sm font-bold text-black transition hover:bg-amber-400/10"
            >
              {nome}
              {moto.placa ? (
                <span className="ml-2 text-[11px] font-bold text-black/50">
                  {String(moto.placa).toUpperCase()}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
