// Importe les outils de rendu et de recherche dans la page.
import { render, screen } from '@testing-library/react';
// Importe un routeur en mémoire (pas de navigateur réel).
import { MemoryRouter } from 'react-router-dom';
// Importe les outils de Vitest.
import { test, expect, vi } from 'vitest';
// Importe la page à tester et le panier dont elle a besoin.
import Products from '../pages/Products';
import { CartProvider } from '../context/CartContext';

// Remplace le module api.js par de fausses fonctions.
vi.mock('../services/api', () => ({
  getProducts: vi.fn().mockResolvedValue({
    data: [{ id: 'p1', title: 'iPhone', price: 500, thumbnail: '' }],
    page: 1,
    total: 1,
    pages: 1,
  }),
  getCategories: vi.fn().mockResolvedValue(['smartphones']),
}));

test("affiche les produits et le total renvoyés par l'API", async () => {
  render(
    <MemoryRouter>
      <CartProvider>
        <Products />
      </CartProvider>
    </MemoryRouter>
  );

  // findBy attend la fin du chargement asynchrone.
  expect(await screen.findByText('iPhone')).toBeInTheDocument();
  expect(screen.getByText('1 produit(s) trouvé(s)')).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'smartphones' })).toBeInTheDocument();
});
