"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/*
 * As fotos e os vídeos que o cliente anexou na ficha.
 *
 * O balde é fechado: cada abertura gera endereços que valem uma
 * hora. Link copiado daqui para de funcionar depois disso.
 */

export const BALDE_OFERECIDAS = "motos-oferecidas";

const supabase = createClient();
const ehVideo = (caminho: string) => /\.(mp4|mov|webm|3gp)$/.test(caminho);

export default function AnexosDaFicha({ caminhos }: { caminhos: string[] }) {
  const [enderecos, setEnderecos] = useState<{ caminho: string; url: string }[] | null>(null);
  const [erro, setErro] = useState("");
  /* Foto de iPhone (HEIC) que o navegador não abre: vira link. */
  const [semPrevia, setSemPrevia] = useState<string[]>([]);

  useEffect(() => {
    let vale = true;

    supabase.storage
      .from(BALDE_OFERECIDAS)
      .createSignedUrls(caminhos, 60 * 60)
      .then(({ data, error }) => {
        if (!vale) return;
        if (error) return setErro(`Não foi possível abrir os anexos: ${error.message}`);

        setEnderecos(
          (data || []).flatMap((d) => (d.signedUrl && d.path ? [{ caminho: d.path, url: d.signedUrl }] : [])),
        );
      });

    return () => {
      vale = false;
    };
  }, [caminhos]);

  return (
    <div className="lg:col-span-2">
      <p className="mb-2 text-xs text-texto-suave">Fotos e vídeos do cliente ({caminhos.length})</p>

      {erro ? (
        <p className="text-sm text-red-300">{erro}</p>
      ) : !enderecos ? (
        <p className="text-sm text-texto-suave">Abrindo...</p>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {enderecos.map(({ caminho, url }, i) => (
              <li key={caminho} className="aspect-square overflow-hidden rounded-lg bg-black">
                {ehVideo(caminho) ? (
                  <video src={url} controls playsInline preload="metadata" className="h-full w-full object-contain" />
                ) : (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-full w-full items-center justify-center text-center text-xs text-texto-suave"
                  >
                    {semPrevia.includes(caminho) ? (
                      <span className="flex flex-col items-center gap-2 p-2">
                        <Download size={18} />
                        Abrir foto {i + 1}
                      </span>
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={url}
                        alt={`Foto ${i + 1} da moto`}
                        loading="lazy"
                        onError={() => setSemPrevia((s) => [...s, caminho])}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </a>
                )}
              </li>
            ))}
          </ul>

          {enderecos.length < caminhos.length && (
            <p className="mt-2 text-xs text-texto-suave">
              {caminhos.length - enderecos.length} arquivo(s) não foram encontrados.
            </p>
          )}
        </>
      )}
    </div>
  );
}
