// Importe Express pour créer un routeur.
const express = require('express');
// Importe le contrôleur des utilisateurs.
const ctrl = require('../controllers/userController');
// Importe le wrapper, l'authentification et le contrôle des rôles.
const wrap = require('../middlewares/wrap');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');

// Crée le routeur des utilisateurs.
const router = express.Router();

// Toutes les routes de ce routeur sont réservées aux administrateurs.
router.use(auth, authorize('admin'));

// Liste des utilisateurs.
router.get('/', wrap(ctrl.getUsers));

// Exporte le routeur pour app.js.
module.exports = router;