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
  const [categoriaAtiva, setCategoriaAtiva] = useState("Todos");
  const [carrinho, setCarrinho] = useState({}); // { nome: { valor, qtd } }
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);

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
  const qtdTotal = itens.reduce((s, i) => s + i.qtd, 0);

  const categorias = ["Todos", ...new Set(produtos.map((p) => p.categoria || "Geral"))];
  const produtosVisiveis = categoriaAtiva === "Todos"
    ? produtos
    : produtos.filter((p) => (p.categoria || "Geral") === categoriaAtiva);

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
    <div className="pagina" style={{ paddingBottom: itens.length > 0 ? 110 : 24 }}>
      <header className="topo">
        <Link to="/conta" className="voltar">← Voltar</Link>
        <h2>Novo pedido</h2>
        <span />
      </header>

      {categorias.length > 1 && (
        <div className="categoria-chips">
          {categorias.map((cat) => (
            <button
              key={cat}
              className={cat === categoriaAtiva ? "chip ativo" : "chip"}
              onClick={() => setCategoriaAtiva(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="grade-produtos">
        {produtosVisiveis.map((p) => {
          const qtd = carrinho[p.nome]?.qtd || 0;
          return (
            <div key={p.nome} className={qtd > 0 ? "card-produto no-carrinho" : "card-produto"}>
              <div className="card-produto-info">
                <span className="card-produto-nome">{p.nome}</span>
                <span className="card-produto-preco">R$ {Number(p.valor).toFixed(2)}</span>
              </div>
              <span className="stepper">
                <button type="button" onClick={() => alterarQtd(p, -1)} disabled={qtd === 0}>−</button>
                <strong>{qtd}</strong>
                <button type="button" onClick={() => alterarQtd(p, 1)}>+</button>
              </span>
            </div>
          );
        })}
        {produtosVisiveis.length === 0 && <p className="vazio">Nenhum produto nessa categoria.</p>}
      </div>

      {itens.length > 0 && (
        <div className="barra-carrinho">
          {carrinhoAberto && (
            <ul className="resumo-carrinho">
              {itens.map((i) => (
                <li key={i.nome}>
                  <span>{i.qtd}x {i.nome}</span>
                  <span>R$ {(i.valor * i.qtd).toFixed(2)}</span>
                </li>
              ))}
            </ul>
          )}
          {erro && <p className="erro" style={{ padding: "0 16px" }}>{erro}</p>}
          <div className="barra-carrinho-linha">
            <button className="resumo-toggle" onClick={() => setCarrinhoAberto((v) => !v)}>
              {qtdTotal} {qtdTotal === 1 ? "item" : "itens"} · R$ {total.toFixed(2)} {carrinhoAberto ? "▾" : "▸"}
            </button>
            <button className="btn-primario" onClick={enviarPedido} disabled={enviando} style={{ width: "auto", padding: "12px 20px" }}>
              {enviando ? "Enviando..." : "Enviar pedido"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
