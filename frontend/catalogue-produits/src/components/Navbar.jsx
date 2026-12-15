import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { totalItems } = useCart();
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  return (
    <header className="navbar-wrap">
      <nav className="navbar" aria-label="Navigation principale">
        <div className="nav-left">
          <Link to="/" className="brand">
            <span>Mon Store</span>
          </Link>
        </div>

        <div className="nav-center">
          <Link to="/produits" className="nav-link">
            Produits
          </Link>

          {/* Panier : visible sauf pour l'admin */}
          {!isAdmin && (
            <Link to="/panier" className="nav-link nav-cart">
              <span>Panier</span>
              <span className="cart-badge">{totalItems}</span>
            </Link>
          )}

          {/* Utilisateur normal : ses commandes et ses favoris */}
          {user && !isAdmin && (
            <>
              <Link to="/commandes" className="nav-link">
                Mes commandes
              </Link>
              <Link to="/favoris" className="nav-link nav-fav">
                <span aria-hidden="true"></span>
                <span>Favoris</span>
              </Link>
            </>
          )}

          {/* Admin : toutes les commandes, administration et statistiques */}
          {isAdmin && (
            <div className="admin-group">
              <Link to="/commandes" className="nav-link">
                Commandes
              </Link>
              <Link to="/admin" className="nav-link nav-admin">
                Administration
              </Link>
              <Link to="/admin/stats" className="nav-link nav-admin">
                Statistiques
              </Link>
            </div>
          )}
        </div>

        <div className="nav-right">
          {user ? (
            <>
              <span className="user-pill">
                <span className="status-dot" aria-hidden="true" />
                Bonjour, {user.nom}
              </span>
              <button type="button" className="logout-btn" onClick={logout}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link nav-ghost">
                Connexion
              </Link>
              <Link to="/register" className="nav-cta">
                Inscription
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}