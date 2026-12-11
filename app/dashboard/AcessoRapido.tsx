import Link from "next/link";
import { ArrowRight, Bike, ShoppingCart, Warehouse } from "lucide-react";
import styles from "./dashboard.module.css";

/*
 * Os três caminhos que a loja mais faz a partir do painel.
 *
 * São só atalhos para as telas que já existem - os mesmos
 * endereços do menu. Nada é gravado aqui.
 */
const ATALHOS = [
  { rotulo: "Abrir estoque", href: "/admin/estoque", Icone: Warehouse },
  { rotulo: "Registrar venda", href: "/vendas", Icone: ShoppingCart },
  { rotulo: "Comprar moto", href: "/motos/nova", Icone: Bike },
];

export default function AcessoRapido() {
  return (
    <section aria-labelledby="titulo-acesso" className={styles.bloco}>
      <h2 id="titulo-acesso" className={styles.blocoTitulo}>
        Acesso rápido
      </h2>

      <nav className="mt-4 space-y-2.5">
        {ATALHOS.map(({ rotulo, href, Icone }) => (
          <Link key={href} href={href} className={styles.atalho}>
            <Icone size={22} className={styles.ouro} aria-hidden="true" />
            <span className={styles.atalhoTexto}>{rotulo}</span>
            <ArrowRight size={19} className={styles.atalhoSeta} aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </section>
  );
}
