"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";
import visual from "@/components/v4/ListaV4.module.css";

export default function ExcluirGastoButton({
  gastoId,
  descricao,
}: {
  gastoId: string;
  descricao: string;
}) {
  const router = useRouter();

  const [excluindo, setExcluindo] =
    useState(false);

  const [erro, setErro] =
    useState("");

  async function excluir() {
    setErro("");

    const confirmou = window.confirm(
      `Remover o lançamento "${descricao}"?\n\n` +
        "Se esse gasto gerou uma saída no caixa, " +
        "a saída vinculada também será removida.\n\n" +
        "Essa ação não pode ser desfeita."
    );

    if (!confirmou) {
      return;
    }

    setExcluindo(true);

    try {
      const resposta = await fetch(
        `/api/gastos/${encodeURIComponent(
          gastoId
        )}`,
        {
          method: "DELETE",
        }
      );

      const dados = await resposta
        .json()
        .catch(() => null);

      if (!resposta.ok) {
        throw new Error(
          dados?.error ||
            "Não foi possível remover o lançamento."
        );
      }

      router.refresh();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível remover o lançamento."
      );
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="relative inline-flex flex-col items-end">
      <button
        type="button"
        onClick={excluir}
        disabled={excluindo}
        className={`${visual.botaoIcone} ${visual.botaoPerigo}`}
        title="Excluir gasto"
        aria-label={`Excluir ${descricao}`}
      >
        {excluindo ? (
          <LoaderCircle size={16} className="animate-spin" />
        ) : (
          <Trash2 size={16} />
        )}
      </button>

      {erro && (
        <span
          role="alert"
          className={`${visual.txtNegativo} mt-1 max-w-[220px] text-right text-xs`}
        >
          {erro}
        </span>
      )}
    </div>
  );
}
