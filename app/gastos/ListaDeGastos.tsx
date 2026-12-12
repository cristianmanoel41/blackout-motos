"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bike,
  CalendarDays,
  ChevronDown,
  Eye,
  ListChecks,
  Pencil,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { formatarMoeda } from "@/lib/formatadores/moeda";
import { formatarData } from "@/lib/formatadores/data";
import visual from "@/components/v4/ListaV4.module.css";
import ExcluirGastoButton from "./ExcluirGastoButton";

/*
 * A lista de gastos, uma moto por linha.
 *
 * Antes a tela era separada por mês, e cada moto aparecia uma
 * vez em cada mês em que teve gasto: para saber quanto uma moto
 * custou, era preciso caçá-la em setembro, em agosto e em
 * julho, somando de cabeça. É isso que fazia "achar a moto" dar
 * trabalho.
 *
 * Agora a moto é a linha, e o mês é filtro - continua dando
 * para ver só setembro, mas a moto não se reparte mais.
 *
 * Tudo filtra enquanto se digita, do lado do navegador. São
 * algumas centenas de lançamentos; mandar tudo de uma vez e
 * peneirar aqui é mais rápido do que ir ao banco a cada letra,
 * e some o botão "Buscar" - que é um passo a mais para quem só
 * queria olhar uma moto.
 *
 * Desde 12/12/2026 no desenho de Vendas e Estoque (ListaV4).
 */

export type GastoDaMoto = {
  id: string;
  data: string | null;
  /* "2026-09", para o filtro de mês. */
  mes: string;
  categoria: string | null;
  descricao: string | null;
  formaPagamento: string | null;
  valor: number;
};

export type MotoComGastos = {
  /* Nulo quando o gasto perdeu a moto. */
  id: string | null;
  chave: string;
  nome: string;
  /* "MOTO-0027 · ABC1D23 · 2023 · preta" */
  detalhe: string;
  vendida: boolean;
  /* Já sem acento e sem pontuação, montado no servidor. */
  busca: string;
  gastos: GastoDaMoto[];
};

export type Mes = {
  chave: string;
  titulo: string;
};

type MotoNaLista = MotoComGastos & { total: number; ultima: string };

function semAcento(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function textoDosGastos(moto: MotoNaLista) {
  return `${moto.gastos.length} ${
    moto.gastos.length === 1 ? "gasto" : "gastos"
  }`;
}

/* Os lançamentos de uma moto, abertos embaixo da linha. */
function GastosDaMoto({
  moto,
  mes,
  tituloMes,
}: {
  moto: MotoNaLista;
  mes: string;
  tituloMes: string;
}) {
  return (
    <div className={visual.ficha}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className={`${visual.fichaTitulo} mb-0`}>
          Gastos desta moto
          {mes !== "todos" && ` em ${tituloMes}`}
        </p>

        {moto.id && (
          <Link href={`/motos/${moto.id}`} className={visual.abrir}>
            <Eye size={15} />
            Ver moto
          </Link>
        )}
      </div>

      <ul>
        {moto.gastos.map((gasto) => (
          <li
            key={gasto.id}
            className={`${visual.mesLinha} flex-wrap sm:flex-nowrap`}
          >
            <span className={`${visual.txtData} w-24 shrink-0`}>
              {gasto.data ? formatarData(gasto.data) : "—"}
            </span>

            <span className="min-w-0 flex-1">
              <span className={`${visual.txtCliente} block font-semibold`}>
                {gasto.categoria || "Gasto"}
              </span>

              {(gasto.descricao || gasto.formaPagamento) && (
                <span className={`${visual.txtSuave} block`}>
                  {[gasto.descricao, gasto.formaPagamento]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
            </span>

            <span className={`${visual.txtOuro} shrink-0`}>
              {formatarMoeda(gasto.valor)}
            </span>

            <span className="flex shrink-0 items-center gap-2">
              <Link
                href={`/gastos/${gasto.id}`}
                className={visual.botaoIcone}
                title="Editar gasto"
                aria-label={`Editar ${gasto.categoria || "gasto"} de ${formatarMoeda(gasto.valor)}`}
              >
                <Pencil size={16} />
              </Link>

              <ExcluirGastoButton
                gastoId={String(gasto.id)}
                descricao={
                  gasto.descricao || gasto.categoria || "este lançamento"
                }
              />
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-2 flex items-center justify-end gap-3 border-t border-white/10 pt-3">
        <span className={visual.txtSuave}>
          Custo total desta moto{mes !== "todos" && " no mês"}
        </span>
        <span className={`${visual.txtOuro} text-lg`}>
          {formatarMoeda(moto.total)}
        </span>
      </div>
    </div>
  );
}

function SeloVendida() {
  return (
    <span className={`${visual.selo} ${visual.seloCinza} ml-2 align-middle`}>
      vendida
    </span>
  );
}

export default function ListaDeGastos({
  motos,
  meses,
}: {
  motos: MotoComGastos[];
  meses: Mes[];
}) {
  const [procura, setProcura] = useState("");
  const [mes, setMes] = useState("todos");
  const [aberta, setAberta] = useState<string | null>(null);

  const termo = semAcento(procura);

  /*
   * O que sobra depois dos dois filtros.
   *
   * O mês corta os gastos por dentro de cada moto, e não a moto
   * inteira: moto sem gasto naquele mês simplesmente sai da
   * lista, e o total que aparece é o do mês escolhido.
   */
  const lista = useMemo<MotoNaLista[]>(() => {
    return motos
      .map((moto) => {
        const gastos =
          mes === "todos"
            ? moto.gastos
            : moto.gastos.filter((gasto) => gasto.mes === mes);

        const total = gastos.reduce((soma, gasto) => soma + gasto.valor, 0);

        const ultima = gastos.reduce(
          (maior, gasto) =>
            gasto.data && gasto.data > maior ? gasto.data : maior,
          ""
        );

        return { ...moto, gastos, total, ultima };
      })
      .filter((moto) => moto.gastos.length > 0)
      .filter((moto) => !termo || moto.busca.includes(termo))
      /* A que mais custou primeiro: ordenar por data deixava a
         moto de 3 mil perdida no meio de lavagens de 35. */
      .sort((a, b) => b.total - a.total);
  }, [motos, mes, termo]);

  const total = lista.reduce((soma, moto) => soma + moto.total, 0);

  const lancamentos = lista.reduce(
    (soma, moto) => soma + moto.gastos.length,
    0
  );

  const tituloMes =
    mes === "todos"
      ? "Todos os meses"
      : meses.find((item) => item.chave === mes)?.titulo ||
        "Mês selecionado";

  const temFiltro = Boolean(procura) || mes !== "todos";

  function alternar(chave: string) {
    setAberta((atual) => (atual === chave ? null : chave));
  }

  const cartoes = [
    {
      rotulo: procura ? "Total do que aparece" : "Gasto no período",
      valor: formatarMoeda(total),
      extra: tituloMes,
      icone: <Wallet size={22} />,
      ouro: true,
    },
    {
      rotulo: "Motos",
      valor: String(lista.length),
      extra: lista.length === 1 ? "com gasto lançado" : "com gastos lançados",
      icone: <Bike size={22} />,
      ouro: false,
    },
    {
      rotulo: "Lançamentos",
      valor: String(lancamentos),
      extra: "mecânico, lavagem, peças...",
      icone: <ListChecks size={22} />,
      ouro: false,
    },
  ];

  return (
    <div>
      <section
        aria-label="Totais dos gastos"
        className="mb-4 grid gap-3 sm:grid-cols-3 lg:gap-4"
      >
        {cartoes.map((cartao) => (
          <div key={cartao.rotulo} className={visual.cartao}>
            <span className={visual.cartaoIcone} aria-hidden="true">
              {cartao.icone}
            </span>

            <div className="min-w-0">
              <p className={visual.cartaoRotulo}>{cartao.rotulo}</p>
              <p
                className={`${visual.cartaoValor} ${
                  cartao.ouro ? visual.txtOuro : ""
                }`}
              >
                {cartao.valor}
              </p>
              <p className={visual.cartaoExtra}>{cartao.extra}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className={`${visual.busca} w-full min-w-[240px] flex-[2_1_320px]`}>
          <Search size={17} className={visual.buscaIcone} aria-hidden="true" />
          <input
            type="search"
            value={procura}
            onChange={(evento) => setProcura(evento.target.value)}
            autoComplete="off"
            placeholder="Achar a moto: modelo, placa, ano, cor ou código..."
            aria-label="Achar a moto"
            className="h-11 w-full pl-10 pr-4 text-sm"
          />
        </div>

        <label className={`${visual.seletor} w-full sm:w-auto`}>
          <CalendarDays size={17} aria-hidden="true" />
          <span className="sr-only">Mês</span>
          <select
            value={mes}
            onChange={(evento) => setMes(evento.target.value)}
            className={visual.campo}
          >
            <option value="todos">Todos os meses</option>
            {meses.map((item) => (
              <option key={item.chave} value={item.chave}>
                {item.titulo}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className={visual.seletorSeta} aria-hidden="true" />
        </label>

        <button
          type="button"
          onClick={() => {
            setProcura("");
            setMes("todos");
          }}
          disabled={!temFiltro}
          className={visual.botaoEscuro}
        >
          <X size={17} />
          Limpar filtros
        </button>
      </div>

      <section className={visual.lista} aria-label="Gastos por moto">
        {lista.length === 0 ? (
          <div className={visual.vazio}>
            <p className={visual.txtItem}>
              {procura ? "Nenhuma moto com esse nome." : "Nenhum gasto neste mês."}
            </p>
            <p className="mt-1">
              {procura
                ? "Procure por modelo, placa, ano, cor ou código da moto."
                : "Escolha outro mês ou lance o primeiro gasto."}
            </p>
          </div>
        ) : (
          <>
            <div className={`${visual.rolagem} hidden md:block`}>
              <table className={`${visual.tabela} ${visual.tabelaCurta}`}>
                <thead>
                  <tr>
                    <th>Moto</th>
                    <th className={visual.encolher}>Lançamentos</th>
                    <th className={`${visual.encolher} text-right`}>Custo total</th>
                    <th className={`${visual.encolher} text-right`}>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {lista.map((moto) => {
                    const estaAberta = aberta === moto.chave;

                    return (
                      <Fragment key={moto.chave}>
                        <tr
                          className={`${visual.linha} ${
                            estaAberta ? visual.linhaAberta : ""
                          }`}
                          onClick={(evento) => {
                            if (
                              (evento.target as HTMLElement).closest("a, button")
                            ) {
                              return;
                            }
                            alternar(moto.chave);
                          }}
                        >
                          <td className={visual.itemCelula}>
                            <button
                              type="button"
                              onClick={() => alternar(moto.chave)}
                              aria-expanded={estaAberta}
                              className="flex items-start gap-2 text-left"
                            >
                              <span className="min-w-0">
                                <span className={visual.txtItem}>{moto.nome}</span>
                                {moto.vendida && <SeloVendida />}
                                {/*
                                  * Placa, código, ano e cor na mesma linha do
                                  * nome: é o que separa uma CG 160 da outra
                                  * CG 160.
                                  */}
                                <span className={`${visual.txtSuave} mt-0.5 block`}>
                                  {moto.detalhe}
                                </span>
                              </span>
                              <ChevronDown
                                size={16}
                                aria-hidden="true"
                                className={`${visual.seta} mt-0.5 ${
                                  estaAberta ? visual.setaAberta : ""
                                }`}
                              />
                            </button>
                          </td>

                          <td className={visual.encolher}>
                            <span className={`${visual.txtCliente} block`}>
                              {textoDosGastos(moto)}
                            </span>
                            {moto.ultima && (
                              <span className={visual.txtSuave}>
                                último em {formatarData(moto.ultima)}
                              </span>
                            )}
                          </td>

                          <td className={`${visual.encolher} text-right`}>
                            <span className={`${visual.txtOuro} text-base`}>
                              {formatarMoeda(moto.total)}
                            </span>
                          </td>

                          <td className={visual.encolher}>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => alternar(moto.chave)}
                                aria-expanded={estaAberta}
                                className={visual.abrir}
                              >
                                {estaAberta ? "Fechar" : "Ver gastos"}
                              </button>

                              {moto.id && (
                                <Link
                                  href={`/motos/${moto.id}`}
                                  className={visual.botaoIcone}
                                  title="Ver moto"
                                  aria-label={`Ver ficha da ${moto.nome}`}
                                >
                                  <Eye size={17} />
                                </Link>
                              )}
                            </div>
                          </td>
                        </tr>

                        {estaAberta && (
                          <tr className={visual.detalhesLinha}>
                            <td colSpan={4}>
                              <GastosDaMoto
                                moto={moto}
                                mes={mes}
                                tituloMes={tituloMes}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Celular: cada moto um cartão. */}
            <div className="md:hidden">
              {lista.map((moto) => {
                const estaAberta = aberta === moto.chave;

                return (
                  <article
                    key={moto.chave}
                    className={`${visual.cartaoVenda} ${
                      estaAberta ? visual.cartaoVendaAberto : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className={visual.txtItem}>{moto.nome}</span>
                        {moto.vendida && <SeloVendida />}
                        <span className={`${visual.txtSuave} mt-0.5 block`}>
                          {moto.detalhe}
                        </span>
                      </div>

                      <span className={`${visual.txtOuro} text-base`}>
                        {formatarMoeda(moto.total)}
                      </span>
                    </div>

                    <p className={`${visual.txtSuave} mt-2`}>
                      {textoDosGastos(moto)}
                      {moto.ultima && ` · último em ${formatarData(moto.ultima)}`}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => alternar(moto.chave)}
                        aria-expanded={estaAberta}
                        className={`${visual.abrir} flex-1 justify-center`}
                      >
                        {estaAberta ? "Fechar" : "Ver gastos"}
                        <ChevronDown
                          size={15}
                          aria-hidden="true"
                          className={`${visual.seta} ${
                            estaAberta ? visual.setaAberta : ""
                          }`}
                        />
                      </button>

                      {moto.id && (
                        <Link
                          href={`/motos/${moto.id}`}
                          className={visual.botaoIcone}
                          aria-label={`Ver ficha da ${moto.nome}`}
                        >
                          <Eye size={17} />
                        </Link>
                      )}
                    </div>

                    {estaAberta && (
                      <div className="mt-3">
                        <GastosDaMoto moto={moto} mes={mes} tituloMes={tituloMes} />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}

        <footer className={visual.rodape}>
          {lista.length} {lista.length === 1 ? "moto" : "motos"} ·{" "}
          {lancamentos} {lancamentos === 1 ? "lançamento" : "lançamentos"} ·{" "}
          {formatarMoeda(total)}
          {procura && " · a busca vale para o mês escolhido"}
        </footer>
      </section>
    </div>
  );
}
