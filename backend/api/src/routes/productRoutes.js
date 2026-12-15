// Importe Express pour créer un routeur.
const express = require('express');
// Importe les fonctions du contrôleur produits.
const ctrl = require('../controllers/productController');
// Importe le wrapper d'erreurs async.
const wrap = require('../middlewares/wrap');
// Importe l'authentification et le contrôle des rôles.
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');
// Importe la vérification d'identifiant et les règles de validation.
const { validateObjectId, validate, productCreateRules, productUpdateRules } = require('../middlewares/validate');

// Crée un routeur dédié aux produits.
const router = express.Router();

// Routes publiques : lecture.
router.get('/', wrap(ctrl.getProducts));
router.get('/categories', wrap(ctrl.getCategories));
router.get('/:id', validateObjectId, wrap(ctrl.getProduct));

// Routes admin : écriture (auth puis authorize('admin')).
router.post('/', auth, authorize('admin'), productCreateRules, validate, wrap(ctrl.createProduct));
router.put('/:id', auth, authorize('admin'), validateObjectId, productUpdateRules, validate, wrap(ctrl.updateProduct));
router.delete('/:id', auth, authorize('admin'), validateObjectId, wrap(ctrl.deleteProduct));

// Exporte le routeur pour app.js.
module.exports = router;