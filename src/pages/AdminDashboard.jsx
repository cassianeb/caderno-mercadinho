import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, doc, onSnapshot, orderBy, query, setDoc, addDoc, deleteDoc } from "firebase/firestore";
import { db, criarContaCliente } from "../firebase";
import { useAuth } from "../AuthContext.jsx";
import Logo from "../components/Logo.jsx";

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [clientes, setClientes] = useState([]);
  const [busca, setBusca] = useState("");
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [produtos, setProdutos] = useState([]);
  const [prodNome, setProdNome] = useState("");
  const [prodValor, setProdValor] = useState("");
  const [prodCategoria, setProdCategoria] = useState("");
  const [aba, setAba] = useState("clientes"); // 'clientes' | 'produtos'

  useEffect(() => {
    const q = query(collection(db, "clientes"), orderBy("nome"));
    return onSnapshot(q, (snap) => setClientes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, []);

  useEffect(() => {
    const q = query(collection(db, "produtos"), orderBy("nome"));
    return onSnapshot(q, (snap) => setProdutos(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, []);

  async function cadastrarProduto(e) {
    e.preventDefault();
    const v = parseFloat(prodValor.replace(",", "."));
    if (!prodNome || !v) return;
    await addDoc(collection(db, "produtos"), { nome: prodNome, valor: v, categoria: prodCategoria || "Geral" });
    setProdNome("");
    setProdValor("");
    setProdCategoria("");
  }

  async function cadastrar(e) {
    e.preventDefault();
    setErro("");
    setOk("");
    const cpfDigits = cpf.replace(/\D/g, "");
    if (cpfDigits.length !== 11) {
      setErro("CPF deve ter 11 dígitos.");
      return;
    }
    setSalvando(true);
    try {
      await criarContaCliente(cpfDigits, cpfDigits);
      await setDoc(doc(db, "clientes", cpfDigits), {
        nome, cpf: cpfDigits, telefone: telefone.replace(/\D/g, ""), saldo: 0,
      });
      setOk("Cliente cadastrado. O cliente acessa só com o CPF.");
      setNome("");
      setCpf("");
      setTelefone("");
    } catch (err) {
      setErro(err.code === "auth/email-already-in-use" ? "CPF já cadastrado." : "Erro ao cadastrar.");
    } finally {
      setSalvando(false);
    }
  }

  const filtrados = clientes.filter(
    (c) => c.nome?.toLowerCase().includes(busca.toLowerCase()) || c.cpf?.includes(busca)
  );

  function exportarCsv() {
    const linhas = [["Nome", "CPF", "Telefone", "Saldo devedor"]];
    clientes.forEach((c) => linhas.push([c.nome, c.cpf, c.telefone || "", Number(c.saldo || 0).toFixed(2)]));
    const total = clientes.reduce((s, c) => s + Number(c.saldo || 0), 0);
    linhas.push([]);
    linhas.push(["Total devido", "", "", total.toFixed(2)]);
    const csv = linhas.map((l) => l.map((v) => `"${v}"`).join(";")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mercadinho-relatorio-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="pagina">
      <header className="topo">
        <Logo size={36} />
        <h2>Painel do Admin</h2>
        <button className="btn-secundario" onClick={logout}>Sair</button>
      </header>

      <div className="tabs" style={{ marginBottom: 16 }}>
        <button className={aba === "clientes" ? "tab ativo" : "tab"} onClick={() => setAba("clientes")}>
          Clientes
        </button>
        <button className={aba === "produtos" ? "tab ativo" : "tab"} onClick={() => setAba("produtos")}>
          Produtos
        </button>
      </div>

      {aba === "clientes" && (
        <>
          <section className="painel">
            <h3>Novo cliente</h3>
            <form className="form-linha" onSubmit={cadastrar}>
              <input placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
              <input placeholder="CPF (só números)" value={cpf} onChange={(e) => setCpf(e.target.value)} required />
              <input placeholder="WhatsApp (com DDD, opcional)" value={telefone} onChange={(e) => setTelefone(e.target.value)} />
              <button className="btn-primario" disabled={salvando}>{salvando ? "Salvando..." : "Cadastrar"}</button>
            </form>
            {erro && <p className="erro">{erro}</p>}
            {ok && <p className="sucesso">{ok}</p>}
          </section>

          <section className="painel">
            <h3>Clientes</h3>
            <input className="busca" placeholder="Buscar por nome ou CPF" value={busca} onChange={(e) => setBusca(e.target.value)} />
            <ul className="lista-clientes">
              {filtrados.map((c) => (
                <li key={c.id}>
                  <Link to={`/admin/cliente/${c.id}`}>
                    <span>{c.nome}</span>
                    <span className={`saldo ${c.saldo > 0 ? "devendo" : ""}`}>
                      R$ {Number(c.saldo || 0).toFixed(2)}
                    </span>
                  </Link>
                </li>
              ))}
              {filtrados.length === 0 && <p className="vazio">Nenhum cliente encontrado.</p>}
            </ul>
            <button className="btn-secundario" style={{ marginTop: 12, width: "100%" }} onClick={exportarCsv}>
              Exportar relatório (CSV)
            </button>
          </section>
        </>
      )}

      {aba === "produtos" && (
        <section className="painel">
          <h3>Produtos</h3>
          <form className="form-linha" onSubmit={cadastrarProduto}>
            <input placeholder="Nome do produto" value={prodNome} onChange={(e) => setProdNome(e.target.value)} required />
            <input placeholder="Categoria (ex: Bebidas)" value={prodCategoria} onChange={(e) => setProdCategoria(e.target.value)} list="categorias-existentes" />
            <datalist id="categorias-existentes">
              {[...new Set(produtos.map((p) => p.categoria || "Geral"))].map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <input placeholder="Valor (R$)" value={prodValor} onChange={(e) => setProdValor(e.target.value)} required />
            <button className="btn-primario">Adicionar</button>
          </form>

          {Object.entries(
            produtos.reduce((grupos, p) => {
              const cat = p.categoria || "Geral";
              (grupos[cat] = grupos[cat] || []).push(p);
              return grupos;
            }, {})
          ).map(([categoria, itens]) => (
            <div key={categoria} style={{ marginTop: 16 }}>
              <p style={{ fontSize: 13, color: "var(--texto-suave)", fontWeight: 700, margin: "0 0 6px" }}>{categoria}</p>
              <ul className="lista-compras">
                {itens.map((p) => (
                  <li key={p.id}>
                    <span>{p.nome}</span>
                    <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      R$ {Number(p.valor).toFixed(2)}
                      <button className="btn-secundario" onClick={() => deleteDoc(doc(db, "produtos", p.id))}>×</button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {produtos.length === 0 && <p className="vazio">Nenhum produto cadastrado.</p>}
        </section>
      )}
    </div>
  );
}
