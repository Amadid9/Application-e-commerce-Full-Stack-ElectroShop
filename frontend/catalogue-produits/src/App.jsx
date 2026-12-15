// Importe le chargement différé et son indicateur d'attente depuis React.
import { lazy, Suspense } from 'react';
// Importe les composants de déclaration de routes et de navigation.
import { Routes, Route, Link } from 'react-router-dom';
// Importe la barre de navigation commune.
import Navbar from './components/Navbar';
// Importe le composant qui restreint l'accès selon la connexion et le rôle.
import ProtectedRoute from './components/ProtectedRoute';

// Pages chargées à la demande.
const Home = lazy(() => import('./pages/Home'));
const Products = lazy(() => import('./pages/Products'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Orders = lazy(() => import('./pages/Orders'));
const Admin = lazy(() => import('./pages/Admin'));
// Partie 3 : favoris et statistiques.
const Favorites = lazy(() => import('./pages/Favorites'));
const AdminStats = lazy(() => import('./pages/AdminStats'));

// Affiche un écran informatif lorsque l'URL ne correspond à aucune route.
function NotFound() {
  return (
    <div className="page">
      <h1>404 - Page non trouvée</h1>
      <Link to="/">Retour à l'accueil</Link>
    </div>
  );
}

// Assemble la navigation et toutes les routes de l'application.
export default function App() {
  return (
    <>
      <Navbar />
      <Suspense fallback={<p className="page">Chargement de la page...</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/produits" element={<Products />} />
          <Route path="/produits/:id" element={<ProductDetails />} />
          <Route path="/panier" element={<Cart />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          {/* Commandes : réservé aux utilisateurs connectés. */}
          <Route
            path="/commandes"
            element={
              <ProtectedRoute>
                <Orders />
              </ProtectedRoute>
            }
          />
          {/* Favoris : réservé aux utilisateurs connectés. */}
          <Route
            path="/favoris"
            element={
              <ProtectedRoute>
                <Favorites />
              </ProtectedRoute>
            }
          />
          {/* Administration : réservé aux administrateurs. */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <Admin />
              </ProtectedRoute>
            }
          />
          {/* Statistiques : réservé aux administrateurs. */}
          <Route
            path="/admin/stats"
            element={
              <ProtectedRoute role="admin">
                <AdminStats />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}