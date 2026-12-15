// Importe Express pour créer un routeur.
const express = require('express');
const ctrl = require('../controllers/reviewController');
const wrap = require('../middlewares/wrap');
const auth = require('../middlewares/auth');
const { validateObjectId, validate, reviewRules } = require('../middlewares/validate');

// Routeur monté sur /api/v1.
const router = express.Router();

// Avis d'un produit (public).
router.get('/products/:id/reviews', validateObjectId, wrap(ctrl.listReviews));
// Publier un avis (connecté).
router.post('/products/:id/reviews', auth, validateObjectId, reviewRules, validate, wrap(ctrl.createReview));
// Supprimer un avis (propriétaire ou admin).
router.delete('/reviews/:id', auth, validateObjectId, wrap(ctrl.deleteReview));

module.exports = router;