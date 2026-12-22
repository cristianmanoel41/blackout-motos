"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/*
 * Botão pequeno de copiar, pra usar junto de um valor numa
 * célula de tabela ou lista (ex.: a placa, no Estoque, pra colar
 * na simulação do banco sem digitar errado).
 */
export default function CopiarValor({ valor, titulo }: { valor: string; titulo?: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar(evento: React.MouseEvent) {
    /* A linha da tabela (Estoque) abre a ficha da moto ao clicar - sem isso, copiar também navegava. */
    evento.stopPropagation();
    /* Na grade de capas o botão fica dentro de um link: sem isso, copiar abria a ficha. */
    evento.preventDefault();

    try {
      await navigator.clipboard.writeText(valor);
    } catch {
      /* Fora de https (ex.: teste pelo Tailscale) o navegador bloqueia o clipboard: cópia pelo jeito antigo. */
      const campo = document.createElement("textarea");
      campo.value = valor;
      campo.style.position = "fixed";
      campo.style.opacity = "0";
      document.body.appendChild(campo);
      campo.select();
      const deu = document.execCommand("copy");
      campo.remove();
      if (!deu) return;
    }

    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <button
      type="button"
      title={titulo || "Copiar"}
      onClick={copiar}
      className={`inline-flex shrink-0 items-center justify-center rounded p-1 transition ${
        copiado ? "text-emerald-400" : "text-zinc-500 hover:text-dourado"
      }`}
    >
      {copiado ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}
