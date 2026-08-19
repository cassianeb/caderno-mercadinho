import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, collectionGroup, doc, onSnapshot, orderBy, query, where, setDoc, addDoc, deleteDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db, criarContaCliente } from "../firebase";
import { comprimirImagem } from "../utils.js";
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
  const [aba, setAba] = useState("pedidos"); // 'pedidos' | 'clientes' | 'produtos' | 'banners'
  const [editandoId, setEditandoId] = useState(null);
  const [editNome, setEditNome] = useState("");
  const [editValor, setEditValor] = useState("");
  const [editCategoria, setEditCategoria] = useState("");
  const [pedidos, setPedidos] = useState([]);
  const [marcados, setMarcados] = useState({}); // { pedidoId: [bool,...] }
  const [banners, setBanners] = useState([]);
  const [enviandoBanner, setEnviandoBanner] = useState(false);

  useEffect(() => {
    const q = query(collectionGroup(db, "pedidos"), where("status", "==", "pendente"));
    return onSnapshot(q, (snap) => {
      const lista = snap.docs.map((d) => ({ id: d.id, clienteId: d.ref.parent.parent.id, ...d.data() }));
      setPedidos(lista);
      setMarcados((m) => {
        const novo = { ...m };
        lista.forEach((p) => { if (!novo[p.id]) novo[p.id] = p.itens.map(() => true); });
        return novo;
      });
    });
  }, []);

  function toggleItem(pedidoId, idx) {
    setMarcados((m) => ({ ...m, [pedidoId]: m[pedidoId].map((v, i) => (i === idx ? !v : v)) }));
  }

  async function confirmarPedido(pedido) {
    const checks = marcados[pedido.id] || pedido.itens.map(() => true);
    const itensOk = pedido.itens.filter((_, i) => checks[i]);
    const pedidoRef = doc(db, "clientes", pedido.clienteId, "pedidos", pedido.id);
    if (itensOk.length === 0) {
      await deleteDoc(pedidoRef);
      return;
    }
    const total = itensOk.reduce((s, i) => s + i.valor * i.qtd, 0);
    const descricao = itensOk.map((i) => `${i.qtd}x ${i.nome}`).join(", ");
    await addDoc(collection(db, "clientes", pedido.clienteId, "compras"), {
      descricao: `Pedido: ${descricao}`,
      valor: total,
      data: serverTimestamp(),
    });
    await updateDoc(doc(db, "clientes", pedido.clienteId), { saldo: increment(total) });
    await deleteDoc(pedidoRef);
  }

  async function recusarPedido(pedido) {
    await deleteDoc(doc(db, "clientes", pedido.clienteId, "pedidos", pedido.id));
  }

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

  function iniciarEdicao(p) {
    setEditandoId(p.id);
    setEditNome(p.nome);
    setEditValor(String(p.valor));
    setEditCategoria(p.categoria || "Geral");
  }

  async function salvarEdicao(id) {
    const v = parseFloat(editValor.replace(",", "."));
    if (!editNome || !v) return;
    await updateDoc(doc(db, "produtos", id), { nome: editNome, valor: v, categoria: editCategoria || "Geral" });
    setEditandoId(null);
  }

  useEffect(() => {
    const q = query(collection(db, "banners"), orderBy("criadoEm", "desc"));
    return onSnapshot(q, (snap) => setBanners(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, []);

  async function enviarBanner(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setEnviandoBanner(true);
    try {
      const url = await comprimirImagem(arquivo);
      await addDoc(collection(db, "banners"), { url, criadoEm: serverTimestamp() });
    } catch (err) {
      console.error(err);
      alert("Não foi possível enviar essa imagem: " + (err?.message || err));
    } finally {
      setEnviandoBanner(false);
      e.target.value = "";
    }
  }

  async function excluirBanner(banner) {
    await deleteDoc(doc(db, "banners", banner.id));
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
        <button className={aba === "pedidos" ? "tab ativo" : "tab"} onClick={() => setAba("pedidos")}>
          Pedidos {pedidos.length > 0 && <span className="badge-contador">{pedidos.length}</span>}
        </button>
        <button className={aba === "clientes" ? "tab ativo" : "tab"} onClick={() => setAba("clientes")}>
          Clientes
        </button>
        <button className={aba === "produtos" ? "tab ativo" : "tab"} onClick={() => setAba("produtos")}>
          Produtos
        </button>
        <button className={aba === "banners" ? "tab ativo" : "tab"} onClick={() => setAba("banners")}>
          Banners
        </button>
      </div>

      {aba === "pedidos" && (
        <section className="painel">
          <h3>Pedidos pendentes</h3>
          {pedidos.map((p) => {
            const c = clientes.find((cl) => cl.id === p.clienteId);
            return (
              <div key={p.id} className="pedido-card">
                <p className="pedido-cliente">{c?.nome || p.clienteId}</p>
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
                  <button className="btn-secundario" onClick={() => recusarPedido(p)}>Recusar</button>
                </div>
              </div>
            );
          })}
          {pedidos.length === 0 && <p className="vazio">Nenhum pedido pendente no momento.</p>}
        </section>
      )}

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
            <div key={categoria} style={{ marginTop: 18 }}>
              <p className="rotulo-categoria">{categoria}</p>
              <div className="grade-produtos">
                {itens.map((p) =>
                  editandoId === p.id ? (
                    <div key={p.id} className="card-produto card-produto-editando">
                      <input value={editNome} onChange={(e) => setEditNome(e.target.value)} placeholder="Nome" />
                      <input value={editCategoria} onChange={(e) => setEditCategoria(e.target.value)} placeholder="Categoria" />
                      <input value={editValor} onChange={(e) => setEditValor(e.target.value)} placeholder="Valor" />
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="btn-primario" onClick={() => salvarEdicao(p.id)}>Salvar</button>
                        <button className="btn-secundario" onClick={() => setEditandoId(null)}>Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <div key={p.id} className="card-produto">
                      <div className="card-produto-info">
                        <span className="card-produto-nome">{p.nome}</span>
                        <span className="card-produto-preco">R$ {Number(p.valor).toFixed(2)}</span>
                      </div>
                      <span style={{ display: "flex", gap: 6 }}>
                        <button className="btn-icone" onClick={() => iniciarEdicao(p)} title="Editar">✏️</button>
                        <button className="btn-icone" onClick={() => deleteDoc(doc(db, "produtos", p.id))} title="Excluir">🗑️</button>
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          ))}
          {produtos.length === 0 && <p className="vazio">Nenhum produto cadastrado.</p>}
        </section>
      )}

      {aba === "banners" && (
        <section className="painel">
          <h3>Banners promocionais</h3>
          <p style={{ fontSize: 13, color: "var(--texto-suave)", marginTop: -6, marginBottom: 14 }}>
            Aparecem em carrossel na tela do cliente. Use imagens na horizontal (ex: 1200x600).
          </p>
          <label className="btn-primario" style={{ display: "block", textAlign: "center", cursor: "pointer" }}>
            {enviandoBanner ? "Enviando..." : "+ Adicionar banner"}
            <input type="file" accept="image/*" onChange={enviarBanner} disabled={enviandoBanner} style={{ display: "none" }} />
          </label>

          <div className="grade-banners">
            {banners.map((b) => (
              <div key={b.id} className="banner-item">
                <img src={b.url} alt="Banner" />
                <button className="btn-icone banner-excluir" onClick={() => excluirBanner(b)} title="Excluir">🗑️</button>
              </div>
            ))}
          </div>
          {banners.length === 0 && <p className="vazio">Nenhum banner cadastrado ainda.</p>}
        </section>
      )}
    </div>
  );
}
