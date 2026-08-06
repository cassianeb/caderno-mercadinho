import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import Login from "./pages/Login.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import ClienteDetalhe from "./pages/ClienteDetalhe.jsx";
import ClienteDashboard from "./pages/ClienteDashboard.jsx";
import NovoPedido from "./pages/NovoPedido.jsx";

function Private({ role: required, children }) {
  const { user, role, loading } = useAuth();
  if (loading) return <div className="center">Carregando...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role !== required) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/admin"
        element={
          <Private role="admin">
            <AdminDashboard />
          </Private>
        }
      />
      <Route
        path="/admin/cliente/:id"
        element={
          <Private role="admin">
            <ClienteDetalhe />
          </Private>
        }
      />
      <Route
        path="/conta"
        element={
          <Private role="cliente">
            <ClienteDashboard />
          </Private>
        }
      />
      <Route
        path="/conta/pedido"
        element={
          <Private role="cliente">
            <NovoPedido />
          </Private>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
