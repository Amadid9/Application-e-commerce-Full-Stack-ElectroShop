// Importe les hooks React qui gèrent le chargement et l'état de la page.
import { useEffect, useState } from 'react';
// Importe les outils du routeur pour lire l'id et créer un lien interne.
import { useParams, Link } from 'react-router-dom';
import { getProductById } from '../services/api';
import { useCart } from '../context/CartContext';
import FavoriteButton from '../components/FavoriteButton';
import Reviews from '../components/Reviews';

// Charge et affiche la fiche détaillée du produit demandé, avec ses avis.
export default function ProductDetails() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError(null);
        setProduct(await getProductById(id));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  // Après un avis ajouté ou supprimé : relit la note sans réafficher « Chargement ».
  const refreshRating = () => {
    getProductById(id).then(setProduct).catch(() => {});
  };

  if (loading) return <p className="page">Chargement...</p>;
  if (error) return <p className="page error">Erreur : {error}</p>;

  return (
    <div className="page">
      <div className="details">
        <img src={product.thumbnail} alt={product.title} />
        <div>
          <h1>{product.title} <FavoriteButton product={product} /></h1>
          <p>{product.description}</p>
          <p><strong>Prix :</strong> {product.price} DH</p>
          <p><strong>Catégorie :</strong> {product.category}</p>
          <p><strong>Stock :</strong> {product.stock > 0 ? product.stock : 'Rupture'}</p>
          <p><strong>Note :</strong> {product.rating} / 5 ({product.ratingCount || 0} avis)</p>
          <button onClick={() => addToCart(product)}>Ajouter au panier</button>
          <br />
          <Link to="/produits">← Retour</Link>
        </div>
      </div>
      <Reviews productId={id} onChange={refreshRating} />
    </div>
  );
}