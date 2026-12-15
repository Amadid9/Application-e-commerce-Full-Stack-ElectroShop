// Importe les outils React qui créent et lisent un contexte avec état.
import { createContext, useContext, useState } from 'react';

// Crée le contexte qui partagera l'état et les actions du panier.
const CartContext = createContext();

// Maintient le panier et le rend accessible aux composants enfants.
export function CartProvider({ children }) {
  // Initialise le panier avec une liste d'articles vide.
  const [items, setItems] = useState([]);

  // Ajoute un produit ou augmente sa quantité s'il est déjà dans le panier.
  const addToCart = (product) => {
    setItems((prev) => {
      // Recherche un article ayant le même identifiant que le produit ajouté.
      const existing = prev.find((i) => i.id === product.id);
      // Si l'article existe, augmente sa quantité.
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      // Sinon, ajoute un nouvel article avec les champs utiles.
      return [...prev, {
        id: product.id,
        title: product.title,
        price: product.price,
        thumbnail: product.thumbnail,
        quantity: 1,
      }];
    });
  };

  // Retire du panier l'article ayant l'identifiant donné.
  const removeFromCart = (id) =>
    setItems((prev) => prev.filter((i) => i.id !== id));

  // Modifie la quantité d'un article ou le retire si elle devient nulle.
  const updateQuantity = (id, quantity) => {
    if (quantity <= 0) return removeFromCart(id);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity } : i)));
  };

  // Vide entièrement le panier (après une commande réussie).
  const clearCart = () => setItems([]);

  // Totaux calculés à partir des articles.
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice }}
    >
      {children}
    </CartContext.Provider>
  );
}

// Retourne le contexte panier depuis n'importe quel composant enfant.
// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  return useContext(CartContext);
}