import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import { useAuth } from "../AuthContext.jsx";
import Logo from "../components/Logo.jsx";

export default function Login() {
  const [modo, setModo] = useState("cliente"); // 'cliente' | 'admin'
  const [cpf, setCpf] = useState(() => localStorage.getItem("ultimoCpf") || "");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && user) {
      navigate(role === "admin" ? "/admin" : "/conta", { replace: true });
    }
  }, [user, role, loading]);

  async function entrar(e) {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    try {
      if (modo === "admin") {
        await signInWithEmailAndPassword(auth, email, senha);
      } else {
        const cpfDigits = cpf.replace(/\D/g, "");
        await signInWithEmailAndPassword(auth, `${cpfDigits}@mercadinho.app`, cpfDigits);
        localStorage.setItem("ultimoCpf", cpfDigits);
      }
    } catch {
      setErro("Dados inválidos. Confira e tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="tela-login">
      <div className="card-login">
        <Logo size={72} />
        <h1>Mercadinho da Granja</h1>

        <div className="tabs">
          <button className={modo === "cliente" ? "tab ativo" : "tab"} onClick={() => setModo("cliente")}>
            Sou cliente
          </button>
          <button className={modo === "admin" ? "tab ativo" : "tab"} onClick={() => setModo("admin")}>
            Sou admin
          </button>
        </div>

        <form onSubmit={entrar}>
          {modo === "cliente" ? (
            <input placeholder="CPF" value={cpf} onChange={(e) => setCpf(e.target.value)} required />
          ) : (
            <>
              <input type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input type="password" placeholder="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} required />
            </>
          )}
          {erro && <p className="erro">{erro}</p>}
          <button className="btn-primario" disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
