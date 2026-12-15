// Importe les outils de rendu et de recherche.
import { render, screen } from '@testing-library/react';
// Importe un routeur en mémoire et la déclaration des routes.
import { MemoryRouter, Routes, Route } from 'react-router-dom';
// Importe les outils de Vitest.
import { test, expect, vi } from 'vitest';
// Importe le composant à tester.
import ProtectedRoute from '../components/ProtectedRoute';

// Valeur du contexte d'authentification, modifiable dans chaque test.
const auth = vi.hoisted(() => ({ value: null }));
// Remplace useAuth par une version qui renvoie auth.value.
vi.mock('../context/AuthContext', () => ({ useAuth: () => auth.value }));

// Affiche /admin protégé par le rôle admin, avec une fausse page /login.
const renderAdmin = () =>
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<ProtectedRoute role="admin"><p>Contenu admin</p></ProtectedRoute>} />
        <Route path="/login" element={<p>Page de connexion</p>} />
      </Routes>
    </MemoryRouter>
  );

test('non connecté : redirection vers /login', () => {
  auth.value = { user: null, loading: false };
  renderAdmin();
  expect(screen.getByText('Page de connexion')).toBeInTheDocument();
});

test('compte user : accès refusé (403)', () => {
  auth.value = { user: { nom: 'Ali', role: 'user' }, loading: false };
  renderAdmin();
  expect(screen.getByText('403 - Accès refusé')).toBeInTheDocument();
  expect(screen.queryByText('Contenu admin')).toBeNull();
});

test('compte admin : contenu affiché', () => {
  auth.value = { user: { nom: 'Admin', role: 'admin' }, loading: false };
  renderAdmin();
  expect(screen.getByText('Contenu admin')).toBeInTheDocument();
});