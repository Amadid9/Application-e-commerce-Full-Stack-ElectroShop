// Adresse de l'API, définie dans le fichier .env de Vite.
const BASE_URL = import.meta.env.VITE_API_URL;

// Fonction appelée quand l'API répond 401 (fournie par AuthContext).
let onUnauthorized = null;

// Permet à AuthContext d'enregistrer sa fonction de déconnexion.
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Erreur enrichie avec le code HTTP renvoyé par l'API.
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Ajoute un champ "id" (copie de "_id") pour garder les composants de la Partie 1.
const withId = (item) => ({ ...item, id: item._id });

// Envoie une requête à l'API avec le jeton et gère les erreurs.
async function request(path, { method = 'GET', body } = {}) {
  // Récupère le jeton enregistré à la connexion.
  const token = localStorage.getItem('token');

  // Prépare les en-têtes : JSON si un corps est envoyé, jeton si connecté.
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // 204 : succès sans contenu (suppression).
  if (res.status === 204) return null;

  // Lit le JSON de la réponse (ou null si le corps est vide).
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    // 401 avec un jeton : session expirée ou invalide, on déconnecte.
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();

    // Message par défaut fourni par l'API.
    let message = data?.message || `Erreur API (${res.status})`;
    // 400 : liste claire des champs invalides.
    if (res.status === 400 && data?.errors) message = data.errors.map((e) => e.message).join(' · ');
    // 403 : message d'accès refusé.
    if (res.status === 403) message = "Accès refusé : vous n'avez pas les droits nécessaires.";

    throw new ApiError(message, res.status);
  }
  return data;
}

// ---------- Produits ----------

// Liste paginée : params = { page, limit, category, q, sort }.
export async function getProducts(params = {}) {
  // Garde seulement les paramètres remplis.
  const filled = Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null);
  const qs = new URLSearchParams(filled).toString();
  const res = await request(`/products${qs ? `?${qs}` : ''}`);
  return { ...res, data: res.data.map(withId) };
}

export const getProductById = async (id) => withId(await request(`/products/${id}`));
export const getCategories = () => request('/products/categories');
export const createProduct = (product) => request('/products', { method: 'POST', body: product });
export const updateProduct = (id, product) => request(`/products/${id}`, { method: 'PUT', body: product });
export const deleteProduct = (id) => request(`/products/${id}`, { method: 'DELETE' });

// ---------- Authentification ----------

export const login = (email, password) => request('/auth/login', { method: 'POST', body: { email, password } });
export const register = (nom, email, password) =>
  request('/auth/register', { method: 'POST', body: { nom, email, password } });
export const getMe = () => request('/auth/me');

// ---------- Commandes ----------

// items = [{ productId, quantity }] : jamais de prix (recalculé par le serveur).
export const createOrder = (items) => request('/orders', { method: 'POST', body: { items } });
export const getOrders = () => request('/orders');
// Admin : status = 'validated' ou 'cancelled' (commande en attente uniquement).
export const updateOrderStatus = (id, status) =>
  request(`/orders/${id}/status`, { method: 'PATCH', body: { status } });

// ---------- Avis ----------

// Une page d'avis (5 par page) ; cursor = nextCursor de la page précédente.
export function getReviews(productId, cursor) {
  const qs = new URLSearchParams({ limit: 5, ...(cursor && { cursor }) });
  return request(`/products/${productId}/reviews?${qs}`);
}
export const createReview = (productId, rating, comment) =>
  request(`/products/${productId}/reviews`, { method: 'POST', body: { rating, comment } });
export const deleteReview = (id) => request(`/reviews/${id}`, { method: 'DELETE' });

// ---------- Favoris ----------

export async function getFavorites() {
  const res = await request('/users/me/favorites');
  const list = Array.isArray(res) ? res : res.data;
  return list.map(withId);
}
export const addFavorite = (productId) => request(`/users/me/favorites/${productId}`, { method: 'POST' });
export const removeFavorite = (productId) => request(`/users/me/favorites/${productId}`, { method: 'DELETE' });

// ---------- Statistiques (admin) ----------

export const getTopCustomers = () => request('/stats/top-customers');
export const getSalesByCategory = () => request('/stats/sales-by-category');
export const getMonthlyRevenue = (year) => request(`/stats/monthly-revenue${year ? `?year=${year}` : ''}`);
