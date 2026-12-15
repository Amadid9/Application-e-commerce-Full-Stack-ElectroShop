// Contexte des favoris : liste chargée une fois et partagée par toute l'application.
import { createContext, useContext, useEffect, useState } from 'react';
import { getFavorites, addFavorite, removeFavorite } from '../services/api';

// Valeur par défaut : sans fournisseur (tests), le cœur est simplement masqué.
const FavoritesContext = createContext({
  enabled: false,
  favorites: [],
  isFavorite: () => false,
  toggleFavorite: async () => {},
});

// Reçoit l'utilisateur connecté depuis AuthProvider.
export function FavoritesProvider({ user, children }) {
  const [favorites, setFavorites] = useState([]);

  // Recharge les favoris à chaque connexion.
  useEffect(() => {
    if (!user) return;
    getFavorites().then(setFavorites).catch(() => setFavorites([]));
  }, [user]);

  // Déconnecté : aucune liste affichée.
  const list = user ? favorites : [];
  const isFavorite = (id) => list.some((f) => f.id === id);

  // Ajoute ($addToSet côté API) ou retire ($pull) puis met à jour la liste locale.
  const toggleFavorite = async (product) => {
    if (isFavorite(product.id)) {
      await removeFavorite(product.id);
      setFavorites((prev) => prev.filter((f) => f.id !== product.id));
    } else {
      await addFavorite(product.id);
      setFavorites((prev) => [...prev, product]);
    }
  };

  return (
    <FavoritesContext.Provider value={{ enabled: Boolean(user), favorites: list, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFavorites() {
  return useContext(FavoritesContext);
}