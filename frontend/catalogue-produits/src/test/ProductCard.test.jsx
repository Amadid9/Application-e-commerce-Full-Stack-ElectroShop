// Importe les utilitaires pour monter un composant et vérifier son rendu.
import { render, screen } from '@testing-library/react';
// Importe l'outil permettant de simuler les interactions d'un utilisateur.
import userEvent from '@testing-library/user-event';
// Importe un routeur mémoire nécessaire aux liens du composant testé.
import { MemoryRouter } from 'react-router-dom';
// Importe les fonctions de structure et d'assertion de Vitest.
import { describe, it, expect } from 'vitest';
// Importe le fournisseur et le hook du panier pour configurer le test.
import { CartProvider, useCart } from '../context/CartContext';
// Importe le composant produit évalué par ces tests.
import ProductCard from '../components/ProductCard';

// Définit un produit fixe utilisé dans les deux scénarios de test.
const product = { id: 1, title: 'Mascara', price: 9.99, thumbnail: 'img.jpg' };

// Composant auxiliaire qui expose à l'écran le nombre d'articles du panier.
function CartCounter() {
  // Lit le nombre total depuis le contexte fourni par le test.
  const { totalItems } = useCart();
  // Rend le total dans un élément repérable par les tests.
  return <span data-testid="count">{totalItems}</span>;
}

// Regroupe les scénarios qui vérifient le comportement de ProductCard.
describe('ProductCard', () => {
  // Vérifie que le titre et le prix reçus sont présentés.
  it('affiche le titre et le prix', () => {
    // Monte la carte avec les fournisseurs requis par ses dépendances.
    render(
      // Fournit une navigation mémoire aux liens de la carte.
      <MemoryRouter>
        {/* Fournit un état de panier aux actions du composant. */}
        <CartProvider>
          {/* Affiche la carte avec les données du produit de test. */}
          <ProductCard product={product} />
          {/* Ferme le fournisseur de panier. */}
        </CartProvider>
        {/* Ferme le routeur mémoire. */}
      </MemoryRouter>
    );
    // Vérifie que le nom du produit apparaît dans le document.
    expect(screen.getByText('Mascara')).toBeInTheDocument();
    // Vérifie que le prix formaté apparaît dans le document.
    expect(screen.getByText('9.99 DH')).toBeInTheDocument();
  });

  // Vérifie qu'un clic sur Ajouter incrémente le panier.
  it('ajoute le produit au panier au clic', async () => {
    // Monte la carte avec un compteur qui rend observable l'état du panier.
    render(
      // Fournit une navigation mémoire aux liens de la carte.
      <MemoryRouter>
        {/* Partage le même état du panier entre la carte et son compteur. */}
        <CartProvider>
          {/* Affiche le bouton qui ajoutera le produit au panier. */}
          <ProductCard product={product} />
          {/* Affiche le nombre total d'articles pour vérifier le changement. */}
          <CartCounter />
          {/* Ferme le fournisseur de panier. */}
        </CartProvider>
        {/* Ferme le routeur mémoire. */}
      </MemoryRouter>
    );
    // Simule un clic utilisateur sur le bouton d'ajout.
    await userEvent.click(screen.getByText('Ajouter'));
    // Vérifie que le panier contient maintenant une unité du produit.
    expect(screen.getByTestId('count')).toHaveTextContent('1');
  });
});