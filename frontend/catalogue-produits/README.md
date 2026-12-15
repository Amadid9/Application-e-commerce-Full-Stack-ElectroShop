Mon Store — Frontend (catalogue-produits)

Application React (Vite) reliée à l'API Express de la Partie 2 : catalogue paginé avec recherche et filtres, connexion et inscription avec JWT, panier, commandes, favoris, avis et espace d'administration.

Fonctionnalités
Profil	Ce qu'il peut faire
Visiteur	Parcourir le catalogue (recherche, catégorie, prix, tri, stock), voir les produits, s'inscrire, se connecter
Client	Panier, validation de commande, « Mes commandes », favoris, avis
Administrateur	Gestion des produits, liste de toutes les commandes, validation ou annulation des commandes en attente, statistiques

L'administrateur n'a ni panier, ni favoris, ni « Mes commandes » : son menu affiche Commandes, Administration et Statistiques.

Pages
Adresse	Page
/produits	Catalogue
/panier	Panier et validation de commande
/commandes	Mes commandes (client) ou toutes les commandes (admin)
/favoris	Favoris
/login, /register	Connexion et inscription
/admin	Gestion des produits (admin)
/admin/stats	Statistiques (admin)
Configuration

Copier .env.example en .env et vérifier l'adresse de l'API :

VITE_API_URL=http://localhost:3000/api/v1

L'API (backend/api) et MongoDB doivent être démarrés. MongoDB doit tourner en replica set, car la création et l'annulation des commandes utilisent des transactions. Voir le README principal du projet.

Installation
bash
npm install
Lancement
bash
npm run dev

Puis ouvrir http://localhost:5173

Autres commandes
Commande	Rôle
npm run build	Version de production dans dist/
npm run preview	Prévisualise la version de production
npm run lint	Vérifie le code avec ESLint
npm test	Lance les tests Vitest
Structure
src/
├── components/      # Composants réutilisables (Navbar, cartes produit...)
├── context/         # AuthContext (utilisateur, jeton) et CartContext (panier)
├── pages/           # Pages de l'application
├── services/api.js  # Tous les appels à l'API (jeton ajouté automatiquement)
└── assets/
Notes
Le jeton JWT est enregistré dans le localStorage ; en cas de réponse 401, l'utilisateur est déconnecté automatiquement.
Les montants affichés sont en dirhams (DH). Le total du panier est une estimation : le serveur recalcule le prix à partir de la base.
Le menu masque les pages réservées, mais la sécurité réelle est assurée par l'API, qui contrôle le rôle de l'utilisateur à chaque requête.