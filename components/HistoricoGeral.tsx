"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent as EventoDeMouse,
} from "react";
import Link from "next/link";
import { formatarMoeda } from "@/lib/formatadores/moeda";
import { IconeWhatsapp, linkWhatsapp } from "@/components/CardWhatsapp";
import { linkPedirAvaliacao } from "@/components/PedirAvaliacao";
import { LOJA_PARCEIRA } from "@/lib/dados/loja-parceira";
import {
  ArrowUpDown,
  Bike,
  CalendarDays,
  ChevronDown,
  Coins,
  Eye,
  FileText,
  HardHat,
  MoreHorizontal,
  Pencil,
  Search,
  ShoppingCart,
  Star,
} from "lucide-react";
import estilo from "@/components/v4/ListaV4.module.css";

export type RegistroHistorico = {
  id: string;
  tipo: "moto" | "capacete";
  data: string;
  hora: string | null;
  /* Quando a venda foi cadastrada no sistema. */
  registradoEm?: string | null;
  titulo: string;
  detalhe: string;
  cliente: string;
  contato: string;
  telefone: string | null;
  vendedor: string;
  valor: number;
  pagamento: string;
  observacaoPagamento: string;
  extra: string;

  /* Placa já formatada (só moto). */
  placa?: string;
  /* Banco do financiamento, quando houve. */
  banco?: string;
  valorFinanciado?: number;
  entrada?: number;

  /*
   * Venda menos compra menos gastos daquela moto. Capacete de
   * balcão não entra nessa conta, então vem nulo.
   */
  lucro?: number | null;

  /* Moto da outra loja: o dinheiro é repassado, não é lucro. */
  repasse?: boolean;

  /* De onde saiu o lucro daquela moto. */
  custoCompra?: number | null;
  gastos?: number | null;

  /*
   * O que abre ao clicar na venda de moto: quem comprou e como
   * a moto saiu (KM, chassi, placa...). Já vem em pares
   * rótulo/valor, só com o que está preenchido.
   */
  ficha?: {
    cliente: Array<[string, string]>;
    moto: Array<[string, string]>;
    /* Último dia da garantia (aaaa-mm-dd), vazio sem data de venda. */
    garantiaAte: string;
    observacoes: string;
  };
};

/* Hoje no horário de Brasília, em aaaa-mm-dd. */
function hojeNoBrasil() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
  }).format(new Date());
}

function BlocoGarantia({ ate }: { ate: string }) {
  if (!ate) return null;

  const dias = Math.round(
    (Date.parse(ate) - Date.parse(hojeNoBrasil())) / 86_400_000
  );

  const vigente = dias >= 0;

  const situacao =
    dias > 1
      ? `Faltam ${dias} dias`
      : dias === 1
        ? "Vence amanhã"
        : dias === 0
          ? "Vence hoje"
          : `Vencida há ${-dias} dia${dias === -1 ? "" : "s"}`;

  return (
    <div
      className={`${estilo.garantia} ${vigente ? estilo.garantiaVigente : ""}`}
    >
      <span>
        <span className={`${estilo.fichaTitulo} mb-1 block`}>
          Garantia de 90 dias
        </span>
        <span className={estilo.resumoValor}>Expira em {dataBrasil(ate)}</span>
      </span>

      <span className={vigente ? estilo.txtPositivo : estilo.txtNegativo}>
        {situacao}
      </span>
    </div>
  );
}

function BlocoFicha({
  titulo,
  linhas,
}: {
  titulo: string;
  linhas: Array<[string, string]>;
}) {
  return (
    <div className={estilo.ficha}>
      <h3 className={estilo.fichaTitulo}>{titulo}</h3>

      {linhas.length === 0 ? (
        <p className={estilo.txtSuave}>Sem dados.</p>
      ) : (
        <dl className="grid gap-2">
          {linhas.map(([rotulo, valor]) => (
            <div key={rotulo} className={estilo.fichaLinha}>
              <dt>{rotulo}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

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

const filtros = [
  { chave: "todos", nome: "Todas" },
  { chave: "moto", nome: "Motos" },
  { chave: "capacete", nome: "Capacetes" },
] as const;

type Filtro = (typeof filtros)[number]["chave"];

const ordens = [
  { chave: "venda", nome: "Por data da venda" },
  { chave: "registro", nome: "Por ordem de cadastro" },
] as const;

type Ordem = (typeof ordens)[number]["chave"];

/* "todos" ou "aaaa-mm". */
type Periodo = string;

function dataBrasil(data: string | null | undefined) {
  if (!data) return "-";

  const [ano, mes, dia] = data.split("-");

  if (!ano || !mes || !dia) return data;

  return `${dia}/${mes}/${ano}`;
}

function cadastradaEm(registradoEm: string | null | undefined) {
  if (!registradoEm) return "";

  return new Date(registradoEm).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizar(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function plural(quantidade: number, singular: string, varios: string) {
  return `${quantidade} ${quantidade === 1 ? singular : varios}`;
}

/*
 * O que aparece ao abrir a venda, além da ficha: o que antes
 * ficava espremido na linha (placa, telefone, custo, gastos...).
 */
function resumoDaVenda(registro: RegistroHistorico): Array<[string, string]> {
  const pares: Array<[string, string]> = [];

  if (registro.tipo === "moto") {
    if (registro.placa) pares.push(["Placa", registro.placa]);
    if (registro.detalhe) pares.push(["Moto", registro.detalhe]);
  } else if (registro.detalhe) {
    pares.push(["Itens", registro.detalhe]);
  }

  if (registro.contato) {
    pares.push([registro.telefone ? "Telefone" : "Contato", registro.contato]);
  }

  if (registro.hora) {
    pares.push(["Horário da venda", registro.hora]);
  }

  const cadastro = cadastradaEm(registro.registradoEm);
  if (cadastro) pares.push(["Cadastrada no sistema", cadastro]);

  if (typeof registro.custoCompra === "number") {
    pares.push(["Custo de compra", formatarMoeda(registro.custoCompra)]);
  }

  if (typeof registro.gastos === "number") {
    pares.push(["Gastos na moto", formatarMoeda(registro.gastos)]);
  }

  if (registro.repasse) {
    pares.push(["Lucro", `Repasse ${LOJA_PARCEIRA} (fora do lucro)`]);
  }

  if (registro.tipo === "moto") {
    if ((registro.valorFinanciado || 0) > 0) {
      pares.push([
        "Valor financiado",
        `${formatarMoeda(registro.valorFinanciado)}${
          registro.banco ? ` · ${registro.banco}` : ""
        }`,
      ]);
    }

    pares.push(["Entrada", formatarMoeda(registro.entrada || 0)]);
  } else if (registro.observacaoPagamento) {
    pares.push(["Parcelas", registro.observacaoPagamento]);
  }

  if (registro.extra) pares.push(["Junto", registro.extra]);

  return pares;
}

/* Embaixo do selo de pagamento: o banco, ou a entrada/parcelas. */
function legendaDoPagamento(registro: RegistroHistorico) {
  if (registro.tipo === "moto" && (registro.valorFinanciado || 0) > 0) {
    return registro.banco || "Financiado";
  }

  return registro.observacaoPagamento;
}

function TextoLucro({ registro }: { registro: RegistroHistorico }) {
  if (typeof registro.lucro === "number") {
    return (
      <span
        className={
          registro.lucro >= 0 ? estilo.txtPositivo : estilo.txtNegativo
        }
      >
        {formatarMoeda(registro.lucro)}
      </span>
    );
  }

  return (
    <span className={estilo.txtNeutro}>
      {registro.repasse ? `Repasse ${LOJA_PARCEIRA}` : "-"}
    </span>
  );
}

function SeloTipo({ tipo }: { tipo: RegistroHistorico["tipo"] }) {
  return (
    <span
      className={`${estilo.tipo} ${
        tipo === "moto" ? estilo.tipoMoto : estilo.tipoCapacete
      }`}
    >
      {tipo === "moto" ? <Bike size={13} /> : <HardHat size={13} />}
      {tipo === "moto" ? "Moto" : "Capacete"}
    </span>
  );
}

function Detalhes({ registro }: { registro: RegistroHistorico }) {
  const resumo = resumoDaVenda(registro);

  return (
    <section className={`${estilo.detalhes} w-full text-left`}>
      {resumo.length > 0 && (
        <div className={estilo.resumo}>
          {resumo.map(([rotulo, valor]) => (
            <div key={rotulo} className={estilo.resumoItem}>
              <span className={estilo.resumoRotulo}>{rotulo}</span>
              <span className={estilo.resumoValor}>{valor}</span>
            </div>
          ))}
        </div>
      )}

      {registro.ficha && (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <BlocoFicha titulo="Cliente" linhas={registro.ficha.cliente} />
            <BlocoFicha titulo="Moto" linhas={registro.ficha.moto} />
          </div>

          <BlocoGarantia ate={registro.ficha.garantiaAte} />

          {registro.ficha.observacoes && (
            <div className={estilo.ficha}>
              <h3 className={estilo.fichaTitulo}>Observações da venda</h3>
              <p className={`${estilo.resumoValor} whitespace-pre-line`}>
                {registro.ficha.observacoes}
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function BotoesDaLinha({
  registro,
  menuAberto,
  aoAbrirMenu,
}: {
  registro: RegistroHistorico;
  menuAberto: boolean;
  aoAbrirMenu: (evento: EventoDeMouse<HTMLButtonElement>) => void;
}) {
  const zap = linkWhatsapp(
    registro.telefone,
    (() => {
      const primeiroNome =
        String(registro.cliente || "").trim().split(/\s+/)[0] || "";

      return primeiroNome && registro.cliente !== "Não informado"
        ? `Olá, ${primeiroNome}! Aqui é da Blackout Motos.`
        : "Olá! Aqui é da Blackout Motos.";
    })()
  );

  return (
    <div className="flex items-center gap-2">
      {zap ? (
        <a
          href={zap}
          target="_blank"
          rel="noopener noreferrer"
          className={`${estilo.botaoIcone} ${estilo.botaoZap}`}
          title={`WhatsApp de ${registro.cliente}`}
          aria-label={`Abrir WhatsApp de ${registro.cliente}`}
        >
          <IconeWhatsapp size={19} />
        </a>
      ) : (
        <span
          className={`${estilo.botaoIcone} opacity-35`}
          title="Venda sem telefone"
          aria-hidden="true"
        >
          <IconeWhatsapp size={19} />
        </span>
      )}

      <button
        type="button"
        data-abre-menu
        onClick={aoAbrirMenu}
        className={estilo.botaoIcone}
        aria-haspopup="menu"
        aria-expanded={menuAberto}
        aria-label="Mais ações da venda"
        title="Mais ações"
      >
        <MoreHorizontal size={19} />
      </button>
    </div>
  );
}


type MenuAberto = {
  chave: string;
  registro: RegistroHistorico;
  topo: number;
  direita: number;
};

export default function HistoricoGeral({
  ordemInicial = "venda",
  registros,
}: {
  registros: RegistroHistorico[];
  ordemInicial?: Ordem;
}) {
  const [filtro, setFiltro] = useState<Filtro>("todos");

  /*
   * A lista inteira cresce todo mês e vira uma rolagem sem
   * fim. O normal é olhar um mês por vez - o mês corrente,
   * quase sempre. Os mesmos 5 anos de antes, num seletor só.
   */
  const hoje = new Date();
  const anoAtual = hoje.getFullYear();
  const mesAtual = hoje.getMonth() + 1;

  const [periodo, setPeriodo] = useState<Periodo>(
    `${anoAtual}-${String(mesAtual).padStart(2, "0")}`
  );

  const periodoTodo = periodo === "todos";

  const nomeDoPeriodo = useMemo(() => {
    if (periodoTodo) return "Todos os meses";

    const [ano, mes] = periodo.split("-");

    return `${nomesMeses[Number(mes) - 1]} de ${ano}`;
  }, [periodo, periodoTodo]);

  const opcoesDePeriodo = useMemo(() => {
    return Array.from({ length: 5 }, (_, i) => anoAtual - i).map((ano) => ({
      ano,
      meses: Array.from({ length: 12 }, (_, i) => 12 - i)
        .filter((mes) => ano < anoAtual || mes <= mesAtual)
        .map((mes) => ({
          valor: `${ano}-${String(mes).padStart(2, "0")}`,
          nome: `${nomesMeses[mes - 1]} de ${ano}`,
        })),
    }));
  }, [anoAtual, mesAtual]);

  /*
   * Duas leituras da mesma lista: por data da venda, que e
   * como o mes fecha, e por ordem de cadastro, que e como
   * se confere o que acabou de ser lancado.
   */
  const [ordem, setOrdem] = useState<Ordem>(ordemInicial);
  const [busca, setBusca] = useState("");

  /* A venda com os detalhes abertos. Uma por vez. */
  const [aberta, setAberta] = useState<string | null>(null);

  /* O menu "..." da linha. Fica fora da tabela (posição fixa)
     para a rolagem dela não cortar o menu. */
  const [menu, setMenu] = useState<MenuAberto | null>(null);

  const fecharMenu = useCallback(() => setMenu(null), []);

  useEffect(() => {
    if (!menu) return;

    function cliqueFora(evento: MouseEvent) {
      const alvo = evento.target as HTMLElement;

      if (alvo.closest("[data-menu-vendas]")) return;
      if (alvo.closest("[data-abre-menu]")) return;

      setMenu(null);
    }

    function tecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setMenu(null);
    }

    document.addEventListener("mousedown", cliqueFora);
    document.addEventListener("keydown", tecla);
    window.addEventListener("scroll", fecharMenu, true);
    window.addEventListener("resize", fecharMenu);

    return () => {
      document.removeEventListener("mousedown", cliqueFora);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("scroll", fecharMenu, true);
      window.removeEventListener("resize", fecharMenu);
    };
  }, [menu, fecharMenu]);

  function alternarMenu(
    evento: EventoDeMouse<HTMLButtonElement>,
    chave: string,
    registro: RegistroHistorico
  ) {
    if (menu?.chave === chave) {
      setMenu(null);
      return;
    }

    const caixa = evento.currentTarget.getBoundingClientRect();

    /* Sem espaço embaixo, o menu abre para cima. */
    const alturaDoMenu = registro.tipo === "moto" ? 170 : 110;
    const topo =
      caixa.bottom + 6 + alturaDoMenu > window.innerHeight
        ? Math.max(8, caixa.top - 6 - alturaDoMenu)
        : caixa.bottom + 6;

    setMenu({
      chave,
      registro,
      topo,
      direita: Math.max(8, window.innerWidth - caixa.right),
    });
  }

  const doPeriodo = useMemo(() => {
    if (periodoTodo) return registros;

    return registros.filter((registro) =>
      String(registro.data || "").startsWith(periodo)
    );
  }, [registros, periodo, periodoTodo]);

  const filtrados = useMemo(() => {
    const termo = normalizar(busca);

    return doPeriodo.filter((registro) => {
      const passouTipo =
        filtro === "todos" || registro.tipo === filtro;

      if (!passouTipo) return false;

      if (!termo) return true;

      return normalizar(
        [
          registro.titulo,
          registro.detalhe,
          registro.placa,
          registro.cliente,
          registro.contato,
          registro.vendedor,
          registro.pagamento,
        ].join(" ")
      ).includes(termo);
    });
  }, [doPeriodo, filtro, busca]);

  /*
   * As vendas ja chegam da mais recente para a mais antiga.
   * Aqui elas so ganham uma faixa a cada virada de mes, com
   * quantas foram e quanto somaram - o mes vira um bloco em
   * vez de uma lista continua.
   */
  const grupos = useMemo(() => {
    const meses: Array<{
      chave: string;
      titulo: string;
      itens: typeof filtrados;
      total: number;
    }> = [];

    /*
     * Na ordem de cadastro nao faz sentido quebrar por mes:
     * a lista vira uma so, do que foi lancado por ultimo para
     * o mais antigo.
     */
    if (ordem === "registro") {
      const porRegistro = [...filtrados].sort((a, b) =>
        String(b.registradoEm || "").localeCompare(
          String(a.registradoEm || "")
        )
      );

      return [
        {
          chave: "registro",
          titulo: "Por ordem de cadastro",
          itens: porRegistro,
          total: porRegistro.reduce(
            (soma, item) => soma + (Number(item.valor) || 0),
            0
          ),
        },
      ];
    }

    filtrados.forEach((registro) => {
      const chave = String(registro.data || "").slice(0, 7);

      let grupo = meses.find((item) => item.chave === chave);

      if (!grupo) {
        const [ano, mes] = chave.split("-");

        const indice = Number(mes) - 1;

        grupo = {
          chave,
          titulo:
            nomesMeses[indice] && ano
              ? `${nomesMeses[indice]} de ${ano}`
              : "Sem data",
          itens: [],
          total: 0,
        };

        meses.push(grupo);
      }

      grupo.itens.push(registro);
      grupo.total += Number(registro.valor) || 0;
    });

    return meses;
  }, [filtrados, ordem]);

  /* A faixa do mês só ajuda quando a lista tem mais de um mês. */
  const mostrarGrupos = grupos.length > 1;

  /*
   * Os números do topo seguem a seleção da tela inteira:
   * período, categoria e busca. As contas são as mesmas de
   * antes (lucro = venda - compra - gastos; repasse fora).
   */
  const totais = useMemo(() => {
    return filtrados.reduce(
      (resumo, registro) => ({
        geral: resumo.geral + registro.valor,
        qtdMotos: resumo.qtdMotos + (registro.tipo === "moto" ? 1 : 0),
        qtdCapacetes:
          resumo.qtdCapacetes + (registro.tipo === "capacete" ? 1 : 0),
        lucro:
          resumo.lucro +
          (typeof registro.lucro === "number" ? registro.lucro : 0),
        qtdRepasse: resumo.qtdRepasse + (registro.repasse ? 1 : 0),
        repasse: resumo.repasse + (registro.repasse ? registro.valor : 0),
      }),
      {
        geral: 0,
        qtdMotos: 0,
        qtdCapacetes: 0,
        lucro: 0,
        qtdRepasse: 0,
        repasse: 0,
      }
    );
  }, [filtrados]);

  const temFiltro = filtro !== "todos" || busca.trim() !== "";

  function alternarDetalhes(chave: string) {
    setAberta((atual) => (atual === chave ? null : chave));
  }

  /* Clique na linha abre os detalhes; botão e link fazem o deles. */
  function cliqueNaLinha(evento: EventoDeMouse, chave: string) {
    if ((evento.target as HTMLElement).closest("a, button")) return;

    alternarDetalhes(chave);
  }

  return (
    <div className="w-full">
      {/* NÚMEROS DA SELEÇÃO */}

      <section
        aria-label="Números da seleção"
        className="mb-5 grid gap-3 sm:grid-cols-2 sm:gap-4"
      >
        <div className={estilo.cartao}>
          <span className={estilo.cartaoIcone} aria-hidden="true">
            <ShoppingCart size={24} />
          </span>

          <div className="min-w-0">
            <p className={estilo.cartaoRotulo}>
              {periodoTodo ? "Vendas no total" : "Vendas no período"}
            </p>
            <p className={estilo.cartaoValor}>{filtrados.length}</p>
            <p className={estilo.cartaoExtra}>
              {plural(totais.qtdMotos, "moto", "motos")} ·{" "}
              {plural(totais.qtdCapacetes, "capacete", "capacetes")}
              {" · "}
              {nomeDoPeriodo}
            </p>
          </div>
        </div>

        <div className={estilo.cartao}>
          <span className={estilo.cartaoIcone} aria-hidden="true">
            <Coins size={24} />
          </span>

          <div className="min-w-0">
            <p className={estilo.cartaoRotulo}>Total vendido</p>
            <p className={estilo.cartaoValor}>{formatarMoeda(totais.geral)}</p>
            <p className={estilo.cartaoExtra}>
              Lucro nas motos{" "}
              <span
                className={
                  totais.lucro >= 0 ? estilo.txtPositivo : estilo.txtNegativo
                }
              >
                {formatarMoeda(totais.lucro)}
              </span>{" "}
              (venda menos compra e gastos)
            </p>

            {totais.qtdRepasse > 0 && (
              <p className={estilo.cartaoExtra}>
                Fora do lucro: {plural(totais.qtdRepasse, "venda", "vendas")}{" "}
                da loja {LOJA_PARCEIRA} ({formatarMoeda(totais.repasse)},
                repassado)
              </p>
            )}
          </div>
        </div>
      </section>

      {/* FILTROS: categoria, período, ordem e busca num lugar só */}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className={estilo.segmento} role="group" aria-label="Categoria">
          {filtros.map((item) => (
            <button
              key={item.chave}
              type="button"
              aria-pressed={filtro === item.chave}
              onClick={() => setFiltro(item.chave)}
              className={filtro === item.chave ? estilo.segmentoAtivo : ""}
            >
              {item.nome}
            </button>
          ))}
        </div>

        <span className={`${estilo.divisor} hidden lg:block`} />

        <label className={`${estilo.seletor} w-full sm:w-auto`}>
          <CalendarDays size={17} aria-hidden="true" />
          <span className="sr-only">Período</span>
          <select
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            className={estilo.campo}
          >
            <option value="todos">Todos os meses</option>

            {opcoesDePeriodo.map((grupo) => (
              <optgroup key={grupo.ano} label={String(grupo.ano)}>
                {grupo.meses.map((opcao) => (
                  <option key={opcao.valor} value={opcao.valor}>
                    {opcao.nome}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <ChevronDown size={16} className={estilo.seletorSeta} aria-hidden="true" />
        </label>

        <label className={`${estilo.seletor} w-full sm:w-auto`}>
          <ArrowUpDown size={17} aria-hidden="true" />
          <span className="sr-only">Ordenar</span>
          <select
            value={ordem}
            onChange={(e) => setOrdem(e.target.value as Ordem)}
            className={estilo.campo}
          >
            {ordens.map((item) => (
              <option key={item.chave} value={item.chave}>
                {item.nome}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className={estilo.seletorSeta} aria-hidden="true" />
        </label>

        <div className={`${estilo.busca} w-full min-w-[220px] flex-1`}>
          <Search size={17} className={estilo.buscaIcone} aria-hidden="true" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar nesta lista..."
            aria-label="Buscar por cliente, produto, placa ou vendedor"
            title="Busca por cliente, produto, placa ou vendedor"
            className="h-11 w-full pl-10 pr-4 text-sm"
          />
        </div>
      </div>

      {/* LISTA */}

      <div className={estilo.lista}>
        {filtrados.length === 0 ? (
          <p className={estilo.vazio}>
            {doPeriodo.length === 0
              ? periodoTodo
                ? "Nenhuma venda registrada ainda."
                : `Nenhuma venda em ${nomeDoPeriodo}.`
              : "Nenhuma venda encontrada com esse filtro."}
          </p>
        ) : (
          <>
            {/* COMPUTADOR: tabela */}

            <div className={`${estilo.rolagem} hidden lg:block`}>
              <table className={estilo.tabela}>
                <thead>
                  <tr>
                    <th className={estilo.encolher}>Data da venda</th>
                    <th>Item</th>
                    <th>Cliente</th>
                    <th className={`${estilo.encolher} ${estilo.colVendedor}`}>
                      Vendedor
                    </th>
                    <th className={estilo.encolher}>Valor</th>
                    <th className={estilo.encolher}>Lucro</th>
                    <th className={estilo.encolher}>Pagamento</th>
                    <th className={estilo.encolher}>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {grupos.map((grupo) => (
                    <Fragment key={grupo.chave}>
                      {mostrarGrupos && (
                        <tr className={estilo.grupo}>
                          <td colSpan={8}>
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <span className={estilo.txtGrupo}>
                                {grupo.titulo}
                              </span>
                              <span className={estilo.txtSuave}>
                                {plural(grupo.itens.length, "venda", "vendas")}{" "}
                                · {formatarMoeda(grupo.total)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      )}

                      {grupo.itens.map((registro) => {
                        const chave = `${registro.tipo}-${registro.id}`;
                        const estaAberta = aberta === chave;
                        const legenda = legendaDoPagamento(registro);

                        return (
                          <Fragment key={chave}>
                            <tr
                              onClick={(e) => cliqueNaLinha(e, chave)}
                              className={`${estilo.linha} ${
                                estaAberta ? estilo.linhaAberta : ""
                              }`}
                            >
                              <td className={estilo.encolher}>
                                <span className={estilo.txtData}>
                                  {dataBrasil(registro.data)}
                                </span>
                                {ordem === "registro" &&
                                  registro.registradoEm && (
                                    <span className={`${estilo.txtSuave} block`}>
                                      cad.{" "}
                                      {cadastradaEm(registro.registradoEm).slice(0, 5)}
                                    </span>
                                  )}
                              </td>

                              <td className={estilo.itemCelula}>
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <SeloTipo tipo={registro.tipo} />

                                  <button
                                    type="button"
                                    onClick={() => alternarDetalhes(chave)}
                                    aria-expanded={estaAberta}
                                    className="flex min-w-0 items-center gap-1.5 text-left"
                                    title="Ver detalhes da venda"
                                  >
                                    <span className={estilo.txtItem}>
                                      {registro.titulo}
                                    </span>
                                    <ChevronDown
                                      size={16}
                                      className={`${estilo.seta} ${
                                        estaAberta ? estilo.setaAberta : ""
                                      }`}
                                    />
                                  </button>
                                </div>

                                {registro.extra && (
                                  <span className={estilo.extra}>
                                    <HardHat size={11} />
                                    {registro.extra}
                                  </span>
                                )}
                              </td>

                              <td className={estilo.clienteCelula}>
                                <span className={estilo.txtCliente}>
                                  {registro.cliente}
                                </span>
                                {registro.vendedor && (
                                  <span
                                    className={`${estilo.txtVendedor} ${estilo.vendedorNaLinha}`}
                                  >
                                    {registro.vendedor}
                                  </span>
                                )}
                              </td>

                              <td
                                className={`${estilo.encolher} ${estilo.colVendedor}`}
                              >
                                <span className={estilo.txtVendedor}>
                                  {registro.vendedor || "-"}
                                </span>
                              </td>

                              <td className={estilo.encolher}>
                                <span className={estilo.txtValor}>
                                  {formatarMoeda(registro.valor)}
                                </span>
                              </td>

                              <td className={estilo.encolher}>
                                <TextoLucro registro={registro} />
                              </td>

                              <td className={estilo.encolher}>
                                <span className={estilo.pagamento}>
                                  {registro.pagamento || "-"}
                                </span>
                                {legenda && (
                                  <span className={`${estilo.txtSuave} mt-1 block`}>
                                    {legenda}
                                  </span>
                                )}
                              </td>

                              <td className={estilo.encolher}>
                                <BotoesDaLinha
                          registro={registro}
                          menuAberto={menu?.chave === chave}
                          aoAbrirMenu={(evento) =>
                            alternarMenu(evento, chave, registro)
                          }
                        />
                              </td>
                            </tr>

                            {estaAberta && (
                              <tr className={estilo.detalhesLinha}>
                                <td colSpan={8} className="!px-5 !py-4">
                                  <Detalhes registro={registro} />
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* CELULAR E TABLET: cartões */}

            <div className="lg:hidden">
              {grupos.map((grupo) => (
                <Fragment key={grupo.chave}>
                  {mostrarGrupos && (
                    <div
                      className={`${estilo.grupoCelular} flex flex-wrap items-center justify-between gap-2`}
                    >
                      <span className={estilo.txtGrupo}>{grupo.titulo}</span>
                      <span className={estilo.txtSuave}>
                        {plural(grupo.itens.length, "venda", "vendas")} ·{" "}
                        {formatarMoeda(grupo.total)}
                      </span>
                    </div>
                  )}

                  {grupo.itens.map((registro) => {
                    const chave = `${registro.tipo}-${registro.id}`;
                    const estaAberta = aberta === chave;
                    const legenda = legendaDoPagamento(registro);

                    return (
                      <article
                        key={chave}
                        className={`${estilo.cartaoVenda} ${
                          estaAberta ? estilo.cartaoVendaAberto : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <SeloTipo tipo={registro.tipo} />
                            <span className={estilo.txtData}>
                              {dataBrasil(registro.data)}
                            </span>
                          </div>

                          <span className={estilo.txtValor}>
                            {formatarMoeda(registro.valor)}
                          </span>
                        </div>

                        <p className={`${estilo.txtItem} mt-2 text-[15px]`}>
                          {registro.titulo}
                        </p>

                        {registro.extra && (
                          <span className={estilo.extra}>
                            <HardHat size={11} />
                            {registro.extra}
                          </span>
                        )}

                        <p className="mt-1 text-sm">
                          <span className={estilo.txtCliente}>
                            {registro.cliente}
                          </span>
                          {registro.vendedor && (
                            <>
                              <span className={estilo.txtSuave}> · </span>
                              <span className={estilo.txtVendedor}>
                                {registro.vendedor}
                              </span>
                            </>
                          )}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className={estilo.pagamento}>
                              {registro.pagamento || "-"}
                            </span>
                            {legenda && (
                              <span className={estilo.txtSuave}>{legenda}</span>
                            )}
                          </div>

                          <span className="text-sm">
                            <span className={estilo.txtSuave}>Lucro </span>
                            <TextoLucro registro={registro} />
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => alternarDetalhes(chave)}
                            aria-expanded={estaAberta}
                            className={estilo.abrir}
                          >
                            {estaAberta ? "Fechar detalhes" : "Ver detalhes"}
                            <ChevronDown
                              size={16}
                              className={`${estilo.seta} ${
                                estaAberta ? estilo.setaAberta : ""
                              }`}
                            />
                          </button>

                          <BotoesDaLinha
                          registro={registro}
                          menuAberto={menu?.chave === chave}
                          aoAbrirMenu={(evento) =>
                            alternarMenu(evento, chave, registro)
                          }
                        />
                        </div>

                        {estaAberta && (
                          <div className="mt-3">
                            <Detalhes registro={registro} />
                          </div>
                        )}
                      </article>
                    );
                  })}
                </Fragment>
              ))}
            </div>
          </>
        )}

        {filtrados.length > 0 && (
          <p className={estilo.rodape}>
            {plural(filtrados.length, "venda", "vendas")}{" "}
            {periodoTodo ? "no total" : "no período"}
            {temFiltro && ` (de ${doPeriodo.length} sem o filtro)`} · total{" "}
            {formatarMoeda(totais.geral)}
          </p>
        )}
      </div>

      {/* MENU "..." (um só, posicionado no botão que abriu) */}

      {menu && (
        <div
          data-menu-vendas
          role="menu"
          className={estilo.menu}
          style={{ top: menu.topo, right: menu.direita }}
        >
          {menu.registro.tipo === "moto" ? (
            <>
              <Link
                role="menuitem"
                href={`/vendas/${menu.registro.id}`}
                onClick={fecharMenu}
              >
                <Pencil size={16} />
                Editar venda
              </Link>

              <a
                role="menuitem"
                href={`/documentos/contrato-venda/${menu.registro.id}`}
                onClick={fecharMenu}
              >
                <FileText size={16} />
                Gerar contrato
              </a>

              {(() => {
                const { numero, link } = linkPedirAvaliacao(
                  menu.registro.cliente,
                  menu.registro.telefone || ""
                );

                return (
                  <>
                    <a
                      role="menuitem"
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={fecharMenu}
                    >
                      <Star size={16} />
                      Pedir avaliação no Google
                    </a>

                    {!numero && (
                      <p className={estilo.menuDica}>
                        Venda sem telefone: o WhatsApp vai pedir o contato.
                      </p>
                    )}
                  </>
                );
              })()}
            </>
          ) : (
            <>
              <Link
                role="menuitem"
                href={`/capacetes/vendas/${menu.registro.id}`}
                onClick={fecharMenu}
              >
                <Eye size={16} />
                Ver venda
              </Link>

              <Link
                role="menuitem"
                href={`/recibos/capacete/${menu.registro.id}`}
                onClick={fecharMenu}
              >
                <FileText size={16} />
                Gerar recibo
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
