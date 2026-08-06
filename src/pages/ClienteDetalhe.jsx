import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  collection, doc, addDoc, onSnapshot, orderBy, query,
  serverTimestamp, updateDoc, increment, getDoc,
} from "firebase/firestore";
import { db } from "../firebase";

export default function ClienteDetalhe() {
  const { id } = useParams();
  const [cliente, setCliente] = useState(null);
  const [compras, setCompras] = useState([]);
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [tipo, setTipo] = useState("compra"); // 'compra' | 'pagamento'
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    getDoc(doc(db, "clientes", id)).then((s) => setCliente({ id: s.id, ...s.data() }));
    const q = query(collection(db, "clientes", id, "compras"), orderBy("data", "desc"));
    return onSnapshot(q, (snap) => setCompras(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, [id]);

  async function lancar(e) {
    e.preventDefault();
    const v = parseFloat(valor.replace(",", "."));
    if (!v || v <= 0) return;
    const delta = tipo === "compra" ? v : -v;
    setSalvando(true);
    try {
      await addDoc(collection(db, "clientes", id, "compras"), {
        descricao: descricao || (tipo === "compra" ? "Compra" : "Pagamento"),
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

  return (
    <div className="pagina">
      <header className="topo">
        <Link to="/admin" className="voltar">← Voltar</Link>
        <h2>{cliente?.nome || "..."}</h2>
        <span />
      </header>

      <section className="painel destaque">
        <p>Saldo devedor</p>
        <strong className={cliente?.saldo > 0 ? "devendo" : ""}>
          R$ {Number(cliente?.saldo || 0).toFixed(2)}
        </strong>
      </section>

      <section className="painel">
        <h3>Novo lançamento</h3>
        <form className="form-linha" onSubmit={lancar}>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="compra">Compra (soma)</option>
            <option value="pagamento">Pagamento (abate)</option>
          </select>
          <input placeholder="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          <input placeholder="Valor (R$)" value={valor} onChange={(e) => setValor(e.target.value)} required />
          <button className="btn-primario" disabled={salvando}>{salvando ? "Salvando..." : "Lançar"}</button>
        </form>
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
