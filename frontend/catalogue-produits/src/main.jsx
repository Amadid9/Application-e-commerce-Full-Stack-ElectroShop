// Importe le mode strict de React pour détecter certains problèmes en développement.
import { StrictMode } from 'react';
// Importe la fonction qui monte l'application dans le DOM.
import { createRoot } from 'react-dom/client';
// Importe le routeur navigateur pour gérer les URL de l'application.
import { BrowserRouter } from 'react-router-dom';
// Importe le composant racine qui déclare les pages et routes.
import App from './App.jsx';
// Importe la frontière qui affiche un écran de secours en cas d'erreur.
import ErrorBoundary from './components/ErrorBoundary.jsx';
// Importe le fournisseur de contexte pour l'état du panier.
import { CartProvider } from './context/CartContext.jsx';
// Importe le fournisseur de contexte pour l'authentification.
import { AuthProvider } from './context/AuthContext.jsx';
// Charge les styles globaux partagés par les pages.
import './index.css';

// Monte l'application React dans l'élément racine du document HTML.
createRoot(document.getElementById('root')).render(
  // Active les vérifications supplémentaires de React en développement.
  <StrictMode>
    {/* Intercepte les erreurs non gérées par les composants enfants. */}
    <ErrorBoundary>
      {/* Active la navigation côté client pour toutes les routes. */}
      <BrowserRouter>
        {/* Fournit l'état de connexion à l'ensemble de l'application. */}
        <AuthProvider>
          {/* Fournit l'état du panier à l'ensemble de l'application. */}
          <CartProvider>
            {/* Affiche le routeur et le contenu de l'application. */}
            <App />
            {/* Ferme le fournisseur de panier. */}
          </CartProvider>
          {/* Ferme le fournisseur d'authentification. */}
        </AuthProvider>
        {/* Ferme le routeur navigateur. */}
      </BrowserRouter>
      {/* Ferme la frontière d'erreur globale. */}
    </ErrorBoundary>
    {/* Ferme le mode strict. */}
  </StrictMode>
);
