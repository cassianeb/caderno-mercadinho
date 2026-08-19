import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../AuthContext.jsx";
import Logo from "../components/Logo.jsx";
import BannerCarrossel from "../components/BannerCarrossel.jsx";
import { WHATSAPP_LOJA } from "../config.js";
import { formatarData } from "../utils.js";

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

      <BannerCarrossel />

      <section className="painel destaque-pedido">
        <p>O que você vai querer hoje?</p>
        <Link to="/conta/pedido" className="btn-fazer-pedido">
          🛒 Fazer pedido
        </Link>
      </section>

      {cliente?.saldo > 0 ? (
        <section className="painel destaque">
          <p>Você está devendo</p>
          <strong className="devendo">
            R$ {Number(cliente.saldo).toFixed(2)}
          </strong>
          <a
            className="btn-primario btn-pagar"
            href={`https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent("Olá, gostaria de pagar minha conta")}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Pagar
          </a>
        </section>
      ) : (
        <section className="painel saldo-compacto">
          <span>Saldo devedor</span>
          <strong>R$ {Number(cliente?.saldo || 0).toFixed(2)}</strong>
        </section>
      )}

      <section className="painel">
        <h3>Histórico</h3>
        <ul className="lista-compras">
          {compras.map((c) => (
            <li key={c.id}>
              <span>
                {c.descricao}
                <span className="data-lancamento">{formatarData(c.data)}</span>
              </span>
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
