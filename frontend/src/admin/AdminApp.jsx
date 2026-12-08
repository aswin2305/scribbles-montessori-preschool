import { useEffect } from "react";
import { AuthProvider, useAuth } from "./AuthContext.jsx";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";
import "./admin.css";

function Gate() {
  const { token } = useAuth();
  return token ? <Dashboard /> : <Login />;
}

export default function AdminApp() {
  useEffect(() => {
    const previous = document.title;
    document.title = "Admin | Scribbles";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => {
      document.title = previous;
      document.head.removeChild(meta);
    };
  }, []);

  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}