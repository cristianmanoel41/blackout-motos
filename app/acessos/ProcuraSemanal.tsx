import { CalendarRange, Minus, TrendingDown, TrendingUp } from "lucide-react";
import GraficoVisitas from "@/components/GraficoVisitas";
import type { RumoSemanal, Semana } from "@/lib/dados/visitas-site";
import styles from "@/app/dashboard/dashboard.module.css";

/*
 * A PROCURA SEMANA A SEMANA (pedido de 21/12/2026)
 *
 * "Para sabermos se a procura dos clientes está aumentando
 * semanalmente." Barras de segunda a domingo, das últimas 12
 * semanas, com as pessoas que entraram no site; o WhatsApp vai
 * no balão. A semana atual sai mais apagada, porque ainda não
 * acabou.
 *
 * Em cima, duas frases: a última semana fechada contra a
 * anterior, e as 4 últimas contra as 4 de antes. A primeira
 * mexe muito (feriado, chuva); a segunda é a que diz se a
 * procura está mesmo crescendo.
 *
 * As cores vêm de classe (text-emerald-400, text-black...): o
 * tema do painel pinta span com !important e estilo em linha
 * não vence.
 */

function Rumo({ variacao, texto }: { variacao: number | null; texto: string }) {
  if (variacao === null) return null;

  const igual = Math.abs(variacao) < 5;
  const Icone = igual ? Minus : variacao > 0 ? TrendingUp : TrendingDown;
  const cor = igual ? "text-black/55" : variacao > 0 ? "text-emerald-400" : "text-red-400";

  return (
    <span className={`flex items-center gap-1.5 text-[13px] font-black ${cor}`}>
      <Icone size={15} />
      {igual
        ? `estável ${texto}`
        : `${variacao > 0 ? "+" : ""}${variacao}% ${texto}`}
    </span>
  );
}

export default function ProcuraSemanal({
  semanas,
  rumo,
}: {
  semanas: Semana[];
  rumo: RumoSemanal;
}) {
  const pontos = semanas.map((s) => ({
    rotulo: s.rotulo,
    visitas: s.visitas,
    whatsapp: s.whatsapp,
    parcial: s.parcial,
  }));

  return (
    <section className={`${styles.panel} rounded-2xl p-5`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-black text-black">
            <CalendarRange size={17} className="text-[#a97800]" />
            Procura semana a semana
          </h3>
          <p className="mt-1 text-xs font-bold text-black/45">
            Pessoas que entraram no site, de segunda a domingo (a data é a segunda-feira de cada semana). Passe o mouse na barra para ver quantas chamaram no WhatsApp.
          </p>
        </div>
      </div>

      {rumo.variacao !== null || rumo.tendencia !== null ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className={`${styles.miniCard} rounded-xl p-4`}>
            <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
              Última semana fechada
            </p>
            <p className="mt-1 text-2xl font-black leading-none text-black">
              {rumo.ultima.toLocaleString("pt-BR")}{" "}
              <span className="text-sm font-bold text-black/45">pessoas</span>
            </p>
            <div className="mt-2">
              <Rumo
                variacao={rumo.variacao}
                texto={`que a semana anterior (${rumo.anterior.toLocaleString("pt-BR")})`}
              />
            </div>
          </div>

          <div className={`${styles.miniCard} rounded-xl p-4`}>
            <p className="text-[10px] font-black uppercase tracking-wider text-black/40">
              Média das últimas 4 semanas
            </p>
            <p className="mt-1 text-2xl font-black leading-none text-black">
              {rumo.mediaRecente.toLocaleString("pt-BR")}{" "}
              <span className="text-sm font-bold text-black/45">por semana</span>
            </p>
            <div className="mt-2">
              {rumo.tendencia !== null ? (
                <Rumo
                  variacao={rumo.tendencia}
                  texto={`que as 4 semanas antes (${rumo.mediaAntes.toLocaleString("pt-BR")} por semana)`}
                />
              ) : (
                <span className="text-[13px] font-bold text-black/45">
                  Ainda faltam semanas medidas para comparar
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-[13px] font-bold text-black/45">
          Ainda não há duas semanas inteiras medidas para comparar.
        </p>
      )}

      <div className="mt-5">
        <GraficoVisitas
          dados={pontos}
          cabem={12}
          avisoParcial="Semana em andamento"
        />
      </div>
    </section>
  );
}
