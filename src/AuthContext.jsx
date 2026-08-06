import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null); // 'admin' | 'cliente' | null
  const [cliente, setCliente] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      setLoading(true);
      if (!u) {
        setUser(null);
        setRole(null);
        setCliente(null);
        setLoading(false);
        return;
      }
      setUser(u);
      const adminSnap = await getDoc(doc(db, "admins", u.uid));
      if (adminSnap.exists()) {
        setRole("admin");
        setCliente(null);
      } else {
        const cpf = (u.email || "").split("@")[0];
        const cSnap = await getDoc(doc(db, "clientes", cpf));
        setRole("cliente");
        setCliente(cSnap.exists() ? { id: cpf, ...cSnap.data() } : null);
      }
      setLoading(false);
    });
  }, []);

  return (
    <AuthCtx.Provider value={{ user, role, cliente, loading, logout: () => signOut(auth) }}>
      {children}
    </AuthCtx.Provider>
  );
}
