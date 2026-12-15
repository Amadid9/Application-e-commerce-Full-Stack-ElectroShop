// Importe la redirection, la lecture de l'URL et les liens.
import { Navigate, useLocation, Link } from 'react-router-dom';
// Importe l'état de connexion.
import { useAuth } from '../context/AuthContext';

// Autorise le contenu seulement si l'utilisateur est connecté (et a le bon rôle si demandé).
export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Attend la réponse de /auth/me avant de décider (sinon un refresh renverrait vers /login).
  if (loading) return <p className="page">Vérification de la session...</p>;

  // Pas connecté : redirection vers /login en mémorisant la page demandée.
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  // Connecté mais rôle insuffisant : message d'accès refusé (403).
  if (role && user.role !== role) {
    return (
      <div className="page">
        <h1>403 - Accès refusé</h1>
        <p className="error">Cette page est réservée aux administrateurs.</p>
        <Link to="/">Retour à l'accueil</Link>
      </div>
    );
  }

  // Accès autorisé.
  return children;
}