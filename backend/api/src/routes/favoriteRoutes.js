// Importe Express pour créer un routeur.
const express = require('express');
const ctrl = require('../controllers/favoriteController');
const wrap = require('../middlewares/wrap');
const auth = require('../middlewares/auth');
const { validateProductId } = require('../middlewares/validate');

// Routeur monté sur /api/v1/users/me/favorites.
const router = express.Router();

// Toutes les routes exigent d'être connecté.
router.use(auth);

router.get('/', wrap(ctrl.listFavorites));
router.post('/:productId', validateProductId, wrap(ctrl.addFavorite));
router.delete('/:productId', validateProductId, wrap(ctrl.removeFavorite));

module.exports = router;