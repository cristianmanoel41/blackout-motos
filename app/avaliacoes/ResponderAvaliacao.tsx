"use client";

import { useRef, useState } from "react";
import { Check, Copy, ExternalLink, RefreshCw, Sparkles, Star } from "lucide-react";
import styles from "@/app/dashboard/dashboard.module.css";

/*
 * Cola a avaliação, sai a resposta, copia e publica no Google.
 *
 * O Google só deixa sistema responder sozinho com acesso
 * aprovado, e o pedido da loja foi recusado em 16/12/2026. Se um
 * dia liberar, esta tela vira a conferência do automático.
 */

const RESPONDER_NO_GOOGLE = "https://business.google.com/reviews";

const CAMPO =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-sm font-semibold text-[#f1f3f5] outline-none transition focus:border-[#e0b129]/60";

const ROTULO = "mb-1.5 block text-[12px] font-black text-black/65";

export default function ResponderAvaliacao() {
  const [nome, setNome] = useState("");
  const [estrelas, setEstrelas] = useState(5);
  const [texto, setTexto] = useState("");
  const [resposta, setResposta] = useState("");
  /* As estrelas de quando a resposta foi escrita. */
  const [notaDaResposta, setNotaDaResposta] = useState(5);
  const [pronta, setPronta] = useState(false);
  const [escrevendo, setEscrevendo] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState("");
  const campoResposta = useRef<HTMLTextAreaElement>(null);

  async function escrever() {
    setErro("");
    setCopiado(false);
    setEscrevendo(true);

    try {
      const retorno = await fetch("/api/avaliacoes/responder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, estrelas, texto, anterior: resposta }),
      });
      const dados = await retorno.json().catch(() => null);

      if (!retorno.ok || !dados?.resposta) {
        setErro(dados?.error || "Não foi possível escrever agora. Tente de novo.");
        return;
      }

      setResposta(dados.resposta);
      setPronta(Boolean(dados.pronta));
      setNotaDaResposta(estrelas);
    } catch {
      setErro("Sem conexão com o sistema. Tente de novo.");
    } finally {
      setEscrevendo(false);
    }
  }

  async function copiar() {
    setErro("");
    let deu = false;

    try {
      await navigator.clipboard.writeText(resposta);
      deu = true;
    } catch {
      /* Pelo endereço local (http) o navegador não libera o jeito
         acima; este, antigo, ainda funciona. */
      campoResposta.current?.select();
      deu = document.execCommand("copy");
    }

    if (!deu) {
      setErro("O navegador não deixou copiar. Selecione o texto e aperte Ctrl + C.");
      return;
    }

    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2500);
  }

  function limpar() {
    setNome("");
    setEstrelas(5);
    setTexto("");
    setResposta("");
    setErro("");
    setCopiado(false);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form
        className={styles.miniCard}
        onSubmit={(evento) => {
          evento.preventDefault();
          escrever();
        }}
      >
        <h3 className="mb-4 text-sm font-black text-black">1. A avaliação do cliente</h3>

        <div className="space-y-4">
          <div>
            <label htmlFor="av-nome" className={ROTULO}>
              Nome do cliente
            </label>
            <input
              id="av-nome"
              value={nome}
              maxLength={80}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Como aparece no Google"
              className={CAMPO}
            />
          </div>

          <fieldset>
            <legend className={ROTULO}>Estrelas</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={n === estrelas}
                  aria-label={`${n} ${n === 1 ? "estrela" : "estrelas"}`}
                  onClick={() => setEstrelas(n)}
                  className="flex h-11 w-11 items-center justify-center rounded-lg transition hover:bg-white/[0.06]"
                >
                  <Star
                    size={24}
                    className={n <= estrelas ? "text-[#a97800]" : "text-white/25"}
                    fill={n <= estrelas ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="av-texto" className={ROTULO}>
              O que o cliente escreveu
            </label>
            <textarea
              id="av-texto"
              value={texto}
              maxLength={4000}
              rows={6}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Cole aqui. Se só deu as estrelas, deixe em branco."
              className={CAMPO}
            />
          </div>

          <button
            type="submit"
            disabled={escrevendo}
            className={`${styles.goldButton} flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-black transition disabled:opacity-60`}
          >
            <Sparkles size={16} />
            {escrevendo ? "Escrevendo..." : resposta ? "Escrever outra" : "Escrever resposta"}
          </button>
        </div>
      </form>

      <div className={styles.miniCard}>
        <h3 className="mb-4 text-sm font-black text-black">2. A resposta da loja</h3>

        <label htmlFor="av-resposta" className={ROTULO}>
          Leia e mude o que quiser antes de publicar
        </label>
        <textarea
          id="av-resposta"
          ref={campoResposta}
          value={resposta}
          rows={9}
          onChange={(e) => setResposta(e.target.value)}
          placeholder="A resposta aparece aqui."
          className={CAMPO}
        />

        <div role="status" className="space-y-2">
          {resposta && notaDaResposta <= 3 && (
            <p className="mt-2 text-[12px] font-bold leading-5 text-red-400">
              Avaliação ruim: leia com calma antes de publicar. Se puder, fale
              com o cliente primeiro.
            </p>
          )}
          {resposta && pronta && (
            <p className="mt-2 text-[12px] font-bold leading-5 text-black/55">
              Texto da casa, montado sem inteligência artificial. Confira se
              combina com o que o cliente escreveu.
            </p>
          )}
          {erro && (
            <p className="mt-2 text-[12px] font-bold leading-5 text-red-400">{erro}</p>
          )}
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={copiar}
            disabled={!resposta}
            className={`${styles.goldButton} flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-black transition disabled:opacity-40`}
          >
            {copiado ? <Check size={16} /> : <Copy size={16} />}
            {copiado ? "Copiado" : "Copiar resposta"}
          </button>

          <a
            href={RESPONDER_NO_GOOGLE}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.darkButton} flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-black transition`}
          >
            <ExternalLink size={16} />
            Abrir no Google
          </a>
        </div>

        {(resposta || texto || nome) && (
          <button
            type="button"
            onClick={limpar}
            className="mt-3 flex min-h-10 items-center gap-1.5 text-[12px] font-black text-black/55"
          >
            <RefreshCw size={13} />
            Começar outra avaliação
          </button>
        )}
      </div>
    </div>
  );
}
