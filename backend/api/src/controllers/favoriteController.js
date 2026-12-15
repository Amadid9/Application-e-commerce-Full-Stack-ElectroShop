// Importe les modèles.
const User = require('../models/User');
const Product = require('../models/Product');

// GET /api/v1/users/me/favorites : produits favoris (une seule requête grâce à populate).
exports.listFavorites = async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('favorites')
    .populate('favorites', 'title price thumbnail')
    .lean();
  res.json(user ? user.favorites : []);
};

// POST /api/v1/users/me/favorites/:productId : ajouter (sans doublon).
exports.addFavorite = async (req, res) => {
  if (!(await Product.exists({ _id: req.params.productId }))) {
    return res.status(404).json({ message: 'Produit introuvable' });
  }
  // $addToSet n'ajoute l'identifiant que s'il n'est pas déjà présent.
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $addToSet: { favorites: req.params.productId } },
    { returnDocument: 'after', projection: { favorites: 1 } }
  );
  res.status(201).json({ favorites: user.favorites });
};

// DELETE /api/v1/users/me/favorites/:productId : retirer.
exports.removeFavorite = async (req, res) => {
  // $pull retire toutes les occurrences de l'identifiant.
  await User.updateOne({ _id: req.user.id }, { $pull: { favorites: req.params.productId } });
  res.status(204).end();
};