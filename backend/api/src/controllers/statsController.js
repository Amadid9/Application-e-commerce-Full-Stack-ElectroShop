// Importe le modèle Order (toutes les statistiques partent des commandes).
const Order = require('../models/Order');

// Seules les commandes payées ou expédiées comptent dans le chiffre d'affaires.
const SOLD = { status: { $in: ['validated', 'paid', 'shipped'] } };

// GET /api/v1/stats/top-customers : les 5 meilleurs clients.
exports.topCustomers = async (req, res) => {
  const data = await Order.aggregate([
    // 1. $match en premier : moins de documents à traiter, et l'index peut servir.
    { $match: SOLD },
    // 2. Un groupe par client : somme des totaux et nombre de commandes.
    { $group: { _id: '$user', totalSpent: { $sum: '$total' }, orderCount: { $sum: 1 } } },
    // 3. Les plus gros clients d'abord, puis seulement 5.
    { $sort: { totalSpent: -1 } },
    { $limit: 5 },
    // 4. Jointure vers users. $lookup ignore select: false : on ne garde que nom et email (pas de password).
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
        pipeline: [{ $project: { nom: 1, email: 1 } }],
      },
    },
    // 5. Le tableau user (1 élément) devient un objet.
    { $unwind: '$user' },
    // 6. Forme finale de la réponse.
    {
      $project: {
        _id: 0,
        userId: '$_id',
        nom: '$user.nom',
        email: '$user.email',
        totalSpent: { $round: ['$totalSpent', 2] },
        orderCount: 1,
      },
    },
  ]);
  res.json(data);
};

// GET /api/v1/stats/sales-by-category : chiffre d'affaires par catégorie.
exports.salesByCategory = async (req, res) => {
  const data = await Order.aggregate([
    { $match: SOLD },
    // Une ligne par article commandé.
    { $unwind: '$items' },
    // Jointure vers products pour connaître la catégorie.
    {
      $lookup: {
        from: 'products',
        localField: 'items.product',
        foreignField: '_id',
        as: 'product',
        pipeline: [{ $project: { category: 1 } }],
      },
    },
    { $unwind: '$product' },
    // Prix unitaire (au moment de l'achat) × quantité, additionné par catégorie.
    {
      $group: {
        _id: '$product.category',
        revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        quantity: { $sum: '$items.quantity' },
      },
    },
    { $sort: { revenue: -1 } },
    { $project: { _id: 0, category: '$_id', revenue: { $round: ['$revenue', 2] }, quantity: 1 } },
  ]);
  res.json(data);
};

// GET /api/v1/stats/monthly-revenue?year=2026 : chiffre d'affaires par mois.
exports.monthlyRevenue = async (req, res) => {
  const match = { ...SOLD };
  // Paramètre year facultatif, appliqué dans le $match.
  if (req.query.year !== undefined) {
    const year = Number(req.query.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({ message: 'Année invalide' });
    }
    match.createdAt = { $gte: new Date(Date.UTC(year, 0, 1)), $lt: new Date(Date.UTC(year + 1, 0, 1)) };
  }
  const data = await Order.aggregate([
    { $match: match },
    // Regroupe par mois au format AAAA-MM.
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        revenue: { $sum: '$total' },
        orderCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, month: '$_id', revenue: { $round: ['$revenue', 2] }, orderCount: 1 } },
  ]);
  res.json(data);
};