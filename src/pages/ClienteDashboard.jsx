import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../AuthContext.jsx";
import Logo from "../components/Logo.jsx";
import { WHATSAPP_LOJA } from "../config.js";

export default function ClienteDashboard() {
  const { cliente, logout } = useAuth();
  const [compras, setCompras] = useState([]);

  useEffect(() => {
    if (!cliente) return;
    const q = query(collection(db, "clientes", cliente.id, "compras"), orderBy("data", "desc"));
    return onSnapshot(q, (snap) => setCompras(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, [cliente]);

  return (
    <div className="pagina">
      <header className="topo">
        <Logo size={36} />
        <h2>Olá, {cliente?.nome}</h2>
        <button className="btn-secundario" onClick={logout}>Sair</button>
      </header>

      <section className="painel destaque">
        <p>Você está devendo</p>
        <strong className={cliente?.saldo > 0 ? "devendo" : ""}>
          R$ {Number(cliente?.saldo || 0).toFixed(2)}
        </strong>
        {cliente?.saldo > 0 && (
          <a
            className="btn-primario btn-pagar"
            href={`https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent("Olá, gostaria de pagar minha conta")}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Pagar
          </a>
        )}
      </section>

      <section className="painel">
        <Link to="/conta/pedido" className="btn-primario btn-pagar" style={{ textDecoration: "none", display: "block", textAlign: "center" }}>
          Fazer novo pedido
        </Link>
      </section>

      <section className="painel">
        <h3>Histórico</h3>
        <ul className="lista-compras">
          {compras.map((c) => (
            <li key={c.id}>
              <span>{c.descricao}</span>
              <span className={c.valor >= 0 ? "valor-compra" : "valor-pagamento"}>
                {c.valor >= 0 ? "+" : ""}R$ {Number(c.valor).toFixed(2)}
              </span>
            </li>
          ))}
          {compras.length === 0 && <p className="vazio">Nenhum lançamento ainda.</p>}
        </ul>
      </section>
    </div>
  );
}
