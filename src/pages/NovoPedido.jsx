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
  const [erro, setErro] = useState("");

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
    setErro("");
    setEnviando(true);
    const janela = window.open("", "_blank"); // abre já, dentro do clique, pra não ser bloqueado
    try {
      await addDoc(collection(db, "clientes", cliente.id, "pedidos"), {
        itens,
        total,
        status: "pendente",
        criadoEm: serverTimestamp(),
      });
      const linhas = itens.map((i) => `${i.qtd}x ${i.nome} — R$ ${(i.valor * i.qtd).toFixed(2)}`).join("\n");
      const msg = `Olá! Segue meu pedido, ${cliente.nome}:\n\n${linhas}\n\nTotal: R$ ${total.toFixed(2)}`;
      const url = `https://wa.me/${WHATSAPP_LOJA}?text=${encodeURIComponent(msg)}`;
      if (janela) janela.location.href = url;
      else window.location.href = url;
      navigate("/conta");
    } catch (err) {
      console.error(err);
      if (janela) janela.close();
      setErro("Não foi possível enviar o pedido. Tente de novo.");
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
        {Object.entries(
          produtos.reduce((grupos, p) => {
            const cat = p.categoria || "Geral";
            (grupos[cat] = grupos[cat] || []).push(p);
            return grupos;
          }, {})
        ).map(([categoria, itens]) => (
          <div key={categoria} style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: "var(--texto-suave)", fontWeight: 700, margin: "0 0 6px" }}>{categoria}</p>
            <ul className="lista-compras">
              {itens.map((p) => (
                <li key={p.nome} className="item-pedido">
                  <span>{p.nome} — R$ {Number(p.valor).toFixed(2)}</span>
                  <span className="stepper">
                    <button type="button" className="btn-secundario" onClick={() => alterarQtd(p, -1)}>−</button>
                    <strong>{carrinho[p.nome]?.qtd || 0}</strong>
                    <button type="button" className="btn-secundario" onClick={() => alterarQtd(p, 1)}>+</button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {produtos.length === 0 && <p className="vazio">Nenhum produto disponível ainda.</p>}
      </section>

      {itens.length > 0 && (
        <section className="painel destaque">
          <p>Total do pedido</p>
          <strong>R$ {total.toFixed(2)}</strong>
          {erro && <p className="erro">{erro}</p>}
          <button className="btn-primario btn-pagar" onClick={enviarPedido} disabled={enviando}>
            {enviando ? "Enviando..." : "Enviar pedido pelo WhatsApp"}
          </button>
        </section>
      )}
    </div>
  );
}
