import { Link } from 'react-router-dom';
import { useFavorites } from '../context/FavoritesContext';
import ProductCard from '../components/ProductCard';

export default function Favorites() {
  const { favorites } = useFavorites();

  return (
    <div className="page favorites-page">
      <div className="favorites-header">
        <div>
          <span className="favorites-badge">Sélection personnelle</span>
          <h1>Mes favoris</h1>
        </div>

        {favorites.length > 0 && (
          <span className="favorites-count">
            {favorites.length} {favorites.length > 1 ? 'produits' : 'produit'}
          </span>
        )}
      </div>

      {favorites.length === 0 ? (
        <div className="favorites-empty">
          <div className="favorites-empty-icon" aria-hidden="true"></div>
          <h2>Aucun favori pour l'instant</h2>
          <p>
            Ajoutez des articles à votre liste de favoris 
          </p>
          <Link to="/produits" className="btn">
            Parcourir le catalogue
          </Link>
        </div>
      ) : (
        <div className="grid">
          {favorites.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}