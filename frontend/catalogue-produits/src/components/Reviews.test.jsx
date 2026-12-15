import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Reviews from './Reviews';
import { getReviews, createReview } from '../services/api';

// API et utilisateur simulés.
vi.mock('../services/api', () => ({
  getReviews: vi.fn(),
  createReview: vi.fn(),
  deleteReview: vi.fn(),
}));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { _id: 'u1', nom: 'Ali', role: 'user' } }),
}));

const review = (id, comment) => ({
  _id: id, rating: 4, comment, createdAt: '2026-12-01', user: { _id: 'u2', nom: 'Sara' },
});

const renderReviews = () =>
  render(<MemoryRouter><Reviews productId="p1" /></MemoryRouter>);

describe('Reviews', () => {
  beforeEach(() => vi.clearAllMocks());

  test('« Charger plus » envoie le curseur et ajoute la page suivante', async () => {
    getReviews
      .mockResolvedValueOnce({ data: [review('r1', 'Premier avis')], nextCursor: 'r1' })
      .mockResolvedValueOnce({ data: [review('r0', 'Deuxième avis')], nextCursor: null });

    renderReviews();
    await screen.findByText('Premier avis');
    fireEvent.click(screen.getByText('Charger plus'));

    await screen.findByText('Deuxième avis');
    expect(getReviews).toHaveBeenLastCalledWith('p1', 'r1');
    expect(screen.getByText('Premier avis')).toBeTruthy();
    expect(screen.queryByText('Charger plus')).toBeNull();
  });

  test('409 : affiche « déjà noté »', async () => {
    getReviews.mockResolvedValue({ data: [], nextCursor: null });
    createReview.mockRejectedValue(Object.assign(new Error('Conflit'), { status: 409 }));

    renderReviews();
    await screen.findByText('Aucun avis pour ce produit.');
    fireEvent.click(screen.getByText('Publier mon avis'));

    expect(await screen.findByText('Vous avez déjà noté ce produit.')).toBeTruthy();
  });
});