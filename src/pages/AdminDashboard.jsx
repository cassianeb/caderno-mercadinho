import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, doc, onSnapshot, orderBy, query, setDoc } from "firebase/firestore";
import { db, criarContaCliente } from "../firebase";
import { useAuth } from "../AuthContext.jsx";
import Logo from "../components/Logo.jsx";

export default function AdminDashboard() {
  const { logout } = useAuth();
  const [clientes, setClientes] = useState([]);
  const [busca, setBusca] = useState("");
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "clientes"), orderBy("nome"));
    return onSnapshot(q, (snap) => setClientes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, []);

  async function cadastrar(e) {
    e.preventDefault();
    setErro("");
    setOk("");
    const cpfDigits = cpf.replace(/\D/g, "");
    if (cpfDigits.length !== 11) {
      setErro("CPF deve ter 11 dígitos.");
      return;
    }
    const senhaInicial = cpfDigits.slice(0, 6);
    setSalvando(true);
    try {
      await criarContaCliente(cpfDigits, senhaInicial);
      await setDoc(doc(db, "clientes", cpfDigits), { nome, cpf: cpfDigits, saldo: 0 });
      setOk(`Cliente cadastrado. Senha inicial: ${senhaInicial}`);
      setNome("");
      setCpf("");
    } catch (err) {
      setErro(err.code === "auth/email-already-in-use" ? "CPF já cadastrado." : "Erro ao cadastrar.");
    } finally {
      setSalvando(false);
    }
  }

  const filtrados = clientes.filter(
    (c) => c.nome?.toLowerCase().includes(busca.toLowerCase()) || c.cpf?.includes(busca)
  );

  return (
    <div className="pagina">
      <header className="topo">
        <Logo size={36} />
        <h2>Painel do Admin</h2>
        <button className="btn-secundario" onClick={logout}>Sair</button>
      </header>

      <section className="painel">
        <h3>Novo cliente</h3>
        <form className="form-linha" onSubmit={cadastrar}>
          <input placeholder="Nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
          <input placeholder="CPF (só números)" value={cpf} onChange={(e) => setCpf(e.target.value)} required />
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
      </section>
    </div>
  );
}
