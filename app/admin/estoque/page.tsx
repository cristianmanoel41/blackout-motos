"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Fragment,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ArrowUpDown,
  Bookmark,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleDot,
  Eye,
  FileDown,
  Link2,
  Pencil,
  Plus,
  Save,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  Tag,
  FileText,
  Warehouse,
  Wrench,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import visual from "@/components/v4/ListaV4.module.css";
import { formatarMoeda } from "@/lib/formatadores/moeda";
import CopiarValor from "@/components/CopiarValor";
import ListaDoEstoqueNaTela from "@/components/ListaDoEstoqueNaTela";
import FaltamFotos from "./FaltamFotos";
import FaltaFipe from "./FaltaFipe";
import IpvaDoAno from "./IpvaDoAno";
import GradeDeCapas from "./GradeDeCapas";

const supabase = createClient();
const ITENS_POR_PAGINA = 12;

type Moto = {
  id: string | number;
  codigo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  ano_fabricacao?: number | string | null;
  ano_modelo?: number | string | null;
  cor?: string | null;
  placa?: string | null;
  documento_na_loja?: boolean | null;
  quilometragem?: number | string | null;
  cilindrada?: number | string | null;
  preco_anunciado?: number | string | null;
  /* O que a loja pagou. Só sai daqui para a conta de bens - a
     lista da tela nunca mostra valor de compra moto a moto. */
  valor_compra?: number | string | null;
  status?: string | null;
  data_entrada?: string | null;
  tipo_entrada?: string | null;
  possui_manual?: boolean | null;
  possui_chave_reserva?: boolean | null;
  unico_dono?: boolean | null;
  /* Aparece na capa do site. Tres motos, escolhidas aqui. */
  na_capa?: boolean | null;
  fipe_valor?: number | string | null;
};

/* O Santander libera financiamento até 10% acima da FIPE; passar disso exige entrada do cliente. */
const LIMITE_SANTANDER = 1.1;

/*
 * Ha quantos dias a moto esta no patio. A data sozinha obriga
 * a fazer a conta de cabeca; o numero de dias diz na hora
 * quem esta encalhando.
 */
/*
 * Como a moto entrou no estoque: comprada, recebida na troca
 * de outra venda, ou ja estava na loja quando o controle
 * comecou. Muda o custo e muda a conversa da venda.
 */
const NOMES_MESES = [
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

function rotuloEntrada(tipo?: string | null) {
  switch (normalizarTexto(tipo)) {
    case "troca":
      return "Troca";
    case "compra_nova":
      return "Compra";
    case "outra_loja":
      return "Outra loja";
    case "estoque_inicial":
      return "Estoque inicial";
    default:
      return "";
  }
}

function classeEntrada(tipo?: string | null) {
  switch (normalizarTexto(tipo)) {
    case "troca":
      return "border-dourado/45 bg-dourado/10 text-dourado";
    case "compra_nova":
      return "border-sky-500/40 bg-sky-500/10 text-sky-300";
    case "outra_loja":
      return "border-purple-500/40 bg-purple-500/10 text-purple-300";
    default:
      return "border-zinc-600/50 bg-zinc-500/10 text-zinc-300";
  }
}

function diasNoEstoque(dataEntrada?: string | null) {
  if (!dataEntrada) return null;

  const entrada = new Date(`${String(dataEntrada).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(entrada.getTime())) return null;

  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());

  return Math.max(
    0,
    Math.floor((hoje.getTime() - entrada.getTime()) / 86400000)
  );
}

function normalizarTexto(valor: unknown) {
  return String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}


function formatarKm(valor: unknown) {
  const numero = Number(valor || 0);
  if (!Number.isFinite(numero)) return "0";
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 0,
  }).format(numero);
}

function formatarData(valor?: string | null) {
  if (!valor) return "—";
  const partes = valor.split("-");
  if (partes.length === 3) {
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }
  return valor;
}

function rotuloStatus(status?: string | null) {
  switch (normalizarTexto(status)) {
    case "disponivel":
      return "Disponível";
    case "reservada":
      return "Reservada";
    case "manutencao":
      return "Em manutenção";
    case "vendida":
      return "Vendida";
    case "arquivada":
      return "Arquivada";
    default:
      return status || "Não informado";
  }
}

/*
 * A etiqueta de situacao da moto.
 *
 * Eram fundos claros com texto preto, para ler na tela branca.
 * Com o sistema invertido o fundo claro ficou e o texto virou
 * claro junto - "Disponivel" sumia dentro do verde.
 *
 * Agora e o contrario: fundo da cor bem apagado e o texto na
 * cor viva. A cor continua dizendo a mesma coisa.
 */
function classeStatus(status?: string | null) {
  switch (normalizarTexto(status)) {
    case "disponivel":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
    case "reservada":
      return "border-sky-500/40 bg-sky-500/10 text-sky-300";
    case "manutencao":
      return "border-orange-500/40 bg-orange-500/10 text-orange-300";
    case "vendida":
      return "border-indigo-500/40 bg-indigo-500/10 text-indigo-300";
    case "arquivada":
      return "border-zinc-500/40 bg-zinc-500/10 text-zinc-300";
    default:
      return "border-zinc-500/40 bg-zinc-500/10 text-zinc-300";
  }
}

function paginasVisiveis(paginaAtual: number, totalPaginas: number) {
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, i) => i + 1);
  }

  const paginas: Array<number | "..."> = [1];
  const inicio = Math.max(2, paginaAtual - 1);
  const fim = Math.min(totalPaginas - 1, paginaAtual + 1);

  if (inicio > 2) paginas.push("...");
  for (let pagina = inicio; pagina <= fim; pagina += 1) {
    paginas.push(pagina);
  }
  if (fim < totalPaginas - 1) paginas.push("...");
  paginas.push(totalPaginas);
  return paginas;
}

/*
 * Quanto de entrada o Santander pede: ele financia até 10%
 * acima da FIPE, o que passar disso o cliente dá de entrada.
 */
function contaSantander(moto: Moto) {
  if (!moto.fipe_valor) return null;

  const limite = Number(moto.fipe_valor) * LIMITE_SANTANDER;
  const entrada = Number(moto.preco_anunciado || 0) - limite;

  return { limite, entrada };
}

function TextoSantander({ moto }: { moto: Moto }) {
  const conta = contaSantander(moto);

  if (!conta) {
    return (
      <span className={visual.txtNeutro} title="Vincule a moto à FIPE na ficha dela">
        Sem FIPE
      </span>
    );
  }

  return conta.entrada > 0 ? (
    <span
      className={visual.txtAlerta}
      title={`Limite sem entrada: ${formatarMoeda(conta.limite)}`}
    >
      {formatarMoeda(conta.entrada)}
    </span>
  ) : (
    <span
      className={visual.txtNeutro}
      title={`Limite sem entrada: ${formatarMoeda(conta.limite)}`}
    >
      Sem entrada
    </span>
  );
}

function SeloStatus({ status }: { status?: string | null }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-semibold ${classeStatus(
        status
      )}`}
    >
      {rotuloStatus(status)}
    </span>
  );
}

function SeloEntrada({ tipo }: { tipo?: string | null }) {
  if (!rotuloEntrada(tipo)) return null;

  return (
    <span
      className={`mt-1 inline-flex whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${classeEntrada(
        tipo
      )}`}
    >
      {rotuloEntrada(tipo)}
    </span>
  );
}

/* Capa do site e vender só para moto disponível; a ficha sempre. */
function BotoesDaMoto({
  moto,
  salvandoCapa,
  aoAlternarCapa,
}: {
  moto: Moto;
  salvandoCapa: boolean;
  aoAlternarCapa: () => void;
}) {
  const disponivel = normalizarTexto(moto.status) === "disponivel";

  return (
    <div className="flex items-center gap-2">
      {disponivel && (
        <Link
          href={`/vendas?moto=${encodeURIComponent(String(moto.id))}`}
          title="Vender moto"
          aria-label="Vender moto"
          className={`${visual.botaoIcone} ${visual.botaoVender}`}
        >
          <ShoppingCart size={17} />
        </Link>
      )}

      {disponivel && (
        <button
          type="button"
          disabled={salvandoCapa}
          onClick={aoAlternarCapa}
          aria-pressed={Boolean(moto.na_capa)}
          title={
            moto.na_capa
              ? "Esta na capa do site - clique para tirar"
              : "Por esta moto na capa do site"
          }
          className={`${visual.botaoIcone} ${moto.na_capa ? visual.botaoMarcado : ""}`}
        >
          <Star size={17} fill={moto.na_capa ? "currentColor" : "none"} />
        </button>
      )}

      <Link
        href={`/motos/${moto.id}`}
        title="Abrir cadastro completo"
        aria-label="Abrir cadastro completo"
        className={visual.botaoIcone}
      >
        <Eye size={17} />
      </Link>
    </div>
  );
}

type ItensDaMoto = {
  possui_manual: boolean;
  possui_chave_reserva: boolean;
  unico_dono: boolean;
};

const ITENS: Array<{ campo: keyof ItensDaMoto; rotulo: string }> = [
  { campo: "possui_manual", rotulo: "Manual" },
  { campo: "possui_chave_reserva", rotulo: "Chave reserva" },
  { campo: "unico_dono", rotulo: "Único dono" },
];

/*
 * O que abre na seta: os dados que não cabem na linha e o
 * manual / chave reserva / único dono, que dá para editar aqui.
 */
function DetalhesDaMoto({
  moto,
  editando,
  salvando,
  itensEdicao,
  aoMudarItem,
  aoEditar,
  aoSalvar,
  aoCancelar,
  mensagem,
  erro,
}: {
  moto: Moto;
  editando: boolean;
  salvando: boolean;
  itensEdicao: ItensDaMoto;
  aoMudarItem: (campo: keyof ItensDaMoto, valor: boolean) => void;
  aoEditar: () => void;
  aoSalvar: () => void;
  aoCancelar: () => void;
  mensagem: string;
  erro: string;
}) {
  const dias = diasNoEstoque(moto.data_entrada);
  const conta = contaSantander(moto);

  const resumo: Array<[string, string]> = (
    [
      ["Marca", moto.marca || ""],
      ["Cor", moto.cor || ""],
      ["Cilindrada", moto.cilindrada ? `${moto.cilindrada}cc` : ""],
      [
        "Data de entrada",
        moto.data_entrada
          ? `${formatarData(moto.data_entrada)}${
              dias !== null ? ` · ${dias} ${dias === 1 ? "dia" : "dias"}` : ""
            }`
          : "",
      ],
      ["Como entrou", rotuloEntrada(moto.tipo_entrada)],
      ["FIPE", moto.fipe_valor ? formatarMoeda(Number(moto.fipe_valor)) : "Sem FIPE"],
      [
        "Entrada (Santander)",
        conta
          ? conta.entrada > 0
            ? `${formatarMoeda(conta.entrada)} (limite ${formatarMoeda(conta.limite)})`
            : `Sem entrada (limite ${formatarMoeda(conta.limite)})`
          : "Vincule à FIPE na ficha",
      ],
    ] as Array<[string, string]>
  ).filter(([, valor]) => valor !== "");

  return (
    <section className={`${visual.detalhes} w-full text-left`}>
      <div className={visual.resumo}>
        {resumo.map(([rotulo, valor]) => (
          <div key={rotulo} className={visual.resumoItem}>
            <span className={visual.resumoRotulo}>{rotulo}</span>
            <span className={visual.resumoValor}>{valor}</span>
          </div>
        ))}
      </div>

      <div className={visual.ficha}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className={`${visual.fichaTitulo} !mb-0`}>Itens da moto</h3>

          {!editando && (
            <button type="button" onClick={aoEditar} className={visual.abrir}>
              <Pencil size={15} />
              Editar informações
            </button>
          )}
        </div>

        {editando && (
          <p className={`${visual.txtSuave} mb-3`}>
            Marque somente o que esta moto possui.
          </p>
        )}

        <div className="grid gap-2 sm:grid-cols-3">
          {ITENS.map((item) => {
            const ativo = Boolean(moto[item.campo]);

            return editando ? (
              <label
                key={item.campo}
                className={`${visual.resumoItem} ${visual.itemMarcavel} ${
                  itensEdicao[item.campo] ? visual.itemMarcavelAtivo : ""
                }`}
              >
                <span className={visual.resumoValor}>{item.rotulo}</span>
                <input
                  type="checkbox"
                  checked={itensEdicao[item.campo]}
                  onChange={(evento) =>
                    aoMudarItem(item.campo, evento.target.checked)
                  }
                  className="h-5 w-5"
                />
              </label>
            ) : (
              <div
                key={item.campo}
                className={`${visual.resumoItem} ${ativo ? visual.itemSim : ""}`}
              >
                <span className={visual.resumoRotulo}>{item.rotulo}</span>
                <span
                  className={`${ativo ? visual.txtPositivo : visual.txtNeutro} mt-0.5 flex items-center gap-1.5`}
                >
                  {ativo && <Check size={15} />}
                  {ativo ? "Sim" : "Não"}
                </span>
              </div>
            );
          })}
        </div>

        {editando && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={aoSalvar}
              disabled={salvando}
              className={`${visual.chip} ${visual.chipAtivo}`}
            >
              <Save size={16} />
              {salvando ? "Salvando..." : "Salvar alterações"}
            </button>

            <button
              type="button"
              onClick={aoCancelar}
              disabled={salvando}
              className={visual.chip}
            >
              Cancelar
            </button>
          </div>
        )}

        {mensagem && <p className={`${visual.txtPositivo} mt-3`}>{mensagem}</p>}
        {erro && <p className={`${visual.txtNegativo} mt-3`}>{erro}</p>}
      </div>
    </section>
  );
}

export default function EstoquePage() {
  const router = useRouter();
  const [motos, setMotos] = useState<Moto[]>([]);

  /*
   * Quantas motos sairam em cada mes. Vem da tabela de
   * vendas, porque a moto nao guarda a data em que foi
   * vendida - so o status.
   */
  const [vendasPorMes, setVendasPorMes] = useState<
    Array<{ rotulo: string; quantidade: number }>
  >([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("disponivel");
  const [marca, setMarca] = useState("todas");
  const [ano, setAno] = useState("todos");
  const [ordem, setOrdem] = useState("entrada-recente");
  const [cilindradaSelecionada, setCilindradaSelecionada] =
    useState("todas");
  /* Em nome de quem está o documento (22/12/2026, migração 0051). */
  const [documento, setDocumento] = useState("todos");
  const [pagina, setPagina] = useState(1);
  /* Capas (grade com foto, estilo Epic) ou lista. A escolha fica
     guardada neste navegador. */
  const [modo, setModo] = useState<"capas" | "lista">("capas");
  useEffect(() => {
    if (localStorage.getItem("estoque-modo") === "lista") setModo("lista");
  }, []);
  function trocarModo(novo: "capas" | "lista") {
    setModo(novo);
    localStorage.setItem("estoque-modo", novo);
  }

  const [motoAbertaId, setMotoAbertaId] =
    useState<string | null>(null);

  const [motoEditandoId, setMotoEditandoId] =
    useState<string | null>(null);

  const [salvandoItensId, setSalvandoItensId] =
    useState<string | null>(null);

  const [mensagemItens, setMensagemItens] =
    useState("");

  const [erroItens, setErroItens] =
    useState("");

  const [itensEdicao, setItensEdicao] =
    useState({
      possui_manual: false,
      possui_chave_reserva: false,
      unico_dono: false,
    });

  function alternarDetalhesMoto(moto: Moto) {
    const id = String(moto.id);

    setMensagemItens("");
    setErroItens("");

    if (motoAbertaId === id) {
      setMotoAbertaId(null);
      setMotoEditandoId(null);
      return;
    }

    setMotoAbertaId(id);
    setMotoEditandoId(null);
  }

  function iniciarEdicaoItens(moto: Moto) {
    const id = String(moto.id);

    setMotoAbertaId(id);
    setMotoEditandoId(id);
    setMensagemItens("");
    setErroItens("");

    setItensEdicao({
      possui_manual: Boolean(
        moto.possui_manual
      ),
      possui_chave_reserva: Boolean(
        moto.possui_chave_reserva
      ),
      unico_dono: Boolean(
        moto.unico_dono
      ),
    });
  }

  function cancelarEdicaoItens() {
    setMotoEditandoId(null);
    setMensagemItens("");
    setErroItens("");
  }

  async function salvarItensMoto(
    moto: Moto
  ) {
    const id = String(moto.id);

    setSalvandoItensId(id);
    setMensagemItens("");
    setErroItens("");

    const { error } = await supabase
      .from("motorcycles")
      .update({
        possui_manual:
          itensEdicao.possui_manual,
        possui_chave_reserva:
          itensEdicao.possui_chave_reserva,
        unico_dono:
          itensEdicao.unico_dono,
      })
      .eq("id", moto.id);

    if (error) {
      console.error(error);
      setErroItens(
        "Não foi possível salvar essas informações."
      );
      setSalvandoItensId(null);
      return;
    }

    setMotos((atuais) =>
      atuais.map((item) =>
        String(item.id) === id
          ? {
              ...item,
              possui_manual:
                itensEdicao.possui_manual,
              possui_chave_reserva:
                itensEdicao.possui_chave_reserva,
              unico_dono:
                itensEdicao.unico_dono,
            }
          : item
      )
    );

    setMotoEditandoId(null);
    setSalvandoItensId(null);
    setMensagemItens(
      "Informações atualizadas com sucesso."
    );
  }

  /*
   * A moto entra ou sai da capa do site.
   *
   * O botao vive aqui, na lista, e nao so na ficha: trocar a
   * vitrine e coisa de fazer toda semana, e abrir moto por moto
   * para isso fazia ninguem trocar.
   *
   * A tela muda na hora e o banco depois. Se o banco recusar, a
   * tela volta atras - melhor desfazer do que mostrar uma capa
   * que nao existe.
   */
  const [salvandoCapaId, setSalvandoCapaId] = useState<string | null>(null);

  async function alternarCapa(moto: Moto) {
    const id = String(moto.id);
    const novo = !moto.na_capa;

    setSalvandoCapaId(id);
    setMotos((atuais) =>
      atuais.map((item) =>
        String(item.id) === id ? { ...item, na_capa: novo } : item
      )
    );

    const { error } = await supabase
      .from("motorcycles")
      .update({ na_capa: novo })
      .eq("id", moto.id);

    setSalvandoCapaId(null);

    if (error) {
      console.error(error);
      setMotos((atuais) =>
        atuais.map((item) =>
          String(item.id) === id ? { ...item, na_capa: !novo } : item
        )
      );
      setErro("Nao foi possivel mudar a capa do site.");
    }
  }

  async function carregarEstoque() {
    setCarregando(true);
    setErro("");

    const { data, error } = await supabase
      .from("motorcycles")
      .select(
        [
          "id",
          "codigo",
          "marca",
          "modelo",
          "versao",
          "ano_fabricacao",
          "ano_modelo",
          "cor",
          "placa",
          "quilometragem",
          "cilindrada",
          "preco_anunciado",
          "valor_compra",
          "status",
          "data_entrada",
          "tipo_entrada",
          "possui_manual",
          "possui_chave_reserva",
          "unico_dono",
          "na_capa",
          "fipe_valor",
        ].join(",")
      )
      .order("data_entrada", {
        ascending: false,
        nullsFirst: false,
      });

    if (error) {
      console.error(error);
      setErro("Não foi possível carregar o estoque.");
      setMotos([]);
      setCarregando(false);
      return;
    }

    setMotos((data || []) as unknown as Moto[]);
    setCarregando(false);

    /* Em nome de quem está o documento (migração 0051). Consulta à
       parte: se a coluna ainda não existir, o estoque carrega igual. */
    const { data: docs, error: erroDocs } = await supabase
      .from("motorcycles")
      .select("id,documento_na_loja");

    if (!erroDocs && docs) {
      const porId = new Map(
        (docs as { id: string | number; documento_na_loja: boolean | null }[]).map(
          (d) => [String(d.id), d.documento_na_loja]
        )
      );
      setMotos((atuais) =>
        atuais.map((m) => ({ ...m, documento_na_loja: porId.get(String(m.id)) ?? null }))
      );
    }
  }

  useEffect(() => {
    carregarEstoque();
    carregarVendasPorMes();

    /*
     * FIPE do mês (21/12/2026): o servidor confere no site
     * oficial e atualiza as motos que ficaram com o valor de um
     * mês anterior. Se mudou alguma, a lista recarrega.
     */
    fetch("/api/fipe/atualizar", { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((r) => {
        if (r && r.atualizadas > 0) carregarEstoque();
      })
      .catch(() => {});
  }, []);

  async function carregarVendasPorMes() {
    const agora = new Date();

    /* Seis meses, contando o atual. */
    const meses = Array.from(
      { length: 6 },
      (_, indice) => {
        const data = new Date(
          agora.getFullYear(),
          agora.getMonth() - indice,
          1
        );

        const chave = `${data.getFullYear()}-${String(
          data.getMonth() + 1
        ).padStart(2, "0")}`;

        return {
          chave,
          rotulo: `${
            NOMES_MESES[data.getMonth()]
          } de ${data.getFullYear()}`,
        };
      }
    );

    const inicio = `${
      meses[meses.length - 1].chave
    }-01`;

    const { data, error } = await supabase
      .from("sales")
      .select("data_venda")
      .eq("status", "ativa")
      .gte("data_venda", inicio);

    if (error) {
      console.error(error);
      return;
    }

    setVendasPorMes(
      meses.map((mes) => ({
        rotulo: mes.rotulo,
        quantidade: (data || []).filter(
          (venda: any) =>
            String(venda.data_venda).slice(0, 7) ===
            mes.chave
        ).length,
      }))
    );
  }

  const marcas = useMemo(() => {
    const valores = new Set<string>();
    for (const moto of motos) {
      const valor = String(moto.marca || "").trim();
      if (valor) valores.add(valor);
    }
    return Array.from(valores).sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
  }, [motos]);

  const anos = useMemo(() => {
    const valores = new Set<string>();
    for (const moto of motos) {
      const valor = String(
        moto.ano_modelo || moto.ano_fabricacao || ""
      ).trim();
      if (valor) valores.add(valor);
    }
    return Array.from(valores).sort(
      (a, b) => Number(b) - Number(a)
    );
  }, [motos]);

  const motosBaseFiltradas = useMemo(() => {
    const termos = normalizarTexto(busca)
      .split(/\s+/)
      .filter(Boolean);

    return motos.filter((moto) => {
      const texto = normalizarTexto(
        [
          moto.codigo,
          moto.marca,
          moto.modelo,
          moto.versao,
          moto.cor,
          moto.placa,
          moto.cilindrada,
          moto.ano_fabricacao,
          moto.ano_modelo,
        ]
          .filter(Boolean)
          .join(" ")
      );

      const passouBusca =
        termos.length === 0 ||
        termos.every((termo) => texto.includes(termo));

      const passouStatus =
        status === "todos" ||
        normalizarTexto(moto.status) === status;

      const passouMarca =
        marca === "todas" ||
        normalizarTexto(moto.marca) === normalizarTexto(marca);

      const anoMoto = String(
        moto.ano_modelo || moto.ano_fabricacao || ""
      );
      const passouAno = ano === "todos" || anoMoto === ano;

      return passouBusca && passouStatus && passouMarca && passouAno;
    });
  }, [motos, busca, status, marca, ano]);

  const estoquePorCilindrada = useMemo(() => {
    const contagem = new Map<number, number>();
    let semInformada = 0;

    for (const moto of motosBaseFiltradas) {
      const cc = Number(moto.cilindrada || 0);

      if (!Number.isFinite(cc) || cc <= 0) {
        semInformada += 1;
        continue;
      }

      const cilindrada = Math.round(cc);

      contagem.set(
        cilindrada,
        (contagem.get(cilindrada) || 0) + 1
      );
    }

    const itens = Array.from(contagem.entries())
      .map(([cilindrada, quantidade]) => ({
        cilindrada,
        quantidade,
      }))
      .sort((a, b) => a.cilindrada - b.cilindrada);

    return {
      itens,
      semInformada,
      total: motosBaseFiltradas.length,
    };
  }, [motosBaseFiltradas]);

  /*
   * A lista traz o estoque inteiro, entao a contagem sai
   * daqui mesmo, sem ir ao banco de novo. Ela e do estoque
   * todo, nao da selecao filtrada.
   *
   * "Total em estoque" soma disponivel, reservada e em
   * manutencao - tudo que a loja tem hoje, sem as vendidas.
   */
  const situacoes = useMemo(() => {
    const contagem = {
      disponivel: 0,
      reservada: 0,
      manutencao: 0,
      vendida: 0,
    };

    motos.forEach((moto) => {
      const situacao = normalizarTexto(moto.status);

      if (situacao in contagem) {
        contagem[situacao as keyof typeof contagem] += 1;
      }
    });

    return {
      ...contagem,
      noPatio:
        contagem.disponivel +
        contagem.reservada +
        contagem.manutencao,
    };
  }, [motos]);

  /*
   * Quanto a loja tem de moto parada hoje.
   *
   * Dois números, porque são duas perguntas diferentes e
   * misturá-las engana:
   *
   *   - PAGO é o que saiu do caixa. É o dinheiro que está
   *     preso no pátio, e o que vale como bem.
   *   - ANUNCIADO é o que se espera receber. Só vira dinheiro
   *     quando vender, e pelo preço que o cliente aceitar.
   *
   * "Na loja" é o mesmo critério do card "Total em estoque":
   * disponível, reservada e em manutenção. Moto vendida sai da
   * conta - o dinheiro dela já entrou.
   *
   * Arquivada vai à parte, e não somada. O sistema não diz se
   * moto arquivada ainda está no pátio ou se apenas saiu de
   * circulação, e essa diferença muda o número - então ela
   * aparece separada, para quem sabe a resposta decidir.
   */
  const bens = useMemo(() => {
    const vazio = { pago: 0, anunciado: 0, motos: 0 };

    const conta = {
      patio: { ...vazio },
      arquivadas: { ...vazio },
    };

    motos.forEach((moto) => {
      const situacao = normalizarTexto(moto.status);

      const onde =
        situacao === "disponivel" ||
        situacao === "reservada" ||
        situacao === "manutencao"
          ? conta.patio
          : situacao === "arquivada"
            ? conta.arquivadas
            : null;

      if (!onde) return;

      onde.motos += 1;
      onde.pago += Number(moto.valor_compra || 0);
      onde.anunciado += Number(moto.preco_anunciado || 0);
    });

    /*
     * As motos sem valor de compra preenchido.
     *
     * Vão pelo nome, e não só contadas. Saber que "2 motos
     * estão sem valor" não resolve nada - quem vai preencher
     * precisa saber quais são, e o código é o que identifica a
     * moto na ficha.
     */
    const semValor = motos
      .filter((moto) => {
        const situacao = normalizarTexto(moto.status);

        return (
          (situacao === "disponivel" ||
            situacao === "reservada" ||
            situacao === "manutencao") &&
          !Number(moto.valor_compra || 0)
        );
      })
      .map((moto) => ({
        id: String(moto.id),
        nome:
          [moto.marca, moto.modelo, moto.versao]
            .filter(Boolean)
            .join(" ") || "Moto sem nome",
        codigo: moto.codigo || null,
      }));

    return { ...conta, semValor };
  }, [motos]);

  const motosFiltradas = useMemo(() => {
    const lista = motosBaseFiltradas.filter((moto) => {

      const cilindradaMoto = Number(moto.cilindrada || 0);
      const cilindradaValida =
        Number.isFinite(cilindradaMoto) && cilindradaMoto > 0;

      const passouCilindrada =
        cilindradaSelecionada === "todas" ||
        (cilindradaSelecionada === "sem-informar"
          ? !cilindradaValida
          : cilindradaValida &&
            Math.round(cilindradaMoto) ===
              Number(cilindradaSelecionada));

      const passouDocumento =
        documento === "todos" ||
        (documento === "loja" && moto.documento_na_loja === true) ||
        (documento === "antigo" && moto.documento_na_loja === false) ||
        (documento === "sem-marcar" &&
          (moto.documento_na_loja === null || moto.documento_na_loja === undefined));

      return passouCilindrada && passouDocumento;
    });

    /*
     * Sem data de entrada a moto vai para o fim nas duas
     * ordens: nao da para dizer ha quanto tempo ela esta ali.
     */
    const semData = ordem === "entrada-antiga" ? Infinity : -Infinity;

    const emDias = (moto: Moto) => {
      const dias = diasNoEstoque(moto.data_entrada);
      return dias === null ? semData : dias;
    };

    return [...lista].sort((a, b) =>
      ordem === "entrada-antiga"
        ? emDias(b) - emDias(a)
        : emDias(a) - emDias(b)
    );
  }, [motosBaseFiltradas, cilindradaSelecionada, documento, ordem]);

  /* Quantas motos do pátio estão no nome da loja (22/12/2026).
     Conta só o que ainda está na loja: vendida e arquivada ficam fora. */
  const documentos = useMemo(() => {
    const conta = { loja: 0, antigo: 0, semMarcar: 0, total: 0 };
    motos.forEach((moto) => {
      const situacao = normalizarTexto(moto.status);
      if (situacao !== "disponivel" && situacao !== "reservada" && situacao !== "manutencao") return;
      conta.total += 1;
      if (moto.documento_na_loja === true) conta.loja += 1;
      else if (moto.documento_na_loja === false) conta.antigo += 1;
      else conta.semMarcar += 1;
    });
    return conta;
  }, [motos]);

  const totalPaginas = Math.max(
    1,
    Math.ceil(motosFiltradas.length / ITENS_POR_PAGINA)
  );

  useEffect(() => {
    setPagina(1);
  }, [busca, status, marca, ano, cilindradaSelecionada, documento, ordem]);

  useEffect(() => {
    if (pagina > totalPaginas) setPagina(totalPaginas);
  }, [pagina, totalPaginas]);

  const inicio = (pagina - 1) * ITENS_POR_PAGINA;
  const fim = Math.min(
    inicio + ITENS_POR_PAGINA,
    motosFiltradas.length
  );
  const motosDaPagina = motosFiltradas.slice(inicio, fim);

  const temFiltros =
    busca.trim() !== "" ||
    status !== "disponivel" ||
    marca !== "todas" ||
    ano !== "todos" ||
    cilindradaSelecionada !== "todas" ||
    documento !== "todos";

  function limparFiltros() {
    setBusca("");
    setStatus("disponivel");
    setMarca("todas");
    setAno("todos");
    setCilindradaSelecionada("todas");
    setDocumento("todos");
    setOrdem("entrada-recente");
    setPagina(1);
  }

  return (
    <main className={`${visual.tela} min-h-screen bg-preto`}>
      <div className="mx-auto w-full max-w-[1720px] p-4 pb-6 md:p-6">
        {/* O cabeçalho no mesmo desenho do dashboard e de Vendas. */}
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4 pt-1">
          <div>
            <p className={visual.eyebrow}>Blackout Motos</p>
            <h1 className={`${visual.titulo} mt-1`}>Estoque</h1>
            <p className={`${visual.subtitulo} mt-2`}>
              Todas as motos da loja, com filtros e ações rápidas.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className={visual.segmento} role="group" aria-label="Como mostrar">
              {(["capas", "lista"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => trocarModo(item)}
                  aria-pressed={modo === item}
                  className={modo === item ? visual.segmentoAtivo : ""}
                >
                  {item === "capas" ? "Capas" : "Lista"}
                </button>
              ))}
            </div>

            <Link
              href="/admin/estoque/compartilhar"
              className={visual.botaoEscuro}
            >
              <Link2 size={17} />
              Compartilhar estoque
            </Link>

            {/* Só para consultar, sem sair do estoque. */}
            <ListaDoEstoqueNaTela
              motos={motos}
              className={visual.botaoEscuro}
            />

            {/*
              * Vai para a previa, e nao direto para o arquivo.
              *
              * La dentro estao os dois caminhos que a loja usa -
              * imprimir e baixar em Word - e da para conferir a
              * lista antes de gastar papel.
              */}
            <Link href="/documentos/estoque/lista" className={visual.botaoEscuro}>
              <FileDown size={17} />
              Lista do estoque
            </Link>

            <Link href="/motos/nova" className={visual.botaoOuro}>
              <Plus size={17} />
              Cadastrar moto
            </Link>
          </div>
        </header>

        {/* NÚMEROS DO ESTOQUE (do estoque todo, não da seleção) */}

        <section
          aria-label="Números do estoque"
          className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
        >
          {[
            {
              rotulo: "Total em estoque",
              valor: situacoes.noPatio,
              icone: <Warehouse size={22} />,
            },
            {
              rotulo: "Disponíveis",
              valor: situacoes.disponivel,
              icone: <CircleCheck size={22} />,
            },
            {
              rotulo: "Em manutenção",
              valor: situacoes.manutencao,
              icone: <Wrench size={22} />,
            },
            {
              rotulo: "Reservadas",
              valor: situacoes.reservada,
              icone: <Bookmark size={22} />,
            },
          ].map((cartao) => (
            <div key={cartao.rotulo} className={visual.cartao}>
              <span className={visual.cartaoIcone} aria-hidden="true">
                {cartao.icone}
              </span>

              <div className="min-w-0">
                <p className={visual.cartaoRotulo}>{cartao.rotulo}</p>
                <p className={visual.cartaoValor}>{cartao.valor}</p>
              </div>
            </div>
          ))}
        </section>

        <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-4">
          {/*
            * O valor do que está no pátio.
            *
            * O que a loja pagou vem em destaque: é o dinheiro
            * que está preso ali, e é o que responde "quanto eu
            * tenho de bens". O anunciado vem do lado, menor,
            * porque é expectativa - só vira dinheiro na venda,
            * e pelo preço que o cliente aceitar.
            */}
          <section className={visual.bloco}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={visual.cartaoRotulo}>
                  Valor em bens · {bens.patio.motos}{" "}
                  {bens.patio.motos === 1 ? "moto" : "motos"} na loja
                </p>

                <p className={`${visual.cartaoValor} ${visual.txtOuro}`}>
                  {formatarMoeda(bens.patio.pago)}
                </p>

                <p className={visual.cartaoExtra}>o que foi pago por elas</p>
              </div>

              <div className={visual.resumoItem}>
                <span className={visual.resumoRotulo}>Anunciado</span>
                <span className={`${visual.resumoValor} text-lg`}>
                  {formatarMoeda(bens.patio.anunciado)}
                </span>
                <span className={visual.txtSuave}>
                  se vender tudo pelo preço de hoje
                </span>
              </div>
            </div>

            {bens.semValor.length > 0 && (
              <div className="mt-4">
                <p className={visual.txtSuave}>
                  <strong className={visual.txtAlerta}>
                    {bens.semValor.length}
                  </strong>{" "}
                  {bens.semValor.length === 1
                    ? "moto está sem valor de compra preenchido e fica fora do total pago:"
                    : "motos estão sem valor de compra preenchido e ficam fora do total pago:"}
                </p>

                {/*
                  * Cada uma vira link para a ficha dela: quem
                  * lê isto quer preencher o que falta, e o
                  * caminho mais curto e daqui direto para la.
                  */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {bens.semValor.map((moto) => (
                    <Link
                      key={moto.id}
                      href={`/motos/${moto.id}`}
                      className={visual.chip}
                    >
                      {moto.codigo
                        ? `${moto.codigo} · ${moto.nome}`
                        : moto.nome}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {bens.arquivadas.motos > 0 && (
              <p className={`${visual.txtSuave} mt-3`}>
                Fora desta conta: {bens.arquivadas.motos}{" "}
                {bens.arquivadas.motos === 1
                  ? "moto arquivada"
                  : "motos arquivadas"}
                , somando {formatarMoeda(bens.arquivadas.pago)} pagos. Some
                no total só se elas ainda estiverem na loja.
              </p>
            )}
          </section>

          <section className={visual.bloco}>
            <h2 className={visual.blocoTitulo}>Motos vendidas por mês</h2>

            <div className="mt-2">
              {vendasPorMes.length === 0 ? (
                <p className={`${visual.txtSuave} py-2`}>Carregando…</p>
              ) : (
                vendasPorMes.map((mes) => (
                  <div key={mes.rotulo} className={visual.mesLinha}>
                    <span className={visual.txtCliente}>{mes.rotulo}</span>
                    <span className={visual.txtOuro}>{mes.quantidade}</span>
                  </div>
                ))
              )}
            </div>

            <p className={`${visual.txtSuave} mt-2`}>
              Vendidas desde o início: {situacoes.vendida}
            </p>
          </section>
        </div>

        <FaltamFotos motos={motos} className={`${visual.bloco} mb-4`} />

        <FaltaFipe motos={motos} className={`${visual.bloco} mb-4`} />

        <IpvaDoAno motos={motos} className={`${visual.bloco} mb-4`} />

        {/* DOCUMENTO: quantas estão no nome da loja; clicar filtra a lista */}

        <section className={`${visual.bloco} mb-4`}>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className={visual.blocoTitulo}>Documento das motos</h2>
              <p className={`${visual.txtSuave} mt-1`}>
                {documentos.total === 0
                  ? "Nenhuma moto no pátio."
                  : `${documentos.loja} de ${documentos.total} motos do pátio estão no nome da loja${
                      documentos.total > 0
                        ? ` (${Math.round((documentos.loja / documentos.total) * 100)}%)`
                        : ""
                    }. Clique para mostrar só aquelas motos.`}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { chave: "loja", nome: "No nome da loja", quantidade: documentos.loja },
              { chave: "antigo", nome: "No nome do antigo dono", quantidade: documentos.antigo },
              { chave: "sem-marcar", nome: "Não marcado", quantidade: documentos.semMarcar },
            ].map((item) => (
              <button
                key={item.chave}
                type="button"
                onClick={() =>
                  setDocumento((atual) => (atual === item.chave ? "todos" : item.chave))
                }
                aria-pressed={documento === item.chave}
                className={`${visual.chip} ${documento === item.chave ? visual.chipAtivo : ""}`}
              >
                {item.nome}
                <span className={visual.chipNumero}>{item.quantidade}</span>
              </button>
            ))}
          </div>
        </section>

        {/* CILINDRADA: clicar filtra a lista */}

        <section className={`${visual.bloco} mb-4`}>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className={visual.blocoTitulo}>Estoque por cilindrada</h2>
              <p className={`${visual.txtSuave} mt-1`}>
                Clique em uma cilindrada para mostrar somente aquelas motos.
                As quantidades acompanham os filtros da lista.
              </p>
            </div>

            <p className={visual.cartaoRotulo}>
              Total nesta seleção: {estoquePorCilindrada.total}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {estoquePorCilindrada.itens.length === 0 &&
            estoquePorCilindrada.semInformada === 0 ? (
              <p className={visual.txtSuave}>Nenhuma moto no estoque atual.</p>
            ) : (
              [
                {
                  chave: "todas",
                  nome: "Todas",
                  quantidade: estoquePorCilindrada.total,
                },
                ...estoquePorCilindrada.itens.map((item) => ({
                  chave: String(item.cilindrada),
                  nome: `${item.cilindrada}cc`,
                  quantidade: item.quantidade,
                })),
                ...(estoquePorCilindrada.semInformada > 0
                  ? [
                      {
                        chave: "sem-informar",
                        nome: "Sem informar",
                        quantidade: estoquePorCilindrada.semInformada,
                      },
                    ]
                  : []),
              ].map((item) => (
                <button
                  key={item.chave}
                  type="button"
                  onClick={() => setCilindradaSelecionada(item.chave)}
                  aria-pressed={cilindradaSelecionada === item.chave}
                  className={`${visual.chip} ${
                    cilindradaSelecionada === item.chave ? visual.chipAtivo : ""
                  }`}
                >
                  {item.nome}
                  <span className={visual.chipNumero}>{item.quantidade}</span>
                </button>
              ))
            )}
          </div>
        </section>

        {/* FILTROS: busca, status, marca, ano e ordem num lugar só */}

        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className={`${visual.busca} w-full min-w-[240px] flex-[2_1_280px]`}>
            <Search size={17} className={visual.buscaIcone} aria-hidden="true" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Procurar por marca, modelo, cor, placa, ano ou código..."
              aria-label="Procurar moto"
              className="h-11 w-full pl-10 pr-4 text-sm"
            />
          </div>

          {[
            {
              rotulo: "Status",
              icone: <CircleDot size={17} aria-hidden="true" />,
              valor: status,
              mudar: setStatus,
              opcoes: [
                ["todos", "Status: todos"],
                ["disponivel", "Disponível"],
                ["reservada", "Reservada"],
                ["manutencao", "Em manutenção"],
                ["vendida", "Vendida"],
                ["arquivada", "Arquivada"],
              ],
            },
            {
              rotulo: "Marca",
              icone: <Tag size={17} aria-hidden="true" />,
              valor: marca,
              mudar: setMarca,
              opcoes: [
                ["todas", "Marca: todas"],
                ...marcas.map((item) => [item, item]),
              ],
            },
            {
              rotulo: "Ano",
              icone: <CalendarDays size={17} aria-hidden="true" />,
              valor: ano,
              mudar: setAno,
              opcoes: [
                ["todos", "Ano: todos"],
                ...anos.map((item) => [item, item]),
              ],
            },
            {
              rotulo: "Documento",
              icone: <FileText size={17} aria-hidden="true" />,
              valor: documento,
              mudar: setDocumento,
              opcoes: [
                ["todos", "Documento: todos"],
                ["loja", "No nome da loja"],
                ["antigo", "No nome do antigo dono"],
                ["sem-marcar", "Documento não marcado"],
              ],
            },
            {
              rotulo: "Ordem",
              icone: <ArrowUpDown size={17} aria-hidden="true" />,
              valor: ordem,
              mudar: setOrdem,
              opcoes: [
                ["entrada-recente", "Entrada: mais recente"],
                ["entrada-antiga", "Entrada: mais tempo parada"],
              ],
            },
          ].map((seletor) => (
            <label
              key={seletor.rotulo}
              className={`${visual.seletor} w-full sm:w-auto`}
            >
              {seletor.icone}
              <span className="sr-only">{seletor.rotulo}</span>
              <select
                value={seletor.valor}
                onChange={(e) => seletor.mudar(e.target.value)}
                className={visual.campo}
              >
                {seletor.opcoes.map(([valor, nome]) => (
                  <option key={valor} value={valor}>
                    {nome}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className={visual.seletorSeta}
                aria-hidden="true"
              />
            </label>
          ))}

          <button
            type="button"
            onClick={limparFiltros}
            disabled={!temFiltros}
            className={visual.botaoEscuro}
          >
            {temFiltros ? <X size={17} /> : <SlidersHorizontal size={17} />}
            Limpar filtros
          </button>
        </div>

        {erro && (
          <p className={`${visual.bloco} ${visual.txtNegativo} mb-4`}>{erro}</p>
        )}

        {/* LISTA */}

        <div className={visual.lista}>
          {carregando ? (
            <p className={visual.vazio}>Carregando estoque...</p>
          ) : motosDaPagina.length === 0 ? (
            <p className={visual.vazio}>
              Nenhuma moto encontrada. Tente limpar ou alterar os filtros.
            </p>
          ) : modo === "capas" ? (
            <GradeDeCapas
              motos={motosDaPagina}
              aoMudarDocumento={(id, naLoja) =>
                setMotos((atuais) =>
                  atuais.map((m) =>
                    String(m.id) === id ? { ...m, documento_na_loja: naLoja } : m
                  )
                )
              }
            />
          ) : (
            <>
              {/* COMPUTADOR: tabela */}

              <div className={`${visual.rolagem} hidden lg:block`}>
                <table className={visual.tabela}>
                  <thead>
                    <tr>
                      <th className={visual.encolher}>Código</th>
                      <th>Moto</th>
                      <th className={`${visual.encolher} ${visual.colLarga}`}>
                        Ano
                      </th>
                      <th className={visual.encolher}>Placa</th>
                      <th className={`${visual.encolher} ${visual.colLarga}`}>
                        KM
                      </th>
                      <th className={visual.encolher}>Valor anunciado</th>
                      <th className={`${visual.encolher} ${visual.colLarga}`}>
                        Entrada (Santander)
                      </th>
                      <th className={visual.encolher}>Status</th>
                      <th className={visual.encolher}>Ações</th>
                    </tr>
                  </thead>

                  <tbody>
                    {motosDaPagina.map((moto) => {
                      const idMoto = String(moto.id);
                      const aberta = motoAbertaId === idMoto;
                      const dias = diasNoEstoque(moto.data_entrada);

                      return (
                        <Fragment key={idMoto}>
                          {/*
                            * Clicar na linha abre a ficha completa da moto
                            * (29/10/2026, a pedido da loja). Os detalhes
                            * abrem na seta ao lado do nome.
                            */}
                          <tr
                            onClick={(evento) => {
                              if (
                                (evento.target as HTMLElement).closest(
                                  "a, button, input, label"
                                )
                              )
                                return;

                              router.push(`/motos/${moto.id}`);
                            }}
                            className={`${visual.linha} ${
                              aberta ? visual.linhaAberta : ""
                            }`}
                            title="Clique para abrir a ficha da moto"
                          >
                            <td className={visual.encolher}>
                              <span className={`${visual.txtCodigo} block`}>
                                {moto.codigo || `#${moto.id}`}
                              </span>
                              <SeloEntrada tipo={moto.tipo_entrada} />
                            </td>

                            <td className={visual.itemCelula}>
                              <button
                                type="button"
                                onClick={() => alternarDetalhesMoto(moto)}
                                aria-expanded={aberta}
                                className="flex min-w-0 items-center gap-1.5 text-left"
                                title={aberta ? "Fechar detalhes" : "Ver detalhes"}
                              >
                                <span className={visual.txtItem}>
                                  {moto.modelo || "Sem modelo"}
                                  {moto.versao ? ` ${moto.versao}` : ""}
                                </span>
                                <ChevronDown
                                  size={16}
                                  className={`${visual.seta} ${
                                    aberta ? visual.setaAberta : ""
                                  }`}
                                />
                              </button>

                              <span className={`${visual.txtSuave} block`}>
                                {[
                                  moto.marca,
                                  moto.cor,
                                  moto.cilindrada ? `${moto.cilindrada}cc` : "",
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                                {/* No notebook Ano e KM não têm coluna:
                                    vêm aqui, na mesma linha. */}
                                <span className={visual.soEstreito}>
                                  {` · ${moto.ano_fabricacao || "—"}/${
                                    moto.ano_modelo || "—"
                                  } · ${formatarKm(moto.quilometragem)} km`}
                                </span>
                              </span>
                            </td>

                            <td className={`${visual.encolher} ${visual.colLarga}`}>
                              <span className={visual.txtData}>
                                {moto.ano_fabricacao || "—"}/
                                {moto.ano_modelo || "—"}
                              </span>
                            </td>

                            <td className={visual.encolher}>
                              <span className="inline-flex items-center gap-1.5">
                                <span className={visual.txtPlaca}>
                                  {moto.placa || "—"}
                                </span>
                                {moto.placa && (
                                  <CopiarValor
                                    valor={moto.placa}
                                    titulo="Copiar placa (pra simulação)"
                                  />
                                )}
                                {moto.documento_na_loja === false && (
                                  <span
                                    className={visual.txtOuro}
                                    title="Documento ainda no nome do antigo proprietário"
                                  >
                                    · antigo dono
                                  </span>
                                )}
                              </span>
                            </td>

                            <td className={`${visual.encolher} ${visual.colLarga}`}>
                              <span className={visual.txtData}>
                                {formatarKm(moto.quilometragem)}
                              </span>
                            </td>

                            <td className={visual.encolher}>
                              <span className={visual.txtOuro}>
                                {formatarMoeda(Number(moto.preco_anunciado || 0))}
                              </span>
                            </td>

                            <td className={`${visual.encolher} ${visual.colLarga}`}>
                              <TextoSantander moto={moto} />
                            </td>

                            <td className={visual.encolher}>
                              <SeloStatus status={moto.status} />
                              {dias !== null && (
                                <span className={`${visual.txtSuave} mt-1 block`}>
                                  {dias} {dias === 1 ? "dia" : "dias"}
                                </span>
                              )}
                            </td>

                            <td className={visual.encolher}>
                              <BotoesDaMoto
                                moto={moto}
                                salvandoCapa={salvandoCapaId === idMoto}
                                aoAlternarCapa={() => alternarCapa(moto)}
                              />
                            </td>
                          </tr>

                          {aberta && (
                            <tr className={visual.detalhesLinha}>
                              <td colSpan={9} className="!px-5 !py-4">
                                <DetalhesDaMoto
                                  moto={moto}
                                  editando={motoEditandoId === idMoto}
                                  salvando={salvandoItensId === idMoto}
                                  itensEdicao={itensEdicao}
                                  aoMudarItem={(campo, valor) =>
                                    setItensEdicao((atual) => ({
                                      ...atual,
                                      [campo]: valor,
                                    }))
                                  }
                                  aoEditar={() => iniciarEdicaoItens(moto)}
                                  aoSalvar={() => salvarItensMoto(moto)}
                                  aoCancelar={cancelarEdicaoItens}
                                  mensagem={mensagemItens}
                                  erro={erroItens}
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

              {/* CELULAR E TABLET: cartões */}

              <div className="lg:hidden">
                {motosDaPagina.map((moto) => {
                  const idMoto = String(moto.id);
                  const aberta = motoAbertaId === idMoto;
                  const dias = diasNoEstoque(moto.data_entrada);

                  return (
                    <article
                      key={idMoto}
                      className={`${visual.cartaoVenda} ${
                        aberta ? visual.cartaoVendaAberto : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <SeloStatus status={moto.status} />
                          <span className={visual.txtCodigo}>
                            {moto.codigo || `#${moto.id}`}
                          </span>
                          <SeloEntrada tipo={moto.tipo_entrada} />
                        </div>

                        <span className={visual.txtOuro}>
                          {formatarMoeda(Number(moto.preco_anunciado || 0))}
                        </span>
                      </div>

                      <Link
                        href={`/motos/${moto.id}`}
                        className={`${visual.txtItem} mt-2 block text-[15px]`}
                      >
                        {moto.modelo || "Sem modelo"}
                        {moto.versao ? ` ${moto.versao}` : ""}
                      </Link>

                      <p className={`${visual.txtSuave} mt-0.5`}>
                        {[
                          moto.marca,
                          `${moto.ano_fabricacao || "—"}/${moto.ano_modelo || "—"}`,
                          moto.cor,
                          `${formatarKm(moto.quilometragem)} km`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={visual.txtPlaca}>
                            {moto.placa || "Sem placa"}
                          </span>
                          {moto.placa && (
                            <CopiarValor
                              valor={moto.placa}
                              titulo="Copiar placa (pra simulação)"
                            />
                          )}
                          {moto.documento_na_loja === false && (
                            <span
                              className={visual.txtOuro}
                              title="Documento ainda no nome do antigo proprietário"
                            >
                              · antigo dono
                            </span>
                          )}
                        </span>

                        {dias !== null && (
                          <span className={visual.txtSuave}>
                            {dias} {dias === 1 ? "dia" : "dias"} no estoque
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => alternarDetalhesMoto(moto)}
                          aria-expanded={aberta}
                          className={visual.abrir}
                        >
                          {aberta ? "Fechar detalhes" : "Ver detalhes"}
                          <ChevronDown
                            size={16}
                            className={`${visual.seta} ${
                              aberta ? visual.setaAberta : ""
                            }`}
                          />
                        </button>

                        <BotoesDaMoto
                          moto={moto}
                          salvandoCapa={salvandoCapaId === idMoto}
                          aoAlternarCapa={() => alternarCapa(moto)}
                        />
                      </div>

                      {aberta && (
                        <div className="mt-3">
                          <DetalhesDaMoto
                            moto={moto}
                            editando={motoEditandoId === idMoto}
                            salvando={salvandoItensId === idMoto}
                            itensEdicao={itensEdicao}
                            aoMudarItem={(campo, valor) =>
                              setItensEdicao((atual) => ({
                                ...atual,
                                [campo]: valor,
                              }))
                            }
                            aoEditar={() => iniciarEdicaoItens(moto)}
                            aoSalvar={() => salvarItensMoto(moto)}
                            aoCancelar={cancelarEdicaoItens}
                            mensagem={mensagemItens}
                            erro={erroItens}
                          />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </>
          )}

          {/* RODAPÉ: contagem e páginas */}

          <div
            className={`${visual.rodape} flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between`}
          >
            <span>
              {motosFiltradas.length === 0
                ? "Nenhuma moto para exibir"
                : `Mostrando ${inicio + 1} a ${fim} de ${motosFiltradas.length} ${
                    motosFiltradas.length === 1 ? "moto" : "motos"
                  } · ${ITENS_POR_PAGINA} por página`}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPagina((atual) => Math.max(1, atual - 1))}
                disabled={pagina <= 1}
                className={visual.pagina}
                aria-label="Página anterior"
              >
                <ChevronLeft size={17} />
              </button>

              {paginasVisiveis(pagina, totalPaginas).map((item, index) =>
                item === "..." ? (
                  <span key={`reticencias-${index}`} className={visual.txtSuave}>
                    ...
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPagina(item)}
                    aria-current={pagina === item ? "page" : undefined}
                    className={`${visual.pagina} ${
                      pagina === item ? visual.paginaAtiva : ""
                    }`}
                  >
                    {item}
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() =>
                  setPagina((atual) => Math.min(totalPaginas, atual + 1))
                }
                disabled={pagina >= totalPaginas}
                className={visual.pagina}
                aria-label="Próxima página"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
