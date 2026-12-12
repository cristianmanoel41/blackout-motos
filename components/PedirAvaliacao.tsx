"use client";

import { Star } from "lucide-react";
import { GOOGLE, LOJA } from "@/lib/dados/loja";

/*
 * Pedir avaliação no Google para quem acabou de comprar.
 *
 * Abre o WhatsApp do cliente já com a mensagem e o link direto
 * para a tela de avaliar. Cliente que acabou de levar a moto é
 * quem mais avalia - e a nota e o número de avaliações são o que
 * mais pesa para a loja subir no Google Maps.
 *
 * Sem telefone na venda, o botão abre o WhatsApp para escolher o
 * contato, com a mesma mensagem.
 */

function soDigitos(texto: string) {
  return texto.replace(/\D/g, "");
}

function telefoneParaWhatsApp(telefone: string) {
  const digitos = soDigitos(telefone).replace(/^0+/, "");

  if (digitos.length < 10) return "";

  /* Já com o 55 do Brasil (12 ou 13 dígitos)? */
  if (digitos.startsWith("55") && digitos.length >= 12) return digitos;

  return `55${digitos}`;
}

/* O link do WhatsApp com o pedido pronto. Também usado no menu
   de ações do histórico de vendas. */
export function linkPedirAvaliacao(cliente: string, telefone: string) {
  const primeiroNome = cliente.trim().split(/\s+/)[0] || "";
  const nome = primeiroNome
    ? primeiroNome.charAt(0).toUpperCase() + primeiroNome.slice(1).toLowerCase()
    : "";

  const mensagem = `Oi${nome ? `, ${nome}` : ""}! Aqui é da ${LOJA.nome}. Obrigado pela confiança na compra da sua moto! 🏍️

Se puder, deixe sua avaliação no Google - leva menos de 1 minuto e ajuda muito a nossa loja:
${GOOGLE.avaliar}

Qualquer coisa, estamos à disposição!`;

  const numero = telefoneParaWhatsApp(telefone);

  return {
    numero,
    link: `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`,
  };
}

export default function PedirAvaliacao({
  cliente,
  telefone,
  compacto = false,
}: {
  cliente: string;
  telefone: string;
  /* Versão pequena, para a linha do histórico de vendas. */
  compacto?: boolean;
}) {
  const { numero, link } = linkPedirAvaliacao(cliente, telefone);

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className={
        compacto
          ? "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-yellow-500/60 px-3 py-2 text-xs font-semibold text-yellow-400 transition hover:bg-yellow-500 hover:text-black"
          : "inline-flex items-center gap-2 rounded-lg border border-yellow-500/60 px-4 py-2 text-sm font-semibold text-yellow-400 transition hover:bg-yellow-500 hover:text-black"
      }
      title={
        numero
          ? "Mandar no WhatsApp do cliente o link para avaliar a loja no Google"
          : "Venda sem telefone: o WhatsApp vai pedir para escolher o contato"
      }
    >
      <Star size={compacto ? 14 : 16} />
      {compacto ? "Pedir avaliação" : "Pedir avaliação no Google"}
    </a>
  );
}
