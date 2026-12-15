// Importe Mongoose pour définir le schéma.
const mongoose = require('mongoose');

// Avis d'un utilisateur sur un produit.
const reviewSchema = new mongoose.Schema(
  {
    // Produit noté (référence obligatoire).
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    // Auteur de l'avis (référence obligatoire).
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Note entière de 1 à 5.
    rating: {
      type: Number,
      required: [true, 'La note est obligatoire'],
      min: [1, 'La note minimale est 1'],
      max: [5, 'La note maximale est 5'],
      validate: { validator: Number.isInteger, message: 'La note doit être un entier' },
    },
    // Commentaire facultatif, 500 caractères maximum.
    comment: { type: String, trim: true, maxlength: [500, 'Le commentaire dépasse 500 caractères'], default: '' },
  },
  // Ajoute createdAt et updatedAt.
  { timestamps: true }
);

// Un seul avis par utilisateur et par produit (unicité garantie par MongoDB).
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
// Pagination par curseur des avis d'un produit (du plus récent au plus ancien).
reviewSchema.index({ product: 1, _id: -1 });

// Crée et exporte le modèle Review.
module.exports = mongoose.model('Review', reviewSchema);