"use client";

/*
 * EM NOME DE QUEM ESTÁ O DOCUMENTO (pedido de 22/12/2026)
 *
 * "Uma opção onde marcamos se a moto está no nome da loja ou
 * ainda está no nome do antigo proprietário."
 *
 * Salva na hora do clique, sem precisar de "Editar": é uma marca
 * que muda quando a transferência sai, não um dado de cadastro.
 * Coluna motorcycles.documento_na_loja (migração 0051).
 */

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import estilo from "./nome-do-documento.module.css";

const supabase = createClient();

export default function NomeDoDocumento({
  motoId,
  valorInicial,
  instalado,
}: {
  motoId: string;
  valorInicial: boolean | null;
  /* false enquanto a migração 0051 não rodou. */
  instalado: boolean;
}) {
  const [valor, setValor] = useState<boolean | null>(valorInicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function marcar(novo: boolean) {
    if (salvando || novo === valor) return;
    const antes = valor;
    setValor(novo);
    setSalvando(true);
    setErro("");

    const { error } = await supabase
      .from("motorcycles")
      .update({ documento_na_loja: novo })
      .eq("id", motoId);

    setSalvando(false);
    if (error) {
      console.error(error);
      setValor(antes);
      setErro("Não foi possível salvar. Tente de novo.");
    }
  }

  return (
    <div className={estilo.caixa}>
      <p className={estilo.titulo}>Documento da moto está no nome de</p>

      {!instalado ? (
        <p className={estilo.aviso}>
          Falta rodar no Supabase a migração 0051 (documento_na_loja).
        </p>
      ) : (
        <>
          <div className={estilo.opcoes} role="radiogroup">
            <button
              type="button"
              role="radio"
              aria-checked={valor === true}
              disabled={salvando}
              onClick={() => marcar(true)}
              className={`${estilo.opcao} ${valor === true ? estilo.loja : ""}`}
            >
              {valor === true ? "✓ " : ""}Nome da loja
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={valor === false}
              disabled={salvando}
              onClick={() => marcar(false)}
              className={`${estilo.opcao} ${valor === false ? estilo.antigo : ""}`}
            >
              {valor === false ? "✓ " : ""}Antigo proprietário
            </button>
          </div>

          <p className={estilo.aviso}>
            {erro ||
              (salvando
                ? "Salvando..."
                : valor === null
                  ? "Ainda não marcado. Clique numa das opções; salva na hora."
                  : "Salvo. Clique na outra opção se mudar.")}
          </p>
        </>
      )}
    </div>
  );
}
