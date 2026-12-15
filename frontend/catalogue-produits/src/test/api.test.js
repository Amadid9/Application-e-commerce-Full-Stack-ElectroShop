// Importe les outils de test de Vitest.
import { test, expect, vi, beforeEach, afterEach } from 'vitest';
// Importe les fonctions à tester.
import { getProducts, getMe, createProduct, deleteProduct, setUnauthorizedHandler } from '../services/api';

// Crée un faux fetch qui renvoie le code et le corps JSON donnés.
const fakeFetch = (status, body) =>
  vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });

// Repart d'un stockage vide avant chaque test.
beforeEach(() => localStorage.clear());
// Restaure le vrai fetch après chaque test.
afterEach(() => vi.unstubAllGlobals());

test('ajoute automatiquement le jeton Bearer', async () => {
  localStorage.setItem('token', 'abc123');
  const fetchMock = fakeFetch(200, { user: { nom: 'Ali' } });
  vi.stubGlobal('fetch', fetchMock);

  await getMe();

  // 2e argument de fetch = options de la requête.
  expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc123');
});

test('getProducts envoie les filtres remplis et ajoute le champ id', async () => {
  const fetchMock = fakeFetch(200, { data: [{ _id: 'x1', title: 'iPhone' }], page: 2, total: 1, pages: 1 });
  vi.stubGlobal('fetch', fetchMock);

  const res = await getProducts({ page: 2, category: 'beauty', q: '' });

  // Le filtre vide (q) n'est pas envoyé.
  expect(fetchMock.mock.calls[0][0]).toContain('/products?page=2&category=beauty');
  expect(res.data[0].id).toBe('x1');
});

test('400 : message clair avec la liste des erreurs', async () => {
  vi.stubGlobal('fetch', fakeFetch(400, {
    message: 'Données invalides',
    errors: [{ message: 'Le titre est obligatoire' }, { message: 'Le prix doit être un nombre positif' }],
  }));

  await expect(createProduct({})).rejects.toThrow('Le titre est obligatoire · Le prix doit être un nombre positif');
});

test('401 avec jeton : déclenche la déconnexion automatique', async () => {
  localStorage.setItem('token', 'expire');
  const onUnauthorized = vi.fn();
  setUnauthorizedHandler(onUnauthorized);
  vi.stubGlobal('fetch', fakeFetch(401, { message: 'Jeton expiré' }));

  await expect(getMe()).rejects.toMatchObject({ status: 401 });
  expect(onUnauthorized).toHaveBeenCalled();
});

test("403 : message d'accès refusé", async () => {
  localStorage.setItem('token', 'user');
  vi.stubGlobal('fetch', fakeFetch(403, { message: 'Accès refusé : rôle insuffisant' }));

  await expect(deleteProduct('x1')).rejects.toThrow('Accès refusé');
});