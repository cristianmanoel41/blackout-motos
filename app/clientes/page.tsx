import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Cake, Phone, Plus, Users, X } from "lucide-react";
import ListaClientes from "@/components/ListaClientes";
import visual from "@/components/v4/ListaV4.module.css";

/*
 * A lista de clientes, com um filtro para quem está sem a data
 * de nascimento.
 *
 * O painel avisa quantos são, mas não dizia quem - e ninguém vai
 * atrás de um número. Em 05/10/2026 eram 48 de 54: o cadastro só
 * passou a exigir a data na véspera, e os antigos ficaram para
 * trás. O aniversário deles nunca aparece.
 *
 * O filtro vive no endereço (?semData=1) para o aviso do painel
 * poder apontar direto para cá.
 *
 * Desde 12/12/2026 no mesmo desenho de Vendas e Estoque
 * (ListaV4). A consulta traz todos e o filtro é feito aqui, para
 * os números do topo serem da carteira inteira.
 */

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ semData?: string }>;
}) {
  const { semData } = await searchParams;
  const soSemData = semData === "1";

  const supabase = await createClient();

  const { data: clientes } = await supabase
    .from("customers")
    .select("id, nome, cpf, telefone, email, cidade, data_nascimento")
    .order("nome");

  const todos = clientes || [];

  const semDataDeNascimento = todos.filter(
    (cliente) => !cliente.data_nascimento
  );

  const comTelefone = todos.filter((cliente) =>
    String(cliente.telefone || "").replace(/\D/g, "").length >= 10
  ).length;

  const lista = (soSemData ? semDataDeNascimento : todos).map(
    (cliente) => ({
      id: String(cliente.id),
      nome: cliente.nome,
      cpf: cliente.cpf,
      telefone: cliente.telefone,
      email: cliente.email,
      cidade: cliente.cidade,
    })
  );

  const cartoes = [
    {
      rotulo: "Clientes cadastrados",
      valor: todos.length,
      extra: "Toda a carteira da loja",
      icone: <Users size={22} />,
      link: soSemData ? "/clientes" : null,
    },
    {
      rotulo: "Com telefone",
      valor: comTelefone,
      extra: "Dá para chamar no WhatsApp",
      icone: <Phone size={22} />,
      link: null,
    },
    {
      rotulo: "Sem data de nascimento",
      valor: semDataDeNascimento.length,
      extra:
        semDataDeNascimento.length > 0
          ? soSemData
            ? "Mostrando só esses abaixo"
            : "Clique para ver quem falta"
          : "Todos preenchidos",
      icone: <Cake size={22} />,
      link:
        semDataDeNascimento.length > 0 && !soSemData
          ? "/clientes?semData=1"
          : null,
    },
  ];

  return (
    <div className={`${visual.tela} mx-auto w-full max-w-[1720px] pb-6`}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 pt-1">
        <div>
          <p className={visual.eyebrow}>Blackout Motos</p>
          <h1 className={`${visual.titulo} mt-1`}>Clientes</h1>
          <p className={`${visual.subtitulo} mt-2`}>
            {soSemData
              ? "Mostrando só quem está sem data de nascimento."
              : "Consulte, visualize e altere os dados dos clientes."}
          </p>
        </div>

        <Link href="/clientes/novo" className={visual.botaoOuro}>
          <Plus size={17} />
          Novo cliente
        </Link>
      </header>

      <section
        aria-label="Números dos clientes"
        className="mb-4 grid gap-3 sm:grid-cols-3 lg:gap-4"
      >
        {cartoes.map((cartao) => {
          const conteudo = (
            <>
              <span className={visual.cartaoIcone} aria-hidden="true">
                {cartao.icone}
              </span>

              <div className="min-w-0">
                <p className={visual.cartaoRotulo}>{cartao.rotulo}</p>
                <p className={visual.cartaoValor}>{cartao.valor}</p>
                <p className={visual.cartaoExtra}>{cartao.extra}</p>
              </div>
            </>
          );

          return cartao.link ? (
            <Link
              key={cartao.rotulo}
              href={cartao.link}
              className={`${visual.cartao} ${visual.cartaoLink}`}
            >
              {conteudo}
            </Link>
          ) : (
            <div key={cartao.rotulo} className={visual.cartao}>
              {conteudo}
            </div>
          );
        })}
      </section>

      {/*
        * A faixa do filtro.
        *
        * Ela diz o que está sendo mostrado e por que isso importa.
        * Uma lista filtrada sem aviso parece a lista inteira - e
        * quem abrisse acharia que a loja tem 48 clientes.
        */}
      {soSemData && (
        <div
          className={`${visual.bloco} ${visual.blocoAviso} mb-4 flex flex-wrap items-center gap-3`}
        >
          <Cake size={17} className="shrink-0 text-dourado" />

          <p className={`${visual.txtCliente} min-w-0 flex-1 text-sm`}>
            <span className={visual.txtOuro}>{lista.length}</span>{" "}
            {lista.length === 1
              ? "cliente está sem data de nascimento e nunca vai aparecer no aviso de aniversário."
              : "clientes estão sem data de nascimento e nunca vão aparecer no aviso de aniversário."}{" "}
            Abra a ficha de cada um para preencher.
          </p>

          <Link href="/clientes" className={visual.botaoEscuro}>
            <X size={15} />
            Ver todos
          </Link>
        </div>
      )}

      {lista.length === 0 ? (
        <div className={`${visual.lista} ${visual.vazio}`}>
          {soSemData
            ? "Todo cliente já tem data de nascimento cadastrada."
            : "Nenhum cliente cadastrado ainda."}
        </div>
      ) : (
        <ListaClientes clientes={lista} />
      )}
    </div>
  );
}
