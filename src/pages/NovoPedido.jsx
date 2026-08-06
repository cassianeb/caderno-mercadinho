import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { collection, addDoc, getDocs, orderBy, query, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../AuthContext.jsx";
import { WHATSAPP_LOJA } from "../config.js";

export default function NovoPedido() {
  const { cliente } = useAuth();
  const navigate = useNavigate();
  const [produtos, setProdutos] = useState([]);
  const [carrinho, setCarrinho] = useState({}); // { nome: { valor, qtd } }
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "produtos"), orderBy("nome"));
    getDocs(q).then((snap) => setProdutos(snap.docs.map((d) => d.data())));
  }, []);

  function alterarQtd(produto, delta) {
    setCarrinho((c) => {
      const atual = c[produto.nome]?.qtd || 0;
      const novaQtd = Math.max(0, atual + delta);
      const novo = { ...c };
      if (novaQtd === 0) delete novo[produto.nome];
      else novo[produto.nome] = { valor: produto.valor, qtd: novaQtd };
      return novo;
    });
  }

  const itens = Object.entries(carrinho).map(([nome, v]) => ({ nome, ...v }));
  const total = itens.reduce((s, i) => s + i.valor * i.qtd, 0);

  async function enviarPedido() {
    if (itens.length === 0 || !cliente) return;
    setEnviando(true);
    try {
      await addDoc(collection(db, "clientes", cliente.id, "pedidos"), {
        itens,
        total,
        status: "pendente",
        criadoEm: serverTimestamp(),
      });
      const linhas = itens.map((i) => `${i.qtd}x ${i.nome} — R$ ${(i.valor * i.qtd).toFixed(2)}`).join("\n");
      const msg = `Olá! Segue meu pedido, ${cliente.nome}:\n\n${linhas}\n\nTotal: R$ ${total.toFixed(2)}`;
      window.open(`https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent(msg)}`, "_blank");
      navigate("/conta");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="pagina">
      <header className="topo">
        <Link to="/conta" className="voltar">← Voltar</Link>
        <h2>Novo pedido</h2>
        <span />
      </header>

      <section className="painel">
        <h3>Produtos</h3>
        <ul className="lista-compras">
          {produtos.map((p) => (
            <li key={p.nome} className="item-pedido">
              <span>{p.nome} — R$ {Number(p.valor).toFixed(2)}</span>
              <span className="stepper">
                <button type="button" className="btn-secundario" onClick={() => alterarQtd(p, -1)}>−</button>
                <strong>{carrinho[p.nome]?.qtd || 0}</strong>
                <button type="button" className="btn-secundario" onClick={() => alterarQtd(p, 1)}>+</button>
              </span>
            </li>
          ))}
          {produtos.length === 0 && <p className="vazio">Nenhum produto disponível ainda.</p>}
        </ul>
      </section>

      {itens.length > 0 && (
        <section className="painel destaque">
          <p>Total do pedido</p>
          <strong>R$ {total.toFixed(2)}</strong>
          <button className="btn-primario btn-pagar" onClick={enviarPedido} disabled={enviando}>
            {enviando ? "Enviando..." : "Enviar pedido pelo WhatsApp"}
          </button>
        </section>
      )}
    </div>
  );
}
