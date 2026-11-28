import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, setAlExpirar } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(Boolean(getToken()));

  const logout = useCallback(() => {
    setToken(null);
    setUsuario(null);
  }, []);

  useEffect(() => {
    setAlExpirar(logout);
    if (!getToken()) return;
    api('/auth/me')
      .then(setUsuario)
      .catch(logout)
      .finally(() => setCargando(false));
  }, [logout]);

  async function login(email, password) {
    const { token, usuario: u } = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(token);
    setUsuario(u);
  }

  const esAdmin = usuario?.rol === 'administrador';
  const esGestor = esAdmin || usuario?.rol === 'responsable';

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, logout, esAdmin, esGestor }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
