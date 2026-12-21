"use client";

import { useTransition } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { conferirPaginasAgora } from "./acoes";

/*
 * O botão do quadro "Páginas do site que o Google já mostra".
 * A conferência leva uns 15 a 30 segundos (uma pergunta ao Google
 * por página), por isso o aviso de espera.
 */
export default function ConferirAgora() {
  const [conferindo, comecar] = useTransition();

  return (
    <button
      type="button"
      disabled={conferindo}
      onClick={() =>
        comecar(async () => {
          await conferirPaginasAgora();
        })
      }
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-[12px] font-bold text-black/70 transition hover:border-[#e0b129]/60 disabled:opacity-60"
    >
      {conferindo ? (
        <Loader2 size={13} className="animate-spin" />
      ) : (
        <RefreshCw size={13} />
      )}
      {conferindo ? "Conferindo no Google… (até 30 s)" : "Conferir agora"}
    </button>
  );
}
