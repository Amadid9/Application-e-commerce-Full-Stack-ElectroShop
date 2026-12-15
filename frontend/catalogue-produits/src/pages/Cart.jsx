
// Importe l'état local React.
import { useState } from 'react';
// Importe la navigation.
import { useNavigate } from 'react-router-dom';
// Importe le panier et l'utilisateur connecté.
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
// Importe l'appel de création de commande.
import { createOrder } from '../services/api';

// Affiche le panier et permet de passer commande.
export default function Cart() {
  const { items, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Envoie la commande à l'API : seulement les identifiants et les quantités.
  const handleOrder = async () => {
    // Pas connecté : connexion d'abord, puis retour au panier.
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/panier' } } });
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await createOrder(items.map((i) => ({ productId: i.id, quantity: i.quantity })));
      // Commande enregistrée : on vide le panier et on affiche les commandes.
      clearCart();
      navigate('/commandes', { state: { success: 'Commande enregistrée avec succès.' } });
    } catch (err) {
      // 400 : stock insuffisant ou données invalides, 404 : produit supprimé.
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) return <p className="page">Votre panier est vide.</p>;

  return (
    <div className="page">
      <h1>Mon panier</h1>
      {items.map((item) => (
        <div key={item.id} className="cart-item">
          <img src={item.thumbnail || undefined} alt={item.title} width="60" />
          <span>{item.title}</span>
          <span>{item.price} DH</span>
          <input
            type="number"
            min="1"
            value={item.quantity}
            onChange={(e) => {
              // Ignore le champ vide pendant la saisie (évite de supprimer l'article).
              if (e.target.value === '') return;
              updateQuantity(item.id, Number(e.target.value));
            }}
          />
          <button onClick={() => removeFromCart(item.id)}>Supprimer</button>
        </div>
      ))}
      <h3>Total articles : {totalItems}</h3>
      <h3>Montant estimé : {totalPrice.toFixed(2)} DH</h3>
      {/* Rappel : le prix final est calculé par le serveur. */}
      <p className="note">Le montant final est recalculé par le serveur à partir des prix en base.</p>
      <button onClick={handleOrder} disabled={submitting}>
        {submitting ? 'Envoi...' : user ? 'Valider la commande' : 'Se connecter pour commander'}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}