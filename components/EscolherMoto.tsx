"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { formatarMoeda } from "@/lib/formatadores/moeda";

/*
 * Escolha da moto na Nova Venda.
 *
 * Era um <select> do navegador: cada moto virava uma linha
 * corrida, "MOTO-0064 - Yamaha FZ25 Fazer - VERMELHA - 2022 -
 * FOJ-4B27", todas iguais, e o olho não achava o nome no meio
 * do código e da placa. Aqui o nome vem em destaque, o resto
 * numa segunda linha menor, e o preço anunciado do lado.
 *
 * A busca continua a mesma (quem filtra é a página). O campo
 * fechado mostra a moto escolhida; clicar nele abre a lista por
 * cima do formulário, que fecha ao escolher, ao clicar fora ou
 * com Esc.
 */

export type MotoParaEscolher = {
  id: string | number;
  preco_anunciado?: number | string | null;
  codigo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  cor?: string | null;
  ano_modelo?: string | number | null;
  placa?: string | null;
  status?: string | null;
};

/* "VERMELHA" e "vermelha" viram "Vermelha". */
function capitalizar(texto: string | null | undefined) {
  const limpo = String(texto || "").trim().toLowerCase();
  return limpo ? limpo.charAt(0).toUpperCase() + limpo.slice(1) : "";
}

function nomeDaMoto(moto: MotoParaEscolher) {
  return (
    [moto.marca, moto.modelo, moto.versao]
      .map((parte) => String(parte || "").trim())
      .filter(Boolean)
      .join(" ") || "Moto sem nome"
  );
}

function LinhaDaMoto({ moto }: { moto: MotoParaEscolher }) {
  const preco = Number(moto.preco_anunciado) || 0;

  return (
    <span className="flex min-w-0 flex-1 items-start justify-between gap-3">
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold text-zinc-100">
          {nomeDaMoto(moto)}
        </span>

        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
          {moto.codigo && (
            <span className="font-mono font-semibold text-yellow-500">
              {moto.codigo}
            </span>
          )}
          {moto.ano_modelo && <span>{moto.ano_modelo}</span>}
          {moto.cor && <span>{capitalizar(moto.cor)}</span>}
          {moto.placa && (
            <span className="rounded border border-zinc-700 px-1.5 font-mono text-[11px] text-zinc-200">
              {moto.placa}
            </span>
          )}
          {moto.status === "reservada" && (
            <span className="rounded border border-amber-600/60 px-1.5 text-[11px] text-amber-300">
              Reservada
            </span>
          )}
        </span>
      </span>

      {preco > 0 && (
        <span className="shrink-0 pt-0.5 text-sm font-semibold tabular-nums text-yellow-500">
          {formatarMoeda(preco)}
        </span>
      )}
    </span>
  );
}

export default function EscolherMoto({
  motos,
  motosFiltradas,
  motoId,
  busca,
  aoBuscar,
  aoEscolher,
  carregando,
}: {
  motos: MotoParaEscolher[];
  motosFiltradas: MotoParaEscolher[];
  motoId: string;
  busca: string;
  aoBuscar: (texto: string) => void;
  aoEscolher: (id: string) => void;
  carregando: boolean;
}) {
  const [aberta, setAberta] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const campoBusca = useRef<HTMLInputElement>(null);

  const escolhida = motos.find((moto) => String(moto.id) === String(motoId));

  /*
   * Clicar (ou tocar) fora da lista, ou apertar Esc, fecha.
   * Sem isso a lista ficava aberta por cima do resto do
   * formulário até a pessoa escolher alguma moto.
   */
  useEffect(() => {
    if (!aberta) return;

    function fora(evento: PointerEvent) {
      if (caixa.current && !caixa.current.contains(evento.target as Node)) {
        setAberta(false);
      }
    }

    function tecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAberta(false);
    }

    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    campoBusca.current?.focus();

    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
    };
  }, [aberta]);

  return (
    <div ref={caixa} className="relative">
      {/* O campo fechado: a moto escolhida, ou o convite para escolher. */}
      <button
        type="button"
        onClick={() => setAberta((atual) => !atual)}
        aria-haspopup="listbox"
        aria-expanded={aberta}
        disabled={carregando}
        className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition disabled:opacity-60 ${
          aberta
            ? "border-yellow-500"
            : escolhida
            ? "border-yellow-500/60 bg-yellow-500/[0.06] hover:border-yellow-500"
            : "border-zinc-700 bg-zinc-900 hover:border-yellow-500/60"
        }`}
      >
        {escolhida ? (
          <>
            <Check size={18} className="shrink-0 text-yellow-500" aria-hidden="true" />
            <LinhaDaMoto moto={escolhida} />
          </>
        ) : (
          <span className="flex-1 text-zinc-400">
            {carregando ? "Carregando motos..." : "Selecione a moto"}
          </span>
        )}

        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 text-zinc-400 transition-transform ${
            aberta ? "rotate-180" : ""
          }`}
        />
      </button>

      {aberta && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950 shadow-2xl shadow-black/60">
          <div className="relative border-b border-zinc-800">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              ref={campoBusca}
              type="search"
              value={busca}
              onChange={(e) => aoBuscar(e.target.value)}
              placeholder="Procurar por modelo, cor, ano, placa ou código..."
              aria-label="Procurar moto"
              className="w-full !rounded-none !border-0 bg-transparent py-3 pl-10 pr-10 text-base outline-none sm:text-sm"
            />
            {busca && (
              <button
                type="button"
                onClick={() => {
                  aoBuscar("");
                  campoBusca.current?.focus();
                }}
                aria-label="Limpar busca"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:text-zinc-200"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <p className="px-4 py-2 text-xs text-zinc-500">
            {motosFiltradas.length}{" "}
            {motosFiltradas.length === 1 ? "moto disponível" : "motos disponíveis"}
            {busca.trim() ? " com essa busca" : ""}
          </p>

          <ul
            role="listbox"
            aria-label="Motos para vender"
            className="max-h-[340px] overflow-y-auto border-t border-zinc-800"
          >
            {motosFiltradas.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-zinc-500">
                Nenhuma moto encontrada. Limpe a busca para ver todas.
              </li>
            )}

            {motosFiltradas.map((moto) => {
              const ativa = String(moto.id) === String(motoId);

              return (
                <li key={moto.id} role="option" aria-selected={ativa}>
                  <button
                    type="button"
                    onClick={() => {
                      aoEscolher(String(moto.id));
                      setAberta(false);
                    }}
                    className={`flex w-full items-center gap-3 border-b border-zinc-800/70 px-4 py-2.5 text-left transition hover:bg-yellow-500/[0.07] focus-visible:bg-yellow-500/[0.07] focus-visible:outline-none ${
                      ativa ? "bg-yellow-500/[0.08]" : ""
                    }`}
                  >
                    <LinhaDaMoto moto={moto} />
                    {ativa && (
                      <Check size={16} className="shrink-0 text-yellow-500" aria-hidden="true" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
