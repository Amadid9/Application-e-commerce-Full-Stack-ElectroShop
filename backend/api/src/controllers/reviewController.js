// Importe Mongoose (conversion en ObjectId pour l'agrégation).
const mongoose = require('mongoose');
// Importe les modèles.
const Review = require('../models/Review');
const Product = require('../models/Product');

// Recalcule la note moyenne et le nombre d'avis d'un produit par agrégation.
async function recalcRating(productId) {
  const [stats] = await Review.aggregate([
    // aggregate() ne convertit pas les chaînes : on crée l'ObjectId nous-mêmes.
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  // Un produit sans avis a une note de 0.
  await Product.findByIdAndUpdate(productId, {
    rating: stats ? Math.round(stats.avg * 10) / 10 : 0,
    ratingCount: stats ? stats.count : 0,
  });
}

// GET /api/v1/products/:id/reviews : avis d'un produit, pagination par curseur.
exports.listReviews = async (req, res) => {
  if (!(await Product.exists({ _id: req.params.id }))) {
    return res.status(404).json({ message: 'Produit introuvable' });
  }
  // 10 par défaut, 50 au maximum.
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
  const filter = { product: req.params.id };

  // Curseur = identifiant du dernier avis reçu : on prend les plus anciens que lui.
  if (req.query.cursor !== undefined) {
    const cursor = String(req.query.cursor);
    if (!/^[0-9a-fA-F]{24}$/.test(cursor)) return res.status(400).json({ message: 'Curseur invalide' });
    filter._id = { $lt: cursor };
  }

  // On lit limit + 1 avis pour savoir s'il en reste après cette page.
  const docs = await Review.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate('user', 'nom')
    .lean();
  const hasMore = docs.length > limit;
  const data = hasMore ? docs.slice(0, limit) : docs;

  res.json({ data, nextCursor: hasMore ? data[data.length - 1]._id : null });
};

// POST /api/v1/products/:id/reviews : publier un avis.
exports.createReview = async (req, res) => {
  if (!(await Product.exists({ _id: req.params.id }))) {
    return res.status(404).json({ message: 'Produit introuvable' });
  }
  let review;
  try {
    review = await Review.create({
      product: req.params.id,
      user: req.user.id,
      rating: req.body.rating,
      comment: req.body.comment || '',
    });
  } catch (err) {
    // Code 11000 : violation de l'index unique (product, user).
    if (err.code === 11000) return res.status(409).json({ message: 'Vous avez déjà noté ce produit' });
    throw err;
  }
  await recalcRating(req.params.id);
  await review.populate('user', 'nom');
  res.status(201).json(review);
};

// DELETE /api/v1/reviews/:id : supprimer un avis (propriétaire ou admin).
exports.deleteReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: 'Avis introuvable' });

  // Seul l'auteur ou un administrateur peut supprimer.
  if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Vous ne pouvez pas supprimer cet avis' });
  }
  await review.deleteOne();
  await recalcRating(review.product);
  res.status(204).end();
};