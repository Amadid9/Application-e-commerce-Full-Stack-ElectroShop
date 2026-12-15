// Importe Express pour créer un routeur.
const express = require('express');
// Importe le contrôleur des commandes.
const ctrl = require('../controllers/orderController');
// Importe le wrapper et l'authentification.
const wrap = require('../middlewares/wrap');
const auth = require('../middlewares/auth');
// Importe les validations.
const { validateObjectId, validate, orderRules } = require('../middlewares/validate');

// Crée le routeur des commandes.
const router = express.Router();

// Toutes les routes de commandes exigent d'être connecté.
router.use(auth);

// Création d'une commande.
router.post('/', orderRules, validate, wrap(ctrl.createOrder));
// Liste des commandes.
router.get('/', wrap(ctrl.getOrders));
// Détails d'une commande.
router.get('/:id', validateObjectId, wrap(ctrl.getOrder));
// Changement d'état par l'admin (le contrôle du rôle est fait dans le contrôleur).
router.patch('/:id/status', validateObjectId, wrap(ctrl.updateOrderStatus));

// Exporte le routeur pour app.js.
module.exports = router;
