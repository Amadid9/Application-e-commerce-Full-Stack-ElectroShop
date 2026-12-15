const express = require('express');
const ctrl = require('../controllers/statsController');
const wrap = require('../middlewares/wrap');
const auth = require('../middlewares/auth');
const authorize = require('../middlewares/authorize');

const router = express.Router();

// Toutes les statistiques sont réservées aux administrateurs.
router.use(auth, authorize('admin'));

router.get('/top-customers', wrap(ctrl.topCustomers));
router.get('/sales-by-category', wrap(ctrl.salesByCategory));
router.get('/monthly-revenue', wrap(ctrl.monthlyRevenue));

module.exports = router;