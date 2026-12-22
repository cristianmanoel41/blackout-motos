import { CalendarDays, Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { Dia } from "@/lib/dados/visitas-site";
import styles from "@/app/dashboard/dashboard.module.css";
import estilo from "./diaadia.module.css";

/*
 * O SITE DIA A DIA (pedido de 22/12/2026)
 *
 * "Uma estatística onde registro os acessos ao site diariamente
 * para saber o desempenho de ontem, de hoje e dos dias seguintes."
 *
 * Os acessos já ficam gravados um por um (visitas_site); aqui só
 * se mostra a conta por dia, que o banco guarda para sempre.
 *
 * Em cima: hoje (até agora) contra ontem, e ontem contra o mesmo
 * dia da semana passada - segunda com segunda, porque domingo e
 * segunda nunca têm o mesmo movimento. Embaixo, a lista dos dias,
 * do mais novo para o mais velho.
 *
 * Cores sempre por classe (o tema pinta span com !important).
 */

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const SEMANA_LONGA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

function diaDaSemana(dia: string) {
  /* "aaaa-mm-dd" lido em UTC para o dia não escorregar pelo fuso. */
  return new Date(`${dia}T12:00:00Z`).getUTCDay();
}

function numero(valor: number) {
  return new Intl.NumberFormat("pt-BR").format(valor);
}

function variacao(atual: number, antes: number) {
  if (antes === 0) return null;
  return Math.round(((atual - antes) / antes) * 100);
}

function Diferenca({ atual, antes, texto }: { atual: number; antes: number; texto: string }) {
  const v = variacao(atual, antes);
  if (v === null) {
    return <span className="text-[12px] font-bold text-black/45">sem dado {texto}</span>;
  }
  const Icone = v === 0 ? Minus : v > 0 ? TrendingUp : TrendingDown;
  const cor = v === 0 ? "text-black/55" : v > 0 ? "text-emerald-400" : "text-red-400";
  return (
    <span className={`flex items-center gap-1 text-[12px] font-black ${cor}`}>
      <Icone size={14} />
      {v > 0 ? "+" : ""}
      {v}% {texto} ({numero(antes)})
    </span>
  );
}

function Cartao({
  titulo,
  dia,
  comparar,
  textoComparar,
  aviso,
}: {
  titulo: string;
  dia: Dia;
  comparar: Dia | null;
  textoComparar: string;
  aviso?: string;
}) {
  return (
    <div className={`${styles.miniCard} rounded-xl p-4`}>
      <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
        {titulo} · {SEMANA[diaDaSemana(dia.dia)]} {dia.rotulo}
      </p>
      <p className="mt-1 text-2xl font-black leading-none text-black">
        {numero(dia.visitas)}{" "}
        <span className="text-sm font-bold text-black/45">
          {dia.visitas === 1 ? "pessoa" : "pessoas"}
        </span>
      </p>
      <p className="mt-1 text-[12px] font-bold text-black/45">
        {numero(dia.telas)} telas abertas ·{" "}
        <span className="text-emerald-400">{numero(dia.whatsapp)} no WhatsApp</span>
      </p>
      {comparar && (
        <div className="mt-2">
          <Diferenca atual={dia.visitas} antes={comparar.visitas} texto={textoComparar} />
        </div>
      )}
      {aviso && <p className="mt-2 text-[11px] font-bold text-black/40">{aviso}</p>}
    </div>
  );
}

function Linha({ dia, anterior, maior }: { dia: Dia; anterior: Dia | null; maior: number }) {
  const largura = maior > 0 ? Math.max(2, Math.round((dia.visitas / maior) * 100)) : 0;
  const v = anterior ? variacao(dia.visitas, anterior.visitas) : null;
  const segunda = diaDaSemana(dia.dia) === 1; /* lista do mais novo pro mais velho: a linha da segunda fecha a semana */

  return (
    <div className={`${estilo.linha} ${segunda ? estilo.fimDeSemana : ""}`}>
      <span className={estilo.data}>
        {SEMANA[diaDaSemana(dia.dia)]} {dia.rotulo}
      </span>
      <span className={estilo.barra}>
        <span className={estilo.preenchido} style={{ width: `${largura}%` }} />
      </span>
      <span className={estilo.pessoas}>{numero(dia.visitas)}</span>
      <span className={estilo.telas}>{numero(dia.telas)}</span>
      <span className={estilo.whats}>{numero(dia.whatsapp)}</span>
      <span
        className={
          v === null || v === 0 ? estilo.neutro : v > 0 ? estilo.subiu : estilo.caiu
        }
      >
        {v === null ? "—" : `${v > 0 ? "+" : ""}${v}%`}
      </span>
    </div>
  );
}

function Cabecalho() {
  return (
    <div className={`${estilo.linha} ${estilo.cabecalho}`}>
      <span className={estilo.data}>Dia</span>
      <span className={estilo.barra} />
      <span className={estilo.pessoas}>Pessoas</span>
      <span className={estilo.telas}>Telas</span>
      <span className={estilo.whats}>WhatsApp</span>
      <span className={estilo.neutro}>x dia antes</span>
    </div>
  );
}

export default function DiaADia({ dias }: { dias: Dia[] }) {
  /* Os dias antes da medição começar vêm zerados: cortar o começo vazio. */
  const primeiro = dias.findIndex((d) => d.telas > 0 || d.visitas > 0 || d.whatsapp > 0);
  const medidos = primeiro === -1 ? [] : dias.slice(primeiro);
  if (medidos.length === 0) return null;

  const n = medidos.length;
  const hoje = medidos[n - 1];
  const ontem = n >= 2 ? medidos[n - 2] : null;
  const antesDeOntem = n >= 3 ? medidos[n - 3] : null;
  const ontemSemanaPassada = n >= 9 ? medidos[n - 9] : null;

  const ultimos30 = medidos.slice(-30);
  const melhor = ultimos30.reduce((a, b) => (b.visitas > a.visitas ? b : a), ultimos30[0]);
  const fechados30 = ultimos30.slice(0, -1);
  const media30 = fechados30.length
    ? Math.round(fechados30.reduce((s, d) => s + d.visitas, 0) / fechados30.length)
    : 0;

  const lista = [...medidos].reverse();
  const maior = Math.max(...medidos.map((d) => d.visitas), 1);
  const anteriorDe = (i: number) => lista[i + 1] || null;
  const visiveis = lista.slice(0, 14);
  const resto = lista.slice(14);

  return (
    <section className={`${styles.panel} rounded-2xl p-5`}>
      <div>
        <h3 className="flex items-center gap-2 text-base font-black text-black">
          <CalendarDays size={17} className="text-[#a97800]" />
          Dia a dia
        </h3>
        <p className="mt-1 text-xs font-bold text-black/45">
          Quantas pessoas entraram no site em cada dia. Fica tudo guardado: amanhã o dia de hoje aparece aqui como &quot;ontem&quot;, e assim por diante.
        </p>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Cartao
          titulo="Hoje"
          dia={hoje}
          comparar={ontem}
          textoComparar="que ontem inteiro"
          aviso="O dia ainda não acabou: o número sobe até a meia-noite."
        />
        {ontem && (
          <Cartao
            titulo="Ontem"
            dia={ontem}
            comparar={ontemSemanaPassada}
            textoComparar={`que a ${SEMANA_LONGA[diaDaSemana(ontem.dia)]} passada`}
          />
        )}
        <div className={`${styles.miniCard} rounded-xl p-4`}>
          <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
            Melhor dia dos últimos 30
          </p>
          <p className="mt-1 text-2xl font-black leading-none text-black">
            {numero(melhor.visitas)}{" "}
            <span className="text-sm font-bold text-black/45">pessoas</span>
          </p>
          <p className="mt-1 text-[12px] font-bold text-black/45">
            {SEMANA_LONGA[diaDaSemana(melhor.dia)]}, {melhor.rotulo}
          </p>
          <p className="mt-2 text-[12px] font-bold text-black/55">
            Média por dia: <span className="text-black">{numero(media30)} pessoas</span>
          </p>
        </div>
      </div>

      {antesDeOntem === null && (
        <p className="mt-3 text-[12px] font-bold text-black/40">
          Poucos dias medidos ainda; a comparação melhora com o tempo.
        </p>
      )}

      <div className={estilo.tabela}>
        <Cabecalho />
        {visiveis.map((d, i) => (
          <Linha key={d.dia} dia={d} anterior={anteriorDe(i)} maior={maior} />
        ))}
      </div>

      {resto.length > 0 && (
        <details className={estilo.mais}>
          <summary>Ver os {resto.length} dias anteriores</summary>
          <div className={estilo.tabela}>
            {resto.map((d, i) => (
              <Linha key={d.dia} dia={d} anterior={anteriorDe(i + 14)} maior={maior} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
