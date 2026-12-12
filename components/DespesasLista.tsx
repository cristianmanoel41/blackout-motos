"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { formatarMoeda } from "@/lib/formatadores/moeda";
import { formatarData } from "@/lib/formatadores/data";
import CampoMoeda from "@/components/CampoMoeda";
import visual from "@/components/v4/ListaV4.module.css";
import {
  CalendarDays,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";

/*
 * Lista de despesas da loja.
 *
 * Antes a tela somava tudo que já tinha sido lançado, desde
 * sempre - um número que só cresce e não diz nada. Aqui os
 * totais são do período escolhido, separados por pago e em
 * aberto, com o que está vencido em destaque.
 */

const supabase = createClient();

export type Despesa = {
  id: string;
  data: string;
  categoria: string | null;
  descricao: string | null;
  valor: number;
  forma_pagamento: string | null;
  pago: boolean;
  data_pagamento: string | null;
  observacoes: string | null;
  /* Quando a despesa foi cadastrada no sistema. */
  criado_em?: string | null;
};

/* As mesmas do cadastro de despesa. */
const categorias = [
  "Gastos do dia",
  "Funcionários",
];

const nomesMeses = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function semAcento(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function hojeISO() {
  const data = new Date();
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

/* "12/12/26 14:30", no fuso da loja. */
function lancadaEm(criadoEm: string | null | undefined) {
  if (!criadoEm) return "—";

  return new Date(criadoEm).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type Ordem = { campo: string; crescente: boolean };

/* Cabeçalho que ordena; a seta diz por onde e para que lado. */
function Coluna({
  campo,
  children,
  classe = "",
  ordem,
  aoOrdenar,
}: {
  campo: string;
  children: React.ReactNode;
  classe?: string;
  ordem: Ordem;
  aoOrdenar: (campo: string) => void;
}) {
  const ativa = ordem.campo === campo;

  return (
    <th
      className={classe}
      aria-sort={ativa ? (ordem.crescente ? "ascending" : "descending") : undefined}
    >
      <button
        type="button"
        onClick={() => aoOrdenar(campo)}
        className={visual.ordenar}
      >
        {children}
        <span className={ativa ? visual.ordemSetaAtiva : visual.ordemSeta}>
          {ativa ? (ordem.crescente ? "↑" : "↓") : "↕"}
        </span>
      </button>
    </th>
  );
}

function SeloSituacao({ despesa }: { despesa: Despesa }) {
  if (despesa.pago) {
    return (
      <span className={`${visual.selo} ${visual.seloPago}`}>
        <Check size={13} aria-hidden="true" />
        Pago
        {despesa.data_pagamento ? ` · ${formatarData(despesa.data_pagamento)}` : ""}
      </span>
    );
  }

  const vencida = despesa.data < hojeISO();

  return (
    <span
      className={`${visual.selo} ${vencida ? visual.seloVencido : visual.seloAberto}`}
    >
      {vencida ? <TriangleAlert size={13} aria-hidden="true" /> : <Clock size={13} aria-hidden="true" />}
      {vencida ? "Vencida" : "Em aberto"}
    </span>
  );
}

function BotoesDaDespesa({
  despesa,
  ocupado,
  aoEditar,
  aoPagar,
  aoExcluir,
}: {
  despesa: Despesa;
  ocupado: string;
  aoEditar: (despesa: Despesa) => void;
  aoPagar: (despesa: Despesa) => void;
  aoExcluir: (despesa: Despesa) => void;
}) {
  const nome = despesa.descricao || despesa.categoria || "despesa";
  const travado = ocupado === despesa.id;

  return (
    <div className="flex items-center justify-end gap-2">
      {!despesa.pago && (
        <button
          type="button"
          disabled={travado}
          onClick={() => aoPagar(despesa)}
          className={`${visual.abrir} ${visual.botaoPagar}`}
          title="Marcar como paga"
          aria-label={`Marcar ${nome} como paga`}
        >
          <Check size={16} />
          <span className={visual.soLargo}>Marcar paga</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => aoEditar(despesa)}
        className={visual.botaoIcone}
        title="Editar"
        aria-label={`Editar ${nome}`}
      >
        <Pencil size={16} />
      </button>

      <button
        type="button"
        disabled={travado}
        onClick={() => aoExcluir(despesa)}
        className={`${visual.botaoIcone} ${visual.botaoPerigo}`}
        title="Excluir"
        aria-label={`Excluir ${nome}`}
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

type Formulario = {
  data: string;
  categoria: string;
  descricao: string;
  valor: string;
  observacoes: string;
};

function FormEdicao({
  despesa,
  form,
  mudar,
  campoClass,
  ocupado,
  aoSalvar,
  aoCancelar,
}: {
  despesa: Despesa;
  form: Formulario;
  mudar: (form: Formulario) => void;
  campoClass: string;
  ocupado: string;
  aoSalvar: (despesa: Despesa) => void;
  aoCancelar: () => void;
}) {
  return (
    <div className={visual.ficha}>
      <p className={visual.fichaTitulo}>Editar despesa</p>

      <div className="grid gap-3 md:grid-cols-4">
        <div>
          <label className={visual.rotuloCampo}>
            {despesa.pago ? "Data" : "Vencimento"}
          </label>

          <input
            type="date"
            value={form.data}
            onChange={(e) => mudar({ ...form, data: e.target.value })}
            className={campoClass}
          />
        </div>

        <div>
          <label className={visual.rotuloCampo}>Categoria</label>

          <select
            value={form.categoria}
            onChange={(e) => mudar({ ...form, categoria: e.target.value })}
            className={campoClass}
          >
            {(categorias.includes(form.categoria)
              ? categorias
              : [form.categoria, ...categorias]
            ).map((nome) => (
              <option key={nome} value={nome}>
                {nome}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className={visual.rotuloCampo}>Descrição</label>

          <input
            value={form.descricao}
            onChange={(e) => mudar({ ...form, descricao: e.target.value })}
            className={campoClass}
          />
        </div>

        <div>
          <label className={visual.rotuloCampo}>Valor (R$)</label>

          <CampoMoeda
            value={form.valor}
            onChange={(valorDigitado) => mudar({ ...form, valor: valorDigitado })}
            className={campoClass}
          />
        </div>

        <div className="md:col-span-3">
          <label className={visual.rotuloCampo}>Observações</label>

          <input
            value={form.observacoes}
            onChange={(e) => mudar({ ...form, observacoes: e.target.value })}
            className={campoClass}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={ocupado === despesa.id}
          onClick={() => aoSalvar(despesa)}
          className={visual.botaoOuro}
        >
          <Save size={16} />
          {ocupado === despesa.id ? "Salvando..." : "Salvar"}
        </button>

        <button type="button" onClick={aoCancelar} className={visual.botaoEscuro}>
          <X size={16} />
          Cancelar
        </button>

        <p className={`${visual.txtSuave} ml-auto`}>Pagamento em Pix</p>
      </div>
    </div>
  );
}

export default function DespesasLista({
  despesas,
}: {
  despesas: Despesa[];
}) {
  const router = useRouter();

  const hoje = new Date();

  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [periodoTodo, setPeriodoTodo] = useState(false);
  const [situacao, setSituacao] = useState<
    "todas" | "pagas" | "abertas"
  >("todas");
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");

  const [editandoId, setEditandoId] = useState("");

  const [formEdicao, setFormEdicao] = useState({
    data: "",
    categoria: "",
    descricao: "",
    valor: "",
    observacoes: "",
  });
  const [ocupado, setOcupado] = useState("");

  /* Despesas do período escolhido. */
  const doPeriodo = useMemo(() => {
    if (periodoTodo) return despesas;

    const prefixo = `${ano}-${String(mes).padStart(
      2,
      "0"
    )}`;

    return despesas.filter((despesa) =>
      (despesa.data || "").startsWith(prefixo)
    );
  }, [despesas, mes, ano, periodoTodo]);

  /*
   * Por qual coluna a lista esta ordenada. Comeca pela data da
   * despesa, da mais recente para a mais antiga - que e como
   * se olha a lista no dia a dia.
   */
  const [ordem, setOrdem] = useState<Ordem>({
    campo: "data",
    crescente: false,
  });

  function ordenarPor(campo: string) {
    setOrdem((atual) =>
      atual.campo === campo
        ? { campo, crescente: !atual.crescente }
        : {
            campo,
            /* Texto começa de A a Z; número e data, do maior. */
            crescente: !["data", "criado_em", "valor"].includes(
              campo
            ),
          }
    );
  }

  const filtradas = useMemo(() => {
    const termo = semAcento(busca);

    return doPeriodo.filter((despesa) => {
      if (situacao === "pagas" && !despesa.pago) {
        return false;
      }

      if (situacao === "abertas" && despesa.pago) {
        return false;
      }

      if (!termo) return true;

      return semAcento(
        [
          despesa.categoria,
          despesa.descricao,
          despesa.forma_pagamento,
          despesa.observacoes,
        ]
          .filter(Boolean)
          .join(" ")
      ).includes(termo);
    });
  }, [doPeriodo, situacao, busca]);

  const ordenadas = useMemo(() => {
    const lado = ordem.crescente ? 1 : -1;

    const valorDe = (despesa: Despesa) => {
      switch (ordem.campo) {
        case "valor":
          return Number(despesa.valor) || 0;
        case "situacao":
          return despesa.pago ? 1 : 0;
        case "criado_em":
          return despesa.criado_em || "";
        case "categoria":
          return semAcento(despesa.categoria || "");
        case "descricao":
          return semAcento(despesa.descricao || "");
        case "forma_pagamento":
          return semAcento(
            despesa.forma_pagamento || ""
          );
        default:
          return despesa.data || "";
      }
    };

    return [...filtradas].sort((a, b) => {
      const um = valorDe(a);
      const outro = valorDe(b);

      if (typeof um === "number" && typeof outro === "number") {
        return (um - outro) * lado;
      }

      return String(um).localeCompare(String(outro)) * lado;
    });
  }, [filtradas, ordem]);

  const totais = useMemo(() => {
    const referencia = hojeISO();

    return doPeriodo.reduce(
      (resumo, despesa) => {
        const valor = Number(despesa.valor || 0);

        return {
          total: resumo.total + valor,
          pago: resumo.pago + (despesa.pago ? valor : 0),
          aberto:
            resumo.aberto + (despesa.pago ? 0 : valor),
          vencido:
            resumo.vencido +
            (!despesa.pago && despesa.data < referencia
              ? valor
              : 0),
        };
      },
      { total: 0, pago: 0, aberto: 0, vencido: 0 }
    );
  }, [doPeriodo]);

  /* Quanto foi gasto em cada categoria, do maior para o menor. */
  const porCategoria = useMemo(() => {
    const mapa = new Map<string, number>();

    doPeriodo.forEach((despesa) => {
      const nome = despesa.categoria || "Sem categoria";

      mapa.set(
        nome,
        (mapa.get(nome) || 0) + Number(despesa.valor || 0)
      );
    });

    return Array.from(mapa.entries())
      .map(([nome, valor]) => ({ nome, valor }))
      .sort((a, b) => b.valor - a.valor);
  }, [doPeriodo]);

  const anos = Array.from(
    { length: 5 },
    (_, i) => hoje.getFullYear() - i
  );

  function abrirEdicao(despesa: Despesa) {
    setErro("");
    setEditandoId(despesa.id);

    setFormEdicao({
      data: (despesa.data || "").slice(0, 10),
      categoria: despesa.categoria || "Outros",
      descricao: despesa.descricao || "",
      valor: String(despesa.valor ?? ""),
      observacoes: despesa.observacoes || "",
    });
  }

  /*
   * Ao salvar, o lancamento do caixa acompanha: se o valor
   * da despesa muda e o caixa fica com o valor antigo, o
   * saldo passa a mentir.
   */
  async function salvarEdicao(despesa: Despesa) {
    setErro("");

    const valor = Number(formEdicao.valor);

    if (!formEdicao.valor || valor <= 0) {
      setErro("Informe um valor válido.");
      return;
    }

    if (!formEdicao.data) {
      setErro("Informe a data.");
      return;
    }

    setOcupado(despesa.id);

    const { error } = await supabase
      .from("store_expenses")
      .update({
        data: formEdicao.data,
        categoria: formEdicao.categoria,
        descricao: formEdicao.descricao.trim() || null,
        valor,
        observacoes:
          formEdicao.observacoes.trim() || null,
      })
      .eq("id", despesa.id);

    if (error) {
      setOcupado("");
      setErro(
        `Não foi possível salvar: ${error.message}`
      );
      return;
    }

    const descricaoCaixa = `${
      formEdicao.categoria || "Despesa"
    } - ${
      formEdicao.descricao.trim() || "Despesa da loja"
    }`;

    /*
     * A despesa em aberto ainda nao aconteceu, entao a data
     * do caixa acompanha o vencimento. A que ja foi paga
     * mantem o dia do pagamento.
     */
    const camposCaixa: Record<string, unknown> = {
      valor,
      descricao: descricaoCaixa,
    };

    if (!despesa.pago) {
      camposCaixa.data = formEdicao.data;
    }

    await supabase
      .from("cash_transactions")
      .update(camposCaixa)
      .eq("origem", "despesa_loja")
      .eq("origem_id", despesa.id);

    setOcupado("");
    setEditandoId("");
    router.refresh();
  }

  async function marcarComoPaga(despesa: Despesa) {
    setErro("");
    setOcupado(despesa.id);

    const dataPagamento = hojeISO();

    const { error } = await supabase
      .from("store_expenses")
      .update({
        pago: true,
        data_pagamento: dataPagamento,
      })
      .eq("id", despesa.id);

    if (error) {
      setErro(
        `Não foi possível marcar como paga: ${error.message}`
      );
      setOcupado("");
      return;
    }

    /*
     * A despesa em aberto já entra no caixa como pendente, então
     * aqui é só dar baixa nela. Despesa cadastrada antes disso
     * não tem lançamento nenhum - nesse caso, cria agora.
     */
    const { data: pendente } = await supabase
      .from("cash_transactions")
      .select("id")
      .eq("origem", "despesa_loja")
      .eq("origem_id", despesa.id)
      .limit(1);

    const lancamento = (pendente || [])[0];

    const { error: erroCaixa } = lancamento
      ? await supabase
          .from("cash_transactions")
          .update({
            confirmado: true,
            data_confirmacao: dataPagamento,
            data: dataPagamento,
          })
          .eq("id", lancamento.id)
      : await supabase
          .from("cash_transactions")
          .insert({
            data: dataPagamento,
            tipo: "saida",
            origem: "despesa_loja",
            origem_id: despesa.id,
            valor: Number(despesa.valor || 0),
            descricao: `${despesa.categoria || "Despesa"} - ${
              despesa.descricao || "Despesa da loja"
            }`,
            confirmado: true,
            data_confirmacao: dataPagamento,
          });

    setOcupado("");

    if (erroCaixa) {
      setErro(
        `Despesa marcada como paga, mas não entrou no caixa: ${erroCaixa.message}`
      );
    }

    router.refresh();
  }

  async function excluir(despesa: Despesa) {
    const confirmar = window.confirm(
      `Excluir a despesa de ${formatarMoeda(
        despesa.valor
      )}${
        despesa.pago
          ? "? O lançamento do caixa também é desfeito."
          : "?"
      }`
    );

    if (!confirmar) return;

    setErro("");
    setOcupado(despesa.id);

    await supabase
      .from("cash_transactions")
      .delete()
      .eq("origem", "despesa_loja")
      .eq("origem_id", despesa.id);

    /*
     * O .select() no fim devolve o que foi apagado. Sem ele, uma
     * exclusão barrada pela permissão do banco volta sem erro
     * nenhum e a despesa continua na tela, sem explicação.
     */
    const { data: apagadas, error } = await supabase
      .from("store_expenses")
      .delete()
      .eq("id", despesa.id)
      .select("id");

    setOcupado("");

    if (error) {
      setErro(
        `Não foi possível excluir: ${error.message}`
      );
      return;
    }

    if (!apagadas || apagadas.length === 0) {
      setErro(
        "A despesa não foi apagada: seu usuário não tem permissão de exclusão em despesas no banco. Fale comigo que eu te passo o SQL para liberar."
      );
      return;
    }

    router.refresh();
  }

  /* campo-claro: fundo branco e letra preta, como foi pedido. */
  const campoClass =
    "campo-claro w-full rounded-lg border px-3 py-2 text-sm outline-none transition";

  const rotuloPeriodo = periodoTodo
    ? "Todo o período"
    : `${nomesMeses[mes - 1]} de ${ano}`;

  const totalFiltrado = filtradas.reduce(
    (soma, despesa) => soma + Number(despesa.valor || 0),
    0
  );

  const cartoes = [
    {
      rotulo: periodoTodo ? "Total lançado" : `Total de ${nomesMeses[mes - 1]}`,
      valor: `- ${formatarMoeda(totais.total)}`,
      extra: `Dinheiro saindo · ${doPeriodo.length} lançamento${
        doPeriodo.length === 1 ? "" : "s"
      }`,
      icone: <Wallet size={22} />,
      cor: visual.txtNegativo,
      alerta: false,
    },
    {
      rotulo: "Pago",
      valor: `- ${formatarMoeda(totais.pago)}`,
      extra: "Já saiu do caixa",
      icone: <CircleCheck size={22} />,
      cor: "",
      alerta: false,
    },
    {
      rotulo: "Em aberto",
      valor: formatarMoeda(totais.aberto),
      extra: "Ainda a pagar",
      icone: <Clock size={22} />,
      cor: "",
      alerta: false,
    },
    {
      rotulo: "Vencido",
      valor: formatarMoeda(totais.vencido),
      extra: "Em aberto com data passada",
      icone: <TriangleAlert size={22} />,
      cor: totais.vencido > 0 ? visual.txtNegativo : "",
      alerta: totais.vencido > 0,
    },
  ];

  const propsDaLinha = {
    ocupado,
    aoEditar: abrirEdicao,
    aoPagar: marcarComoPaga,
    aoExcluir: excluir,
  };

  const propsDoForm = {
    form: formEdicao,
    mudar: setFormEdicao,
    campoClass,
    ocupado,
    aoSalvar: salvarEdicao,
    aoCancelar: () => setEditandoId(""),
  };

  return (
    <div className="w-full">
      {/* TOTAIS (do período escolhido) */}

      <section
        aria-label="Totais das despesas"
        className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 min-[1440px]:grid-cols-4 lg:gap-4"
      >
        {cartoes.map((cartao) => (
          <div
            key={cartao.rotulo}
            className={`${visual.cartao} ${cartao.alerta ? visual.cartaoAlerta : ""}`}
          >
            <span className={visual.cartaoIcone} aria-hidden="true">
              {cartao.icone}
            </span>

            <div className="min-w-0">
              <p className={visual.cartaoRotulo}>{cartao.rotulo}</p>
              <p className={`${visual.cartaoValor} ${visual.cartaoValorMenor} ${cartao.cor}`}>
                {cartao.valor}
              </p>
              <p className={visual.cartaoExtra}>{cartao.extra}</p>
            </div>
          </div>
        ))}
      </section>

      {/* POR CATEGORIA */}

      {porCategoria.length > 0 && (
        <section className={`${visual.bloco} mb-4`}>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className={visual.blocoTitulo}>Por categoria</h2>
            <span className={visual.txtSuave}>{rotuloPeriodo}</span>
          </div>

          {porCategoria.map((item) => {
            const fatia =
              totais.total > 0 ? (item.valor / totais.total) * 100 : 0;

            return (
              <div key={item.nome} className={visual.mesLinha}>
                <span className={`${visual.txtCliente} w-32 shrink-0 truncate sm:w-44`}>
                  {item.nome}
                </span>

                <span className={visual.barra} aria-hidden="true">
                  <span
                    className={visual.barraCheia}
                    style={{ width: `${fatia}%` }}
                  />
                </span>

                <span className={`${visual.txtSuave} w-10 shrink-0 text-right`}>
                  {fatia.toFixed(0)}%
                </span>

                <span className={`${visual.txtValor} w-28 shrink-0 text-right`}>
                  {formatarMoeda(item.valor)}
                </span>
              </div>
            );
          })}
        </section>
      )}

      {/* FILTROS: situação, período e busca no mesmo lugar */}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className={visual.segmento} role="group" aria-label="Situação">
          {(
            [
              { chave: "todas", nome: "Todas" },
              { chave: "abertas", nome: "Em aberto" },
              { chave: "pagas", nome: "Pagas" },
            ] as const
          ).map((opcao) => (
            <button
              key={opcao.chave}
              type="button"
              onClick={() => setSituacao(opcao.chave)}
              aria-pressed={situacao === opcao.chave}
              className={situacao === opcao.chave ? visual.segmentoAtivo : ""}
            >
              {opcao.nome}
            </button>
          ))}
        </div>

        <span className={`${visual.divisor} hidden sm:block`} aria-hidden="true" />

        <label className={`${visual.seletor} ${periodoTodo ? "opacity-50" : ""}`}>
          <CalendarDays size={17} aria-hidden="true" />
          <span className="sr-only">Mês</span>
          <select
            value={mes}
            onChange={(e) => {
              setMes(Number(e.target.value));
              setPeriodoTodo(false);
            }}
            disabled={periodoTodo}
            className={visual.campo}
          >
            {nomesMeses.map((nome, indice) => (
              <option key={nome} value={indice + 1}>
                {nome}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className={visual.seletorSeta} aria-hidden="true" />
        </label>

        <label className={`${visual.seletor} ${periodoTodo ? "opacity-50" : ""}`}>
          <span className="sr-only">Ano</span>
          <select
            value={ano}
            onChange={(e) => {
              setAno(Number(e.target.value));
              setPeriodoTodo(false);
            }}
            disabled={periodoTodo}
            className={visual.campo}
          >
            {anos.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className={visual.seletorSeta} aria-hidden="true" />
        </label>

        <button
          type="button"
          onClick={() => setPeriodoTodo((atual) => !atual)}
          aria-pressed={periodoTodo}
          className={`${visual.chip} ${periodoTodo ? visual.chipAtivo : ""}`}
        >
          Todo o período
        </button>

        <div className={`${visual.busca} w-full min-w-[220px] flex-[1_1_260px]`}>
          <Search size={17} className={visual.buscaIcone} aria-hidden="true" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por categoria, descrição ou pagamento..."
            aria-label="Buscar despesa"
            className="h-11 w-full pl-10 pr-4 text-sm"
          />
        </div>
      </div>

      {erro && (
        <p role="alert" className={`${visual.bloco} ${visual.txtNegativo} mb-4`}>
          {erro}
        </p>
      )}

      {/* LISTA */}

      <section className={visual.lista} aria-label="Despesas">
        {filtradas.length === 0 ? (
          <div className={visual.vazio}>
            <p>
              {despesas.length === 0
                ? "Nenhuma despesa cadastrada ainda. Lance o aluguel, a energia, o contador - o que sai todo mês - para acompanhar aqui."
                : periodoTodo
                ? "Nenhuma despesa com esse filtro."
                : `Nenhuma despesa em ${nomesMeses[mes - 1]} de ${ano} com esse filtro.`}
            </p>

            <Link href="/despesas/nova" className={`${visual.botaoOuro} mt-4`}>
              <Plus size={16} />
              Nova despesa
            </Link>
          </div>
        ) : (
          <>
            <div className={`${visual.rolagem} hidden md:block`}>
              <table className={`${visual.tabela} ${visual.tabelaCurta}`}>
                <thead>
                  <tr>
                    <Coluna campo="data" ordem={ordem} aoOrdenar={ordenarPor} classe={visual.encolher}>
                      Data
                    </Coluna>
                    <Coluna campo="criado_em" ordem={ordem} aoOrdenar={ordenarPor} classe={`${visual.encolher} ${visual.colLarga}`}>
                      Lançada em
                    </Coluna>
                    <Coluna campo="categoria" ordem={ordem} aoOrdenar={ordenarPor} classe={visual.encolher}>
                      Categoria
                    </Coluna>
                    <Coluna campo="descricao" ordem={ordem} aoOrdenar={ordenarPor}>
                      Descrição
                    </Coluna>
                    <Coluna campo="forma_pagamento" ordem={ordem} aoOrdenar={ordenarPor} classe={`${visual.encolher} ${visual.colLarga}`}>
                      Pagamento
                    </Coluna>
                    <Coluna campo="valor" ordem={ordem} aoOrdenar={ordenarPor} classe={`${visual.encolher} text-right`}>
                      Valor
                    </Coluna>
                    <Coluna campo="situacao" ordem={ordem} aoOrdenar={ordenarPor} classe={visual.encolher}>
                      Situação
                    </Coluna>
                    <th className={`${visual.encolher} text-right`}>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {ordenadas.map((despesa) => (
                    <Fragment key={despesa.id}>
                      <tr
                        className={`${visual.linha} ${
                          editandoId === despesa.id ? visual.linhaAberta : ""
                        } cursor-default`}
                      >
                        <td className={visual.encolher}>
                          <span className={visual.txtData}>
                            {formatarData(despesa.data)}
                          </span>
                        </td>

                        <td className={`${visual.encolher} ${visual.colLarga}`}>
                          <span className={visual.txtSuave}>
                            {lancadaEm(despesa.criado_em)}
                          </span>
                        </td>

                        <td className={visual.encolher}>
                          <span className={visual.pagamento}>
                            {despesa.categoria || "Sem categoria"}
                          </span>
                        </td>

                        <td className={visual.itemCelula}>
                          <span className={`${visual.txtItem} block`}>
                            {despesa.descricao || "—"}
                          </span>
                          {(despesa.observacoes || despesa.forma_pagamento) && (
                            <span className={`${visual.txtSuave} mt-0.5 block`}>
                              {despesa.forma_pagamento && (
                                <span className={visual.soEstreito}>
                                  {despesa.forma_pagamento}
                                  {despesa.observacoes ? " · " : ""}
                                </span>
                              )}
                              {despesa.observacoes}
                            </span>
                          )}
                        </td>

                        <td className={`${visual.encolher} ${visual.colLarga}`}>
                          <span className={visual.txtCliente}>
                            {despesa.forma_pagamento || "—"}
                          </span>
                        </td>

                        <td className={`${visual.encolher} text-right`}>
                          <span className={visual.txtNegativo}>
                            - {formatarMoeda(despesa.valor)}
                          </span>
                        </td>

                        <td className={visual.encolher}>
                          <SeloSituacao despesa={despesa} />
                        </td>

                        <td className={visual.encolher}>
                          <BotoesDaDespesa despesa={despesa} {...propsDaLinha} />
                        </td>
                      </tr>

                      {editandoId === despesa.id && (
                        <tr className={visual.detalhesLinha}>
                          <td colSpan={8}>
                            <FormEdicao despesa={despesa} {...propsDoForm} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Celular: cada despesa um cartão. */}
            <div className="md:hidden">
              {ordenadas.map((despesa) => (
                <article
                  key={despesa.id}
                  className={`${visual.cartaoVenda} ${
                    editandoId === despesa.id ? visual.cartaoVendaAberto : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className={`${visual.txtItem} block`}>
                        {despesa.descricao || despesa.categoria || "Despesa"}
                      </span>
                      <span className={`${visual.txtSuave} mt-0.5 block`}>
                        {[
                          formatarData(despesa.data),
                          despesa.categoria,
                          despesa.forma_pagamento,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>

                    <span className={visual.txtNegativo}>
                      - {formatarMoeda(despesa.valor)}
                    </span>
                  </div>

                  {despesa.observacoes && (
                    <p className={`${visual.txtSuave} mt-2`}>{despesa.observacoes}</p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <SeloSituacao despesa={despesa} />
                    <BotoesDaDespesa despesa={despesa} {...propsDaLinha} />
                  </div>

                  {editandoId === despesa.id && (
                    <div className="mt-3">
                      <FormEdicao despesa={despesa} {...propsDoForm} />
                    </div>
                  )}
                </article>
              ))}
            </div>
          </>
        )}

        <footer className={visual.rodape}>
          {filtradas.length} {filtradas.length === 1 ? "despesa" : "despesas"}
          {filtradas.length !== doPeriodo.length &&
            ` (de ${doPeriodo.length} no período)`}{" "}
          · {rotuloPeriodo} · - {formatarMoeda(totalFiltrado)}
        </footer>
      </section>
    </div>
  );
}
