import { createContext, useCallback, useContext, useMemo, useState } from "react";
import axios from "axios";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  // Held in memory only, so a refresh logs the owner out.
  const [token, setToken] = useState(null);
  const [username, setUsername] = useState("");

  const logout = useCallback(() => {
    setToken(null);
    setUsername("");
  }, []);

  const api = useMemo(() => {
    const instance = axios.create({ baseURL: BASE, timeout: 30000 });
    instance.interceptors.request.use((cfg) => {
      if (token) cfg.headers.Authorization = `Bearer ${token}`;
      return cfg;
    });
    instance.interceptors.response.use(
      (r) => r,
      (err) => {
        if (err.response?.status === 401 && token) logout();
        return Promise.reject(err);
      }
    );
    return instance;
  }, [token, logout]);

  const login = async (user, pass) => {
    const res = await axios.post(
      `${BASE}/api/admin/login`,
      { username: user, password: pass },
      { timeout: 30000 }
    );
    setToken(res.data.token);
    setUsername(res.data.username);
  };

  return (
    <AuthContext.Provider value={{ token, username, api, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}