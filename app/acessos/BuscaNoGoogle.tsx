import { FileText, MousePointerClick, Search, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  buscaNoGoogle,
  type LinhaDaBusca,
  type NumerosDaBusca,
} from "@/lib/dados/google-busca";
import Dobravel from "@/components/Dobravel";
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

        <p className="text-[13px] font-bold leading-6 text-black/55">
          {dados.semanaAnterior ? (
            <>
              Na semana anterior foram{" "}
              <strong className="text-black">
                {numero(dados.semanaAnterior.cliques)}{" "}
                {dados.semanaAnterior.cliques === 1
                  ? "clique"
                  : "cliques"}
              </strong>{" "}
              e{" "}
              <strong className="text-black">
                {numero(dados.semanaAnterior.aparicoes)} aparições
              </strong>
              .
            </>
          ) : (
            "Ainda sem uma semana anterior inteira para comparar."
          )}
        </p>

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
