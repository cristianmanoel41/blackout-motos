"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import visual from "@/components/v4/ListaV4.module.css";

/*
 * A moto chega, vai para o mecânico e depois para o lavador -
 * e é nessa hora que o gasto é lançado. Como o lançamento mora
 * na ficha da moto, quem abria "Gastos das Motos" para lançar
 * ficava sem porta. Esta é a porta: escolhe a moto e vai.
 */

type Moto = {
  id: string;
  codigo: string | null;
  marca: string | null;
  modelo: string | null;
  placa: string | null;
  status: string | null;
};

function nomeDaMoto(moto: Moto) {
  const nome = [moto.marca, moto.modelo]
    .filter(Boolean)
    .join(" ");

  const partes = [
    moto.codigo,
    nome || "Moto",
    moto.placa,
  ].filter(Boolean);

  const rotulo = partes.join(" · ");

  return moto.status === "vendida"
    ? `${rotulo} (vendida)`
    : rotulo;
}

export default function NovoGastoBotao({
  motos,
}: {
  motos: Moto[];
}) {
  const router = useRouter();

  const [aberto, setAberto] = useState(false);
  const [motoId, setMotoId] = useState("");

  if (motos.length === 0) return null;

  if (!aberto) {
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        className={visual.botaoOuro}
      >
        <Plus size={17} />
        Lançar gasto
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className={`${visual.seletor} min-w-[240px]`}>
      <span className="sr-only">Moto do gasto</span>
      <select
        value={motoId}
        onChange={(evento) =>
          setMotoId(evento.target.value)
        }
        className={visual.campo}
      >
        <option value="">Escolha a moto</option>

        {motos.map((moto) => (
          <option key={moto.id} value={moto.id}>
            {nomeDaMoto(moto)}
          </option>
        ))}
      </select>
      <ChevronDown size={16} className={visual.seletorSeta} aria-hidden="true" />
      </label>

      <button
        type="button"
        disabled={!motoId}
        onClick={() =>
          router.push(`/motos/${motoId}/gasto`)
        }
        className={visual.botaoOuro}
      >
        Continuar
      </button>

      <button
        type="button"
        onClick={() => {
          setAberto(false);
          setMotoId("");
        }}
        className={visual.botaoEscuro}
      >
        Cancelar
      </button>
    </div>
  );
}
