import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  collection, doc, addDoc, onSnapshot, orderBy, query,
  serverTimestamp, updateDoc, increment, getDoc, getDocs, deleteDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { formatarData } from "../utils.js";

function linkWhatsAppCliente(telefone, mensagem) {
  if (!telefone) return null;
  const numero = telefone.startsWith("55") ? telefone : `55${telefone}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}

export default function ClienteDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cliente, setCliente] = useState(null);
  const [compras, setCompras] = useState([]);
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [tipo, setTipo] = useState("compra"); // 'compra' | 'pagamento' | 'desconto'
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [produtos, setProdutos] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [marcados, setMarcados] = useState({}); // { pedidoId: { itemIndex: bool } }

  useEffect(() => {
    getDoc(doc(db, "clientes", id)).then((s) => setCliente({ id: s.id, ...s.data() }));
    const q = query(collection(db, "clientes", id, "compras"), orderBy("data", "desc"));
    const unsub = onSnapshot(q, (snap) => setCompras(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
    getDocs(collection(db, "produtos")).then((snap) => setProdutos(snap.docs.map((d) => d.data())));
    const unsubPedidos = onSnapshot(collection(db, "clientes", id, "pedidos"), (snap) => {
      const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setPedidos(lista);
      setMarcados((m) => {
        const novo = { ...m };
        lista.forEach((p) => {
          if (!novo[p.id]) novo[p.id] = p.itens.map(() => true);
        });
        return novo;
      });
    });
    return () => { unsub(); unsubPedidos(); };
  }, [id]);

  function toggleItem(pedidoId, idx) {
    setMarcados((m) => ({
      ...m,
      [pedidoId]: m[pedidoId].map((v, i) => (i === idx ? !v : v)),
    }));
  }

  async function confirmarPedido(pedido) {
    const checks = marcados[pedido.id] || pedido.itens.map(() => true);
    const itensOk = pedido.itens.filter((_, i) => checks[i]);
    if (itensOk.length === 0) {
      await deleteDoc(doc(db, "clientes", id, "pedidos", pedido.id));
      return;
    }
    const total = itensOk.reduce((s, i) => s + i.valor * i.qtd, 0);
    const descricao = itensOk.map((i) => `${i.qtd}x ${i.nome}`).join(", ");
    await addDoc(collection(db, "clientes", id, "compras"), {
      descricao: `Pedido: ${descricao}`,
      valor: total,
      data: serverTimestamp(),
    });
    await updateDoc(doc(db, "clientes", id), { saldo: increment(total) });
    setCliente((c) => ({ ...c, saldo: (c?.saldo || 0) + total }));
    await deleteDoc(doc(db, "clientes", id, "pedidos", pedido.id));
  }

  async function recusarPedido(pedidoId) {
    await deleteDoc(doc(db, "clientes", id, "pedidos", pedidoId));
  }

  function onDescricaoChange(v) {
    setDescricao(v);
    const p = produtos.find((p) => p.nome.toLowerCase() === v.toLowerCase());
    if (p && tipo === "compra") setValor(String(p.valor));
  }

  async function lancar(e) {
    e.preventDefault();
    const v = parseFloat(valor.replace(",", "."));
    if (!v || v <= 0) return;
    const delta = tipo === "compra" ? v : -v;
    const rotulo = { compra: "Compra", pagamento: "Pagamento", desconto: "Desconto" }[tipo];
    setSalvando(true);
    try {
      await addDoc(collection(db, "clientes", id, "compras"), {
        descricao: descricao || rotulo,
        valor: delta,
        data: serverTimestamp(),
      });
      await updateDoc(doc(db, "clientes", id), { saldo: increment(delta) });
      setCliente((c) => ({ ...c, saldo: (c?.saldo || 0) + delta }));
      setDescricao("");
      setValor("");
    } finally {
      setSalvando(false);
    }
  }

  async function quitarTudo() {
    const saldoAtual = cliente?.saldo || 0;
    if (saldoAtual <= 0) return;
    const delta = -saldoAtual;
    setSalvando(true);
    try {
      await addDoc(collection(db, "clientes", id, "compras"), {
        descricao: "Pagamento total",
        valor: delta,
        data: serverTimestamp(),
      });
      await updateDoc(doc(db, "clientes", id), { saldo: increment(delta) });
      setCliente((c) => ({ ...c, saldo: 0 }));
    } finally {
      setSalvando(false);
    }
  }

  async function excluirCliente() {
    if (!confirm(`Excluir ${cliente?.nome}? Isso apaga todo o histórico dele. Essa ação não pode ser desfeita.`)) return;
    setExcluindo(true);
    try {
      const snap = await getDocs(collection(db, "clientes", id, "compras"));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      await deleteDoc(doc(db, "clientes", id));
      navigate("/admin");
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="pagina">
      <header className="topo">
        <Link to="/admin" className="voltar">← Voltar</Link>
        <h2>{cliente?.nome || "..."}</h2>
        <button className="btn-secundario" onClick={excluirCliente} disabled={excluindo}>
          {excluindo ? "..." : "Excluir"}
        </button>
      </header>

      <section className="painel destaque">
        <p>Saldo devedor</p>
        <strong className={cliente?.saldo > 0 ? "devendo" : ""}>
          R$ {Number(cliente?.saldo || 0).toFixed(2)}
        </strong>
        {cliente?.saldo > 0 && (
          <button className="btn-primario btn-pagar" onClick={quitarTudo} disabled={salvando}>
            {salvando ? "..." : "Quitar conta (pagou tudo)"}
          </button>
        )}
      </section>

      {pedidos.length > 0 && (
        <section className="painel">
          <h3>Pedidos pendentes</h3>
          {pedidos.map((p) => (
            <div key={p.id} className="pedido-card">
              <ul className="lista-compras">
                {p.itens.map((item, idx) => (
                  <li key={idx}>
                    <label className="check-item">
                      <input
                        type="checkbox"
                        checked={marcados[p.id]?.[idx] ?? true}
                        onChange={() => toggleItem(p.id, idx)}
                      />
                      {item.qtd}x {item.nome}
                    </label>
                    <span>R$ {(item.valor * item.qtd).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <div className="pedido-acoes">
                <button className="btn-primario" onClick={() => confirmarPedido(p)}>Confirmar</button>
                <button className="btn-secundario" onClick={() => recusarPedido(p.id)}>Recusar</button>
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="painel">
        <h3>Novo lançamento</h3>
        <form className="form-linha" onSubmit={lancar}>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="compra">Compra (soma)</option>
            <option value="pagamento">Pagamento (abate)</option>
            <option value="desconto">Desconto (abate)</option>
          </select>
          <input
            placeholder="Descrição"
            value={descricao}
            onChange={(e) => onDescricaoChange(e.target.value)}
            list="lista-produtos"
          />
          <datalist id="lista-produtos">
            {produtos.map((p) => (
              <option key={p.nome} value={p.nome} />
            ))}
          </datalist>
          <input placeholder="Valor (R$)" value={valor} onChange={(e) => setValor(e.target.value)} required />
          <button className="btn-primario" disabled={salvando}>{salvando ? "Salvando..." : "Lançar"}</button>
        </form>
      </section>

      <section className="painel">
        <h3>Histórico</h3>
        <ul className="lista-compras">
          {compras.map((c) => {
            const mensagem = c.valor >= 0
              ? `Nota — Mercadinho da Granja:\n${c.descricao}: R$ ${Number(c.valor).toFixed(2)}\n\nSaldo atual: R$ ${Number(cliente?.saldo || 0).toFixed(2)}`
              : `${c.descricao === "Pagamento" ? "Pagamento efetuado" : c.descricao} — o Mercadinho da Granja agradece!`;
            const link = linkWhatsAppCliente(cliente?.telefone, mensagem);
            return (
              <li key={c.id}>
                <span>
                  {c.descricao}
                  <span className="data-lancamento">{formatarData(c.data)}</span>
                </span>
                <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className={c.valor >= 0 ? "valor-compra" : "valor-pagamento"}>
                    {c.valor >= 0 ? "+" : ""}R$ {Number(c.valor).toFixed(2)}
                  </span>
                  {link && (
                    <a href={link} target="_blank" rel="noopener noreferrer" title="Notificar cliente no WhatsApp">
                      💬
                    </a>
                  )}
                </span>
              </li>
            );
          })}
          {compras.length === 0 && <p className="vazio">Nenhum lançamento ainda.</p>}
        </ul>
      </section>
    </div>
  );
}
