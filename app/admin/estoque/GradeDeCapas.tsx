"use client";

/*
 * ESTOQUE EM GRADE DE CAPAS (21/12/2026)
 *
 * A loja pediu o sistema "no estilo da Epic Games": capa grande
 * em pé, embaixo uma linha pequena cinza, o nome em negrito e o
 * preço com selo. No lugar do desconto da Epic vai o quanto a
 * moto está abaixo da FIPE, que é o argumento de venda da loja.
 *
 * A grade é só para olhar o pátio. Editar itens, capa do site e
 * Santander continua na lista (botão "Lista" no topo).
 *
 * As fotos vêm da mesma galeria da ficha (motorcycle_photos):
 * capa marcada, senão a primeira da ordem; vídeo nunca é capa.
 */

import Link from "next/link";
import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import imagemDaLoja from "@/lib/imagem-loader";
import { formatarMoeda } from "@/lib/formatadores/moeda";
import CopiarValor from "@/components/CopiarValor";
import estilo from "./grade.module.css";

const supabase = createClient();

export type MotoDaGrade = {
  id: string | number;
  codigo?: string | null;
  placa?: string | null;
  documento_na_loja?: boolean | null;
  marca?: string | null;
  modelo?: string | null;
  versao?: string | null;
  ano_fabricacao?: number | string | null;
  ano_modelo?: number | string | null;
  quilometragem?: number | string | null;
  preco_anunciado?: number | string | null;
  fipe_valor?: number | string | null;
  status?: string | null;
};

function ehVideo(foto: { arquivo_tipo?: string | null; arquivo_nome?: string | null; url?: string | null }) {
  return (
    (foto.arquivo_tipo || "").startsWith("video/") ||
    /\.(mp4|mov|webm)$/i.test(foto.arquivo_nome || foto.url || "")
  );
}

function situacao(status?: string | null) {
  const s = String(status || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (s === "reservada") return "Reservada";
  if (s === "manutencao") return "Em manutenção";
  if (s === "vendida") return "Vendida";
  if (s === "arquivada") return "Arquivada";
  return null;
}

function linhaDeCima(moto: MotoDaGrade) {
  const ano =
    moto.ano_fabricacao && moto.ano_modelo && String(moto.ano_fabricacao) !== String(moto.ano_modelo)
      ? `${moto.ano_fabricacao}/${moto.ano_modelo}`
      : String(moto.ano_modelo || moto.ano_fabricacao || "");
  const km = Number(moto.quilometragem);
  const partes = [ano, Number.isFinite(km) && moto.quilometragem !== null && moto.quilometragem !== "" ? `${km.toLocaleString("pt-BR")} km` : ""];
  return partes.filter(Boolean).join(" · ") || "Seminova";
}

export default function GradeDeCapas({
  motos,
  aoMudarDocumento,
}: {
  motos: MotoDaGrade[];
  /* Avisa o Estoque, para o filtro "Documento" acompanhar sem recarregar. */
  aoMudarDocumento?: (id: string, naLoja: boolean) => void;
}) {
  const [capas, setCapas] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState(true);
  /* Documento trocado aqui na grade, antes de o Estoque recarregar. */
  const [documentos, setDocumentos] = useState<Record<string, boolean>>({});
  const [salvandoDoc, setSalvandoDoc] = useState<string | null>(null);

  async function trocarDocumento(evento: React.MouseEvent, id: string, atual: boolean | null) {
    /* O cartão fica dentro do link da ficha: clicar nele não abre a ficha. */
    evento.preventDefault();
    evento.stopPropagation();
    if (salvandoDoc) return;

    const novo = atual !== true;
    const pergunta = novo
      ? "Marcar que o documento desta moto JÁ ESTÁ NO NOME DA LOJA?"
      : "Marcar que o documento desta moto ainda está no nome do ANTIGO PROPRIETÁRIO?";
    if (!window.confirm(pergunta)) return;

    setSalvandoDoc(id);
    const { error } = await supabase
      .from("motorcycles")
      .update({ documento_na_loja: novo })
      .eq("id", id);
    setSalvandoDoc(null);

    if (error) {
      console.error(error);
      window.alert("Não foi possível salvar. Se for a primeira vez, falta rodar a migração 0051 no Supabase.");
      return;
    }
    setDocumentos((d) => ({ ...d, [id]: novo }));
    aoMudarDocumento?.(id, novo);
  }
  const chave = motos.map((m) => String(m.id)).join(",");

  useEffect(() => {
    const ids = chave ? chave.split(",") : [];
    if (ids.length === 0) {
      setCarregando(false);
      return;
    }

    let ativo = true;
    setCarregando(true);

    supabase
      .from("motorcycle_photos")
      .select("motorcycle_id, url, principal, arquivo_tipo, arquivo_nome")
      .in("motorcycle_id", ids)
      .order("ordem", { ascending: true })
      .then(({ data, error }) => {
        if (!ativo) return;
        if (error) console.error(error);

        const achadas: Record<string, string> = {};
        const primeiras: Record<string, string> = {};

        (data || []).forEach((foto: any) => {
          if (!foto.url || ehVideo(foto)) return;
          const id = String(foto.motorcycle_id);
          if (foto.principal) achadas[id] = foto.url;
          if (!primeiras[id]) primeiras[id] = foto.url;
        });

        setCapas((atuais) => ({ ...atuais, ...primeiras, ...achadas }));
        setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [chave]);

  return (
    <div className={estilo.grade}>
      {motos.map((moto) => {
        const id = String(moto.id);
        const capa = capas[id];
        const preco = Number(moto.preco_anunciado || 0);
        const fipe = Number(moto.fipe_valor || 0);
        const abaixo = preco > 0 && fipe > 0 && preco < fipe ? Math.round((1 - preco / fipe) * 100) : 0;
        const nome =
          [moto.marca, moto.modelo, moto.versao].filter(Boolean).join(" ") || "Moto sem nome";
        const aviso = situacao(moto.status);
        const documento = id in documentos ? documentos[id] : (moto.documento_na_loja ?? null);

        return (
          <Link key={id} href={`/motos/${id}`} className={estilo.item}>
            <div className={estilo.capa}>
              {capa ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imagemDaLoja({ src: capa, width: 640, quality: 75 })}
                  alt={nome}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span className={estilo.semFoto}>
                  {!carregando && (
                    <>
                      <ImageOff size={28} aria-hidden="true" />
                      Sem foto
                    </>
                  )}
                </span>
              )}
              {aviso && <span className={estilo.situacao}>{aviso}</span>}
              {/* Em nome de quem está o documento (22/12/2026). Clique troca. */}
              <button
                type="button"
                onClick={(e) => trocarDocumento(e, id, documento)}
                disabled={salvandoDoc === id}
                className={`${estilo.documento} ${
                  documento === true ? estilo.docLoja : documento === false ? estilo.docAntigo : estilo.docSem
                }`}
                title="Clique para trocar quando a moto for transferida"
              >
                <span className={estilo.docRotulo}>Documento</span>
                <span className={estilo.docValor}>
                  {salvandoDoc === id
                    ? "Salvando..."
                    : documento === true
                      ? "Nome da loja"
                      : documento === false
                        ? "Antigo proprietário"
                        : "Não marcado"}
                </span>
              </button>

              {!(fipe > 0) && (
                <span className={estilo.semFipe} title="Abra a ficha e vincule à FIPE">
                  Sem FIPE
                </span>
              )}
            </div>

            <p className={estilo.tipo}>{linhaDeCima(moto)}</p>
            <p className={estilo.nome}>{nome}</p>

            {/* Placa com botão de copiar, pra colar na simulação do banco (pedido de 22/12/2026). */}
            <p className={estilo.placa}>
              <span className={estilo.placaTexto}>{moto.placa || "Sem placa"}</span>
              {moto.placa && <CopiarValor valor={moto.placa} titulo="Copiar placa (pra simulação)" />}
            </p>

            <p className={estilo.precos}>
              {abaixo > 0 && (
                <>
                  <span className={estilo.selo} title="Abaixo da tabela FIPE">
                    -{abaixo}% FIPE
                  </span>
                  <span className={estilo.riscado}>{formatarMoeda(fipe)}</span>
                </>
              )}
              <span className={estilo.preco}>
                {preco > 0 ? formatarMoeda(preco) : "Sem preço"}
              </span>
            </p>
          </Link>
        );
      })}
    </div>
  );
}
