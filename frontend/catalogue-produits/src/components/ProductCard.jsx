// Importe le lien interne vers la fiche détaillée du produit.
import { Link } from 'react-router-dom';
// Importe le hook qui expose les actions du panier.
import { useCart } from '../context/CartContext';
// Importe le cœur des favoris.
import FavoriteButton from './FavoriteButton';

// Présente un produit dans une carte du catalogue.
export default function ProductCard({ product }) {
  const { addToCart } = useCart();

  return (
    <div className="card">
      <img src={product.thumbnail} alt={product.title} />
      <h3>{product.title}</h3>
      <p className="price">{product.price} DH</p>
      {/* Note moyenne et nombre d'avis (partie 3). */}
      {product.ratingCount > 0 && (
        <p className="rating">★ {product.rating} ({product.ratingCount} avis)</p>
      )}
      <div className="card-actions">
        <Link to={`/produits/${product.id}`}>Détails</Link>
        <button onClick={() => addToCart(product)}>Ajouter</button>
        <FavoriteButton product={product} />
      </div>
    </div>
  );
}