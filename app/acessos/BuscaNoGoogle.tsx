import { Suspense } from "react";
import {
  CheckCircle2,
  FileText,
  ListChecks,
  MousePointerClick,
  Search,
  Smartphone,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  buscaNoGoogle,
  DIAS_PARA_CONCLUIR,
  MUDANCA,
  paginasNoGoogle,
  type BuscaNoGoogle as DadosDaBusca,
  type GrupoDeBusca,
  type LinhaDaBusca,
  type NumerosDaBusca,
} from "@/lib/dados/google-busca";
import Dobravel from "@/components/Dobravel";
import ConferirAgora from "./ConferirAgora";
import GraficoVisitas from "@/components/GraficoVisitas";
import { Detalhe, Linha, numero } from "./AcessosDoSite";
import styles from "@/app/dashboard/dashboard.module.css";

/*
 * Como a loja aparece na busca do Google.
 *
 * Fica logo abaixo dos acessos porque é o passo anterior deles:
 * antes de entrar no site, a pessoa viu (ou não) a loja na
 * busca. Aparece muito e ninguém clica é título ou preço que não
 * chama; não aparece é página que o Google ainda não mostra.
 */

function umaCasa(valor: number) {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function dia(iso: string) {
  const [, mes, data] = iso.split("-");
  return `${data}/${mes}`;
}

const PAGINAS: Record<string, string> = {
  "/": "Página inicial",
  "/estoque": "Estoque completo",
  "/encontre-sua-moto": "Encontre sua moto",
  "/financiamento": "Financiamento",
  "/compramos-sua-moto": "Compramos sua moto",
  "/sobre": "Sobre nós",
  "/contato": "Contato",
  "/regiao": "Região",
  "/privacidade": "Privacidade",
  "/termos": "Termos de uso",
};

/* "/estoque/honda-cg-160-start-2026" -> "Honda CG 160 Start 2026" */
function nomeDaPagina(endereco: string) {
  let caminho = endereco;
  try {
    caminho = decodeURIComponent(new URL(endereco).pathname);
  } catch {
    /* Endereço estranho aparece como veio. */
  }

  if (PAGINAS[caminho]) return PAGINAS[caminho];

  const [, grupo, slug] = caminho.split("/");
  if (!slug) return caminho;

  const nome = slug
    /* O código que separa duas motos iguais no endereço. */
    .replace(/-(?=[0-9a-f]*[a-f])(?=[0-9a-f]*\d)[0-9a-f]{6}$/, "")
    .split("-")
    .map((parte) =>
      parte.length <= 3 || /\d/.test(parte)
        ? /^\d+cc$/.test(parte)
          ? parte
          : parte.toUpperCase()
        : parte[0].toUpperCase() + parte.slice(1)
    )
    .join(" ");

  return grupo === "seminovas" ? `Seminovas: ${nome}` : nome;
}

const APARELHOS: Record<string, string> = {
  MOBILE: "Celular",
  DESKTOP: "Computador",
  TABLET: "Tablet",
};

function Periodo({
  titulo,
  dados,
}: {
  titulo: string;
  dados: NumerosDaBusca;
}) {
  return (
    <div className={styles.miniCard}>
      <div className="flex items-center gap-3">
        <div className={styles.icon3d}>
          <MousePointerClick size={20} />
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
            {titulo}
          </p>

          <p className="mt-0.5 text-2xl font-black leading-none text-black">
            {numero(dados.cliques)}
          </p>

          <p className="mt-1 text-[11px] font-bold text-black/45">
            {dados.cliques === 1 ? "clique" : "cliques"} no Google
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
        <Detalhe rotulo="Apareceu na busca" valor={dados.aparicoes} />

        <Detalhe
          rotulo="De cada 100, clicaram"
          valor={
            dados.aparicoes > 0
              ? umaCasa((dados.cliques / dados.aparicoes) * 100)
              : "—"
          }
        />

        <Detalhe
          rotulo="Posição média"
          valor={dados.aparicoes > 0 ? umaCasa(dados.posicao) : "—"}
        />
      </div>
    </div>
  );
}

function Lista({
  linhas,
  nome,
  vazio,
}: {
  linhas: LinhaDaBusca[];
  nome: (chave: string) => string;
  vazio: string;
}) {
  if (linhas.length === 0) {
    return (
      <p className="px-3 text-xs font-bold text-black/45">{vazio}</p>
    );
  }

  const maior = Math.max(...linhas.map((linha) => linha.cliques), 1);

  return (
    <div className="space-y-1">
      {linhas.map((linha) => (
        <Linha
          key={linha.chave}
          titulo={nome(linha.chave)}
          detalhe={`apareceu ${numero(linha.aparicoes)} ${
            linha.aparicoes === 1 ? "vez" : "vezes"
          } · posição ${umaCasa(linha.posicao)}`}
          valor={linha.cliques}
          parte={(linha.cliques / maior) * 100}
        />
      ))}
    </div>
  );
}

/* Diferença em %, ou nulo quando não há com o que comparar. */
function variacao(agora: number, antes: number) {
  return antes > 0 ? Math.round(((agora - antes) / antes) * 100) : null;
}

function Rumo({ valor }: { valor: number | null }) {
  if (valor === null || valor === 0) {
    return (
      <span className="text-[12px] font-black text-black/45">
        {valor === 0 ? "igual" : "sem comparação"}
      </span>
    );
  }

  const Icone = valor > 0 ? TrendingUp : TrendingDown;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[12px] font-black ${
        valor > 0 ? "text-emerald-400" : "text-red-400"
      }`}
    >
      <Icone size={13} />
      {Math.abs(valor)}% {valor > 0 ? "a mais" : "a menos"}
    </span>
  );
}

function somarDias(iso: string, quantos: number) {
  const data = new Date(`${iso}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + quantos);
  return data.toISOString().slice(0, 10);
}

/*
 * "Já deu diferença?" - a pergunta que a loja fazia toda semana.
 *
 * Compara a média por dia antes e depois da última mudança no
 * site. Antes de duas semanas a resposta é "ainda é cedo", mesmo
 * com número bonito: um dia bom não prova nada.
 */
function DeuDiferenca({ mudanca }: { mudanca: DadosDaBusca["mudanca"] }) {
  const { antes, depois } = mudanca;
  const cedo = depois.dias < DIAS_PARA_CONCLUIR;
  const apareceu = variacao(depois.aparicoes, antes.aparicoes);

  const resposta =
    depois.dias === 0 || antes.dias === 0
      ? "Ainda não há dias suficientes para comparar."
      : cedo
        ? `Ainda é cedo para concluir: ${
            depois.dias === 1 ? "passou 1 dia" : `passaram ${depois.dias} dias`
          }. A partir de ${dia(
            somarDias(MUDANCA.dia, DIAS_PARA_CONCLUIR)
          )} a comparação fica confiável.`
        : apareceu !== null && apareceu >= 10
          ? "Sim: a loja está aparecendo mais no Google."
          : apareceu !== null && apareceu <= -10
            ? "Não: a loja está aparecendo menos no Google."
            : "Por enquanto não: está praticamente igual.";

  return (
    <div className={`${styles.goldPanel} rounded-2xl p-5`}>
      <p className="text-[10px] font-black uppercase tracking-wider text-[#a97800]">
        Já deu diferença?
      </p>

      <p className="mt-1.5 text-[15px] font-bold leading-7 text-black">
        {resposta}
      </p>

      <p className="text-[12px] font-bold leading-5 text-black/45">
        Mudança de {dia(MUDANCA.dia)}: {MUDANCA.oque}.
      </p>

      {depois.dias > 0 && antes.dias > 0 && (
        <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
          {[
            { nome: "Aparições por dia", a: antes.aparicoes, d: depois.aparicoes },
            { nome: "Cliques por dia", a: antes.cliques, d: depois.cliques },
          ].map((item) => (
            <div key={item.nome}>
              <p className="text-[11px] font-bold text-black/45">{item.nome}</p>
              <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm font-bold text-black/45">
                  {umaCasa(item.a)} antes
                </span>
                <span className="text-xl font-black text-black">
                  {umaCasa(item.d)} agora
                </span>
                {!cedo && <Rumo valor={variacao(item.d, item.a)} />}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* Com menos que isto em cada semana, a posição pula sozinha. */
const MINIMO_PARA_COMPARAR = 10;

function Grupos({ grupos }: { grupos: GrupoDeBusca[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {grupos.map(({ nome, exemplo, agora, antes }) => {
        const compara =
          agora.aparicoes >= MINIMO_PARA_COMPARAR &&
          antes.aparicoes >= MINIMO_PARA_COMPARAR;
        /* Posição menor é melhor. */
        const ganho = antes.posicao - agora.posicao;

        return (
          <div key={nome} className={styles.miniCard}>
            <p className="text-[13px] font-black text-black">{nome}</p>
            <p className="text-[11px] font-bold text-black/45">
              ex.: {exemplo}
            </p>

            {agora.aparicoes === 0 ? (
              <p className="mt-3 text-[12px] font-bold text-black/45">
                Não apareceu nesta semana.
              </p>
            ) : (
              <>
                <p className="mt-3 text-2xl font-black leading-none text-black">
                  {umaCasa(agora.posicao)}
                </p>
                <p className="mt-1 text-[11px] font-bold text-black/45">
                  posição média ·{" "}
                  {agora.posicao <= 3.5
                    ? "entre os primeiros"
                    : agora.posicao <= 10
                      ? "1ª página"
                      : "depois da 1ª página"}
                </p>
              </>
            )}

            <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3">
              <Detalhe rotulo="Apareceu" valor={agora.aparicoes} />
              <Detalhe rotulo="Clicaram" valor={agora.cliques} />
              <Detalhe
                rotulo="Posição na semana anterior"
                valor={antes.aparicoes > 0 ? umaCasa(antes.posicao) : "—"}
              />
            </div>

            <p
              className={`mt-2 text-[11px] font-black ${
                compara && ganho >= 0.5
                  ? "text-emerald-400"
                  : compara && ganho <= -0.5
                    ? "text-red-400"
                    : "text-black/45"
              }`}
            >
              {!compara
                ? "Poucas buscas para comparar"
                : ganho >= 0.5
                  ? "Subiu de posição"
                  : ganho <= -0.5
                    ? "Caiu de posição"
                    : "Na mesma posição"}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function ListaDePaginas({
  titulo,
  enderecos,
}: {
  titulo: string;
  enderecos: string[];
}) {
  if (enderecos.length === 0) return null;

  return (
    <div>
      <p className="mb-1.5 text-[12px] font-black text-black">
        {titulo} ({enderecos.length})
      </p>
      <ul className="space-y-1">
        {enderecos.map((endereco) => (
          <li key={endereco} className="text-[12px] font-bold text-black/55">
            {nomeDaPagina(endereco)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Quantas páginas do site o Google já lista. */
async function PaginasListadas() {
  const paginas = await paginasNoGoogle();

  if (!paginas) {
    return (
      <div className={styles.miniCard}>
        <Aviso>
          Não deu para conferir as páginas no Google agora. Atualize a tela
          daqui a pouco.
        </Aviso>
      </div>
    );
  }

  const { total, dentro, conhecidas, desconhecidas, semResposta } = paginas;

  return (
    <div className={styles.miniCard}>
      <div className="flex items-center gap-3">
        <div className={styles.icon3d}>
          <CheckCircle2 size={20} />
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
            Páginas do site que o Google já mostra
          </p>
          <p className="mt-0.5 text-2xl font-black leading-none text-black">
            {numero(dentro)} de {numero(total)}
          </p>
          <p className="mt-1 text-[11px] font-bold text-black/45">
            em {dia(MUDANCA.dia)} eram {MUDANCA.paginasDentro} de{" "}
            {MUDANCA.paginasTotal}
          </p>
        </div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-[#e0b129]"
          style={{ width: `${(dentro / total) * 100}%` }}
        />
      </div>

      <p className="mt-3 text-[12px] font-bold leading-5 text-black/55">
        {paginas.ultimaLeitura && (
          <>
            O Google passou pelo site pela última vez em{" "}
            {new Date(paginas.ultimaLeitura).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            })}
            .{" "}
          </>
        )}
        {paginas.conferidoEm
          ? `Conferido em ${new Date(paginas.conferidoEm).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            })}; a conferência se renova sozinha uma vez por dia.`
          : "Esta conferência é feita uma vez por dia."}
        {semResposta > 0 && ` ${semResposta} não responderam desta vez.`}
      </p>

      <div className="mt-3">
        <ConferirAgora />
      </div>

      {conhecidas.length + desconhecidas.length > 0 && (
        <div className="mt-4">
          <Dobravel
            nome="google-paginas-fora"
            titulo="Páginas que faltam"
            detalhe={`— ${conhecidas.length + desconhecidas.length}`}
            icone={<ListChecks size={15} className="text-[#a97800]" />}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <ListaDePaginas
                titulo="O Google conhece, mas ainda não mostra"
                enderecos={conhecidas}
              />
              <ListaDePaginas
                titulo="O Google ainda não descobriu"
                enderecos={desconhecidas}
              />
            </div>
          </Dobravel>
        </div>
      )}
    </div>
  );
}

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.panel}>
      <div className="mb-4">
        <h2 className="text-lg font-black text-black">
          Busca do Google
        </h2>

        <p className="text-xs font-bold text-black/45">
          Como a loja aparece para quem pesquisa
        </p>
      </div>

      {children}
    </div>
  );
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm font-semibold leading-6 text-black/55">
      {children}
    </p>
  );
}

export function BuscaCarregando() {
  return (
    <Moldura>
      <Aviso>Consultando o Google...</Aviso>
    </Moldura>
  );
}

export default async function BuscaNoGoogle() {
  /* As visitas passam pelas regras do banco; este número vem de
     fora delas, então o login é conferido aqui também. */
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const resposta = await buscaNoGoogle();

  if (resposta.estado !== "ok") {
    return (
      <Moldura>
        <Aviso>
          {
            {
              "sem-chave":
                "Falta cadastrar o acesso do Google neste servidor.",
              "sem-dados":
                "O Google ainda não tem números para mostrar.",
              falhou:
                "O Google não respondeu agora. Atualize a página daqui a pouco; se continuar assim, pode ser preciso autorizar o acesso de novo.",
            }[resposta.estado]
          }
        </Aviso>
      </Moldura>
    );
  }

  const { dados } = resposta;

  return (
    <Moldura>
      <p className="mb-5 text-[11px] font-bold leading-5 text-black/40">
        Números fechados até{" "}
        <span className="text-black/60">{dia(dados.ate)}</span>: o
        Google entrega com dois ou três dias de atraso.{" "}
        <span className="text-black/60">Posição</span> é o lugar do
        site na lista de resultados — quanto mais perto de 1, melhor.
      </p>

      <div className="space-y-5">
        <DeuDiferenca mudanca={dados.mudanca} />

        <div className="grid gap-3 sm:grid-cols-3">
          <Periodo titulo="Últimos 7 dias" dados={dados.semana} />
          <Periodo titulo="Últimos 30 dias" dados={dados.mes} />

          <div className={styles.miniCard}>
            <div className="mb-3 flex items-center gap-2">
              <Smartphone size={15} className="text-[#a97800]" />
              <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
                Cliques por aparelho — 30 dias
              </p>
            </div>

            <div className="space-y-1.5">
              {dados.aparelhos.map((item) => (
                <Detalhe
                  key={item.chave}
                  rotulo={APARELHOS[item.chave] || item.chave}
                  valor={item.cliques}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] font-bold text-black/55">
          {dados.semanaAnterior ? (
            <>
              <span>Contra a semana anterior:</span>
              <span className="flex items-center gap-1.5">
                aparições{" "}
                <Rumo
                  valor={variacao(
                    dados.semana.aparicoes,
                    dados.semanaAnterior.aparicoes
                  )}
                />
                (eram {numero(dados.semanaAnterior.aparicoes)})
              </span>
              <span className="flex items-center gap-1.5">
                cliques{" "}
                <Rumo
                  valor={variacao(
                    dados.semana.cliques,
                    dados.semanaAnterior.cliques
                  )}
                />
                (eram {numero(dados.semanaAnterior.cliques)})
              </span>
            </>
          ) : (
            "Ainda sem uma semana anterior inteira para comparar."
          )}
        </div>

        <Dobravel
          nome="google-dias"
          titulo="Quantas vezes apareceu por dia"
          detalhe="— 30 dias"
          padrao
          icone={<TrendingUp size={15} className="text-[#a97800]" />}
        >
          <GraficoVisitas
            nomeDaBarra="Apareceu na busca"
            dados={dados.dias.map((d) => ({
              rotulo: dia(d.dia),
              visitas: d.aparicoes,
              cliques: d.cliques,
              parcial: d.parcial,
            }))}
          />
          <p className="mt-2 px-3 text-[11px] font-bold leading-5 text-black/40">
            Barra mais apagada é dia que o Google ainda está somando e pode
            subir.
          </p>
        </Dobravel>

        <div>
          <div className="mb-3 flex items-center gap-2">
            <Target size={15} className="text-[#a97800]" />
            <h3 className="text-sm font-black text-black">
              Em que lugar a loja aparece
            </h3>
            <span className="text-[11px] font-bold text-black/45">
              — 7 dias
            </span>
          </div>
          <Grupos grupos={dados.grupos} />
        </div>

        <Suspense
          fallback={
            <div className={styles.miniCard}>
              <Aviso>
                Conferindo página por página no Google. A primeira vez do dia
                leva alguns segundos...
              </Aviso>
            </div>
          }
        >
          <PaginasListadas />
        </Suspense>

        <p className="text-[11px] font-bold leading-5 text-black/40">
          Nas listas, o número da direita é quantas vezes{" "}
          <span className="text-black/60">clicaram</span>.{" "}
          <span className="text-black/60">Apareceu</span> é quantas
          vezes a loja foi mostrada na busca, com ou sem clique. A
          barra compara com o primeiro da lista.
        </p>

        <div className="grid gap-5 lg:grid-cols-2">
          <Dobravel
            nome="google-pesquisas"
            titulo="O que pesquisaram"
            detalhe="— cliques em 30 dias"
            padrao
            icone={<Search size={15} className="text-[#a97800]" />}
          >
            <Lista
              linhas={dados.pesquisas}
              nome={(chave) => chave}
              vazio="O Google ainda não mostrou nenhuma pesquisa."
            />

            <p className="mt-2 px-3 text-[11px] font-bold leading-5 text-black/40">
              O Google esconde pesquisas feitas por pouca gente, por
              isso a soma daqui é menor que o total.
            </p>
          </Dobravel>

          <Dobravel
            nome="google-paginas"
            titulo="Páginas que aparecem"
            detalhe="— cliques em 30 dias"
            padrao
            icone={<FileText size={15} className="text-[#a97800]" />}
          >
            <Lista
              linhas={dados.paginas}
              nome={nomeDaPagina}
              vazio="Nenhuma página apareceu na busca ainda."
            />
          </Dobravel>
        </div>
      </div>
    </Moldura>
  );
}
