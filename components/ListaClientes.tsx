"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Search, X } from "lucide-react";
import { IconeWhatsapp, linkWhatsapp } from "@/components/CardWhatsapp";
import visual from "@/components/v4/ListaV4.module.css";

/*
 * Lista de clientes em tabela.
 *
 * Antes era um card grande por cliente, três por linha: com a
 * carteira crescendo, achar alguém virava rolagem. Em linha
 * cabe muito mais gente na tela, e a busca resolve o resto.
 *
 * Desde 12/12/2026 no desenho de Vendas e Estoque (ListaV4): a
 * linha inteira abre a ficha, e o WhatsApp virou um botão de
 * ícone, como nas vendas.
 */

type Cliente = {
  id: string;
  nome: string | null;
  cpf: string | null;
  telefone: string | null;
  email: string | null;
  cidade: string | null;
};

function semAcento(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function apenasNumeros(valor: string) {
  return valor.replace(/\D/g, "");
}

function mensagemPara(nome: string | null) {
  const primeiroNome = String(nome || "").trim().split(/\s+/)[0] || "";

  return primeiroNome
    ? `Olá, ${primeiroNome}! Aqui é da Blackout Motos.`
    : "Olá! Aqui é da Blackout Motos.";
}

function BotoesDoCliente({ cliente }: { cliente: Cliente }) {
  const zap = linkWhatsapp(cliente.telefone, mensagemPara(cliente.nome));
  const nome = cliente.nome || "cliente";

  return (
    <div className="flex items-center justify-end gap-2">
      {zap ? (
        <a
          href={zap}
          target="_blank"
          rel="noopener noreferrer"
          className={`${visual.botaoIcone} ${visual.botaoZap}`}
          title={`WhatsApp de ${nome}`}
          aria-label={`Abrir WhatsApp de ${nome}`}
        >
          <IconeWhatsapp size={19} />
        </a>
      ) : (
        <span
          className={`${visual.botaoIcone} opacity-35`}
          title="Cliente sem telefone"
          aria-hidden="true"
        >
          <IconeWhatsapp size={19} />
        </span>
      )}

      <Link href={`/clientes/${cliente.id}`} className={visual.abrir}>
        <Eye size={15} />
        Ver ficha
      </Link>
    </div>
  );
}

export default function ListaClientes({
  clientes,
}: {
  clientes: Cliente[];
}) {
  const router = useRouter();
  const [busca, setBusca] = useState("");

  const filtrados = useMemo(() => {
    const termo = semAcento(busca);

    if (!termo) return clientes;

    const numeros = apenasNumeros(busca);

    return clientes.filter((cliente) => {
      const texto = semAcento(
        [
          cliente.nome,
          cliente.cpf,
          cliente.email,
          cliente.cidade,
        ]
          .filter(Boolean)
          .join(" ")
      );

      if (texto.includes(termo)) return true;

      /*
       * CPF e telefone são procurados só pelos dígitos, para
       * achar mesmo digitando com ou sem ponto e traço.
       */
      if (numeros.length >= 3) {
        const doCliente = apenasNumeros(
          `${cliente.cpf || ""}${cliente.telefone || ""}`
        );

        if (doCliente.includes(numeros)) return true;
      }

      return false;
    });
  }, [clientes, busca]);

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className={`${visual.busca} w-full min-w-[240px] flex-[1_1_320px] sm:max-w-xl`}>
          <Search size={17} className={visual.buscaIcone} aria-hidden="true" />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, CPF, telefone, e-mail ou cidade..."
            aria-label="Buscar cliente"
            className="h-11 w-full pl-10 pr-4 text-sm"
          />
        </div>

        {busca && (
          <button
            type="button"
            onClick={() => setBusca("")}
            className={visual.botaoEscuro}
          >
            <X size={17} />
            Limpar busca
          </button>
        )}
      </div>

      <section className={visual.lista} aria-label="Lista de clientes">
        {filtrados.length === 0 ? (
          <p className={visual.vazio}>
            Nenhum cliente encontrado com esse termo.
          </p>
        ) : (
          <>
            {/* Tela larga: tabela. A linha inteira abre a ficha. */}
            <div className={`${visual.rolagem} hidden md:block`}>
              <table className={`${visual.tabela} ${visual.tabelaCurta}`}>
                <thead>
                  <tr>
                    <th>Cliente</th>
                    <th className={visual.encolher}>CPF</th>
                    <th className={visual.encolher}>Telefone</th>
                    <th className={visual.colLarga}>E-mail</th>
                    <th className={`${visual.encolher} text-right`}>Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {filtrados.map((cliente) => (
                    <tr
                      key={cliente.id}
                      className={visual.linha}
                      onClick={(evento) => {
                        if (
                          (evento.target as HTMLElement).closest("a, button")
                        ) {
                          return;
                        }

                        router.push(`/clientes/${cliente.id}`);
                      }}
                    >
                      <td className={visual.clienteCelula}>
                        <Link
                          href={`/clientes/${cliente.id}`}
                          className={visual.txtItem}
                        >
                          {cliente.nome || "Sem nome"}
                        </Link>

                        {(cliente.cidade || cliente.email) && (
                          <span className={`${visual.txtSuave} mt-0.5 block`}>
                            {cliente.cidade}
                            {cliente.email && (
                              <span className={visual.soEstreito}>
                                {cliente.cidade ? " · " : ""}
                                {cliente.email}
                              </span>
                            )}
                          </span>
                        )}
                      </td>

                      <td className={visual.encolher}>
                        <span className={visual.txtData}>
                          {cliente.cpf || "—"}
                        </span>
                      </td>

                      <td className={visual.encolher}>
                        <span className={visual.txtData}>
                          {cliente.telefone || "—"}
                        </span>
                      </td>

                      <td className={visual.colLarga}>
                        <span
                          className={`${visual.txtCliente} block max-w-[280px] truncate`}
                        >
                          {cliente.email || "—"}
                        </span>
                      </td>

                      <td className={visual.encolher}>
                        <BotoesDoCliente cliente={cliente} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Celular: cada cliente um cartão. */}
            <div className="md:hidden">
              {filtrados.map((cliente) => (
                <article key={cliente.id} className={visual.cartaoVenda}>
                  <Link
                    href={`/clientes/${cliente.id}`}
                    className={`${visual.txtItem} block`}
                  >
                    {cliente.nome || "Sem nome"}
                  </Link>

                  {cliente.cidade && (
                    <p className={`${visual.txtSuave} mt-0.5`}>
                      {cliente.cidade}
                    </p>
                  )}

                  {/* Só o que existe: linha vazia com travessão
                      ocupa altura e não informa nada. */}
                  {(cliente.telefone || cliente.cpf || cliente.email) && (
                    <dl className="mt-3 grid gap-1">
                      {[
                        ["Telefone", cliente.telefone],
                        ["CPF", cliente.cpf],
                        ["E-mail", cliente.email],
                      ]
                        .filter(([, valor]) => valor)
                        .map(([rotulo, valor]) => (
                          <div key={rotulo} className={visual.fichaLinha}>
                            <dt>{rotulo}</dt>
                            <dd className="truncate">{valor}</dd>
                          </div>
                        ))}
                    </dl>
                  )}

                  <div className="mt-3">
                    <BotoesDoCliente cliente={cliente} />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <footer className={visual.rodape}>
          {filtrados.length}{" "}
          {filtrados.length === 1 ? "cliente" : "clientes"}
          {filtrados.length !== clientes.length &&
            ` (de ${clientes.length} sem a busca)`}
        </footer>
      </section>
    </div>
  );
}
