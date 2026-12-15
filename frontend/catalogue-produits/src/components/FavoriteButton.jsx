// Cœur qui ajoute ou retire un produit des favoris (visible seulement connecté).
import { useState } from 'react';
import { useFavorites } from '../context/FavoritesContext';

export default function FavoriteButton({ product }) {
  const { enabled, isFavorite, toggleFavorite } = useFavorites();
  const [busy, setBusy] = useState(false);

  if (!enabled) return null;
  const active = isFavorite(product.id);

  const handleClick = async () => {
    setBusy(true);
    try {
      await toggleFavorite(product);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className={`fav-btn${active ? ' active' : ''}`}
      onClick={handleClick}
      disabled={busy}
      aria-label={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    >
      {active ? '♥' : '♡'}
    </button>
  );
}