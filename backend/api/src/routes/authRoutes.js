// Importe Express pour créer un routeur.
const express = require('express');
// Importe le limiteur de requêtes.
const rateLimit = require('express-rate-limit');
// Importe le contrôleur d'authentification.
const ctrl = require('../controllers/authController');
// Importe le wrapper d'erreurs async.
const wrap = require('../middlewares/wrap');
// Importe le middleware d'authentification.
const auth = require('../middlewares/auth');
// Importe les règles de validation.
const { validate, registerRules, loginRules } = require('../middlewares/validate');

// Crée le routeur d'authentification.
const router = express.Router();

// Limite les tentatives de connexion : 5 par IP toutes les 15 minutes.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives de connexion, réessayez dans 15 minutes' },
  // Désactivé pendant les tests automatiques (Exercice 17).
  skip: () => process.env.NODE_ENV === 'test',
});

// Inscription.
router.post('/register', registerRules, validate, wrap(ctrl.register));
// Connexion (limitée contre la force brute).
router.post('/login', loginLimiter, loginRules, validate, wrap(ctrl.login));
// Profil de l'utilisateur connecté.
router.get('/me', auth, wrap(ctrl.me));

// Exporte le routeur pour app.js.
module.exports = router;