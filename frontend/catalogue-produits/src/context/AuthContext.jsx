// Importe les outils React nécessaires au contexte.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
// Importe la navigation pour rediriger après un 401.
import { useNavigate } from 'react-router-dom';
// Importe les appels d'authentification de l'API.
import * as api from '../services/api';
// Importe le fournisseur des favoris (partie 3).
import { FavoritesProvider } from './FavoritesContext';

// Crée le contexte d'authentification.
const AuthContext = createContext();

// Fournit l'utilisateur connecté et les actions de connexion à toute l'application.
export function AuthProvider({ children }) {
  // Utilisateur connecté (null si personne).
  const [user, setUser] = useState(null);
  // Vrai pendant la vérification du jeton au chargement de la page.
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));
  const navigate = useNavigate();

  // Supprime le jeton et vide l'utilisateur.
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  // Sur un 401 de l'API : déconnexion automatique puis redirection vers /login.
  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      logout();
      navigate('/login', { replace: true });
    });
  }, [logout, navigate]);

  // Au chargement : si un jeton existe, récupère l'utilisateur avec /auth/me.
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .getMe()
      .then((res) => setUser(res.user))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  // Connexion : appelle l'API, garde le jeton et l'utilisateur.
  const login = async (email, password) => {
    const res = await api.login(email, password);
    localStorage.setItem('token', res.token);
    setUser(res.user);
    return res.user;
  };

  // Inscription : crée le compte et connecte directement l'utilisateur.
  const register = async (nom, email, password) => {
    const res = await api.register(nom, email, password);
    localStorage.setItem('token', res.token);
    setUser(res.user);
    return res.user;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {/* Les favoris dépendent de l'utilisateur connecté. */}
      <FavoritesProvider user={user}>{children}</FavoritesProvider>
    </AuthContext.Provider>
  );
}

// Donne accès au contexte d'authentification.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}