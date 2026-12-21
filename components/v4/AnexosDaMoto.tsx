"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Loader2, RotateCw, Video, X } from "lucide-react";
import { reduzirFotoParaLeitura } from "@/lib/documentos/reduzir-foto";

/*
 * AS FOTOS E OS VÍDEOS DA FICHA "COMPRAMOS SUA MOTO"
 *
 * Cada arquivo começa a subir assim que é escolhido: enquanto a
 * pessoa termina de preencher, o envio já anda. Vai direto do
 * celular para o balde fechado do Supabase - passando pela
 * Vercel, vídeo não cabe (o limite lá é 4,5 MB).
 *
 * O visitante só manda; quem vê é a loja, em "Motos oferecidas".
 * As regras estão em supabase/migrations/0049. Se o banco
 * recusar, a ficha segue funcionando sem anexo.
 *
 * XMLHttpRequest, e não fetch, porque só ele conta o andamento -
 * e vídeo no 4G sem barra parece travado.
 */

const MAXIMO = 15;
const MAXIMO_MB = 100;

const ENDERECO = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const CABECALHOS = { apikey: CHAVE, Authorization: `Bearer ${CHAVE}` };

/* Extensão -> tipo. O que não está aqui o balde recusa. */
const TIPOS: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  "3gp": "video/3gpp",
};

function extensaoDe(nome: string, tipo: string) {
  const peloTipo = Object.keys(TIPOS).find((e) => TIPOS[e] === tipo);
  if (peloTipo) return peloTipo;

  const peloNome = nome.split(".").pop()?.toLowerCase() || "";
  if (peloNome === "jpeg") return "jpg";
  if (peloNome === "m4v") return "mp4";
  return TIPOS[peloNome] ? peloNome : null;
}

type Item = {
  id: string;
  arquivo: File;
  video: boolean;
  previa: string;
  situacao: "enviando" | "pronto" | "erro";
  progresso: number;
  erro?: string;
  caminho?: string;
};

export type Anexos = ReturnType<typeof useAnexos>;

export function useAnexos() {
  const [itens, setItens] = useState<Item[]>([]);
  const [envio, setEnvio] = useState("");
  const [aviso, setAviso] = useState("");

  const envioAberto = useRef<Promise<string> | null>(null);
  const fila = useRef<Promise<void>>(Promise.resolve());
  const emCurso = useRef(new Map<string, XMLHttpRequest | null>());
  const previas = useRef(new Set<string>());

  useEffect(() => {
    const todas = previas.current;
    return () => todas.forEach((p) => URL.revokeObjectURL(p));
  }, []);

  const mudar = (id: string, m: Partial<Item>) =>
    setItens((atual) => atual.map((i) => (i.id === id ? { ...i, ...m } : i)));

  /* Uma pasta por visita, pedida só no primeiro arquivo. */
  function abrirEnvio() {
    envioAberto.current ??= fetch(`${ENDERECO}/rest/v1/rpc/abrir_envio_moto`, {
      method: "POST",
      headers: { ...CABECALHOS, "Content-Type": "application/json" },
      body: "{}",
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(`envio ${r.status}`);
        const id = String(await r.json());
        setEnvio(id);
        return id;
      })
      .catch((e) => {
        /* Deixa tentar de novo no próximo toque. */
        envioAberto.current = null;
        throw e;
      });

    return envioAberto.current;
  }

  async function subir(item: Item) {
    /* Tirou da lista antes de chegar a vez. */
    if (!emCurso.current.has(item.id)) return;

    try {
      const pasta = await abrirEnvio();
      const corpo = item.video ? item.arquivo : await reduzirFotoParaLeitura(item.arquivo);
      const extensao = extensaoDe(item.arquivo.name, corpo.type || item.arquivo.type);
      if (!extensao) throw new Error("tipo");

      const caminho = `${pasta}/${item.id}.${extensao}`;

      if (!emCurso.current.has(item.id)) return;

      await new Promise<void>((pronto, falhou) => {
        const pedido = new XMLHttpRequest();
        emCurso.current.set(item.id, pedido);

        pedido.open("POST", `${ENDERECO}/storage/v1/object/motos-oferecidas/${caminho}`);
        Object.entries(CABECALHOS).forEach(([n, v]) => pedido.setRequestHeader(n, v));
        pedido.setRequestHeader("Content-Type", TIPOS[extensao]);
        pedido.setRequestHeader("x-upsert", "false");

        pedido.upload.onprogress = (e) => {
          if (e.lengthComputable) mudar(item.id, { progresso: Math.round((e.loaded / e.total) * 100) });
        };
        pedido.onload = () =>
          pedido.status >= 200 && pedido.status < 300 ? pronto() : falhou(new Error(`envio ${pedido.status}`));
        pedido.onerror = () => falhou(new Error("rede"));
        pedido.onabort = () => falhou(new Error("cancelado"));
        pedido.send(corpo);
      });

      mudar(item.id, { situacao: "pronto", progresso: 100, caminho });
    } catch (e) {
      if (emCurso.current.has(item.id)) {
        console.warn("[anexos]", (e as Error)?.message);
        mudar(item.id, { situacao: "erro", erro: "Não foi. Toque para tentar de novo." });
      }
    } finally {
      emCurso.current.delete(item.id);
    }
  }

  /* Um de cada vez: no 4G, vários juntos travam todos. */
  function enfileirar(item: Item) {
    emCurso.current.set(item.id, null);
    fila.current = fila.current.then(() => subir(item));
  }

  function escolher(lista: FileList | null) {
    const recados: string[] = [];
    const novos: Item[] = [];
    let vagas = MAXIMO - itens.length;

    for (const arquivo of Array.from(lista || [])) {
      const extensao = extensaoDe(arquivo.name, arquivo.type);

      if (!extensao) {
        recados.push(`"${arquivo.name}" não é foto nem vídeo.`);
        continue;
      }
      if (arquivo.size > MAXIMO_MB * 1024 * 1024) {
        recados.push(`"${arquivo.name}" passa de ${MAXIMO_MB} MB. Mande um vídeo mais curto, ou envie pelo WhatsApp.`);
        continue;
      }
      if (vagas <= 0) {
        recados.push(`Cabem até ${MAXIMO} arquivos. Os demais você pode mandar no WhatsApp.`);
        break;
      }

      vagas -= 1;
      const previa = URL.createObjectURL(arquivo);
      previas.current.add(previa);

      novos.push({
        /* Não é segredo: o que protege é o nome da pasta. */
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 10).padEnd(8, "0")}`,
        arquivo,
        video: TIPOS[extensao].startsWith("video/"),
        previa,
        situacao: "enviando",
        progresso: 0,
      });
    }

    setAviso(recados.join(" "));
    setItens((atual) => [...atual, ...novos]);
    novos.forEach(enfileirar);
  }

  function repetir(item: Item) {
    mudar(item.id, { situacao: "enviando", progresso: 0, erro: undefined });
    enfileirar(item);
  }

  function tirar(item: Item) {
    const pedido = emCurso.current.get(item.id);
    emCurso.current.delete(item.id);
    pedido?.abort();
    URL.revokeObjectURL(item.previa);
    previas.current.delete(item.previa);
    setItens((atual) => atual.filter((i) => i.id !== item.id));
  }

  const prontos = itens.filter((i) => i.situacao === "pronto" && i.caminho);
  const videos = prontos.filter((i) => i.video).length;
  const fotos = prontos.length - videos;

  return {
    itens,
    aviso,
    envio,
    caminhos: prontos.map((i) => i.caminho as string),
    enviando: itens.some((i) => i.situacao === "enviando"),
    comErro: itens.some((i) => i.situacao === "erro"),
    /* "4 fotos e 1 vídeo", ou vazio. */
    resumo: [
      fotos ? `${fotos} ${fotos === 1 ? "foto" : "fotos"}` : "",
      videos ? `${videos} ${videos === 1 ? "vídeo" : "vídeos"}` : "",
    ]
      .filter(Boolean)
      .join(" e "),
    escolher,
    repetir,
    tirar,
  };
}

export default function AnexosDaMoto({ anexos }: { anexos: Anexos }) {
  const { itens, aviso, escolher, repetir, tirar } = anexos;

  return (
    <div className="mt-7">
      <label
        className={`flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-5 py-6 text-center transition focus-within:border-[#e0b129] ${
          itens.length >= MAXIMO
            ? "border-white/10 opacity-50"
            : "cursor-pointer border-white/25 hover:border-[#e0b129]/70"
        }`}
      >
        <span className="flex items-center gap-3 text-[#e0b129]">
          <Camera size={24} />
          <Video size={24} />
        </span>
        <span className="text-[15.5px] font-semibold text-white">
          {itens.length ? "Adicionar mais fotos ou vídeos" : "Anexar fotos e vídeos da moto"}
        </span>
        <span className="text-[13px] suave">
          Até {MAXIMO} arquivos, de até {MAXIMO_MB} MB cada. Opcional.
        </span>
        <input
          type="file"
          accept="image/*,video/*"
          multiple
          disabled={itens.length >= MAXIMO}
          className="sr-only"
          onChange={(e) => {
            escolher(e.target.files);
            /* Deixa escolher o mesmo arquivo de novo. */
            e.target.value = "";
          }}
        />
      </label>

      {aviso && (
        <p role="alert" className="mt-3 text-[13px] text-[#f87171]">
          {aviso}
        </p>
      )}

      {itens.length > 0 && (
        <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {itens.map((item) => (
            <li
              key={item.id}
              className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-white/[.04]"
            >
              {item.video ? (
                <video src={`${item.previa}#t=0.1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={item.previa} alt={item.arquivo.name} className="h-full w-full object-cover" />
              )}

              {item.video && (
                <span className="absolute bottom-2 left-2 rounded-md bg-black/70 p-1 text-white">
                  <Video size={14} />
                </span>
              )}

              {item.situacao === "enviando" && (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/60 text-[13px] font-semibold text-white">
                  <Loader2 size={20} className="animate-spin" />
                  {item.progresso}%
                </span>
              )}

              {item.situacao === "pronto" && (
                <span className="absolute bottom-2 right-2 rounded-full bg-black/70 p-0.5 text-[#4ade80]" title="Enviado">
                  <CheckCircle2 size={18} />
                </span>
              )}

              {item.situacao === "erro" && (
                <button
                  type="button"
                  onClick={() => repetir(item)}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/75 px-2 text-center text-[12px] leading-4 text-[#fca5a5]"
                >
                  <RotateCw size={18} />
                  {item.erro}
                </button>
              )}

              <button
                type="button"
                onClick={() => tirar(item)}
                aria-label={`Tirar ${item.arquivo.name}`}
                className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white"
              >
                <X size={17} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
