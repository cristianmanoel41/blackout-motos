import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import DespesasLista, {
  type Despesa,
} from "@/components/DespesasLista";
import { Plus, Printer } from "lucide-react";
import visual from "@/components/v4/ListaV4.module.css";

export const dynamic = "force-dynamic";

export default async function DespesasPage() {
  const supabase = await createClient();

  const { data: despesas, error } = await supabase
    .from("store_expenses")
    .select(
      "id, data, categoria, descricao, valor, forma_pagamento, pago, data_pagamento, observacoes, criado_em"
    )
    .order("data", { ascending: false });

  const lista = (despesas || []) as Despesa[];

  return (
    <div className={`${visual.tela} mx-auto w-full max-w-[1720px] pb-6`}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <p className={visual.eyebrow}>Blackout Motos</p>
          <h1 className={`${visual.titulo} mt-1`}>Despesas da loja</h1>
          <p className={`${visual.subtitulo} mt-2`}>
            Aluguel, energia, funcionários e o resto do custo fixo. O
            que está pago já saiu do caixa.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/despesas/imprimir" className={visual.botaoEscuro}>
            <Printer size={17} />
            Relatório para o contador
          </Link>

          <Link href="/despesas/nova" className={visual.botaoOuro}>
            <Plus size={17} />
            Nova despesa
          </Link>
        </div>
      </header>

      {error && (
        <p role="alert" className={`${visual.bloco} ${visual.txtNegativo} mb-4`}>
          Não foi possível carregar as despesas: {error.message}
        </p>
      )}

      <DespesasLista despesas={lista} />
    </div>
  );
}
