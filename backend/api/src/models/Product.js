// Importe Mongoose pour définir le schéma.
const mongoose = require('mongoose');

// Définit la structure d'un produit.
const productSchema = new mongoose.Schema(
  {
    // Nom du produit.
    title: { type: String, required: [true, 'Le titre est obligatoire'], trim: true },
    // Description détaillée.
    description: { type: String, default: '' },
    // Catégorie utilisée pour le filtre.
    category: { type: String, required: [true, 'La catégorie est obligatoire'], trim: true },
    // Prix positif ou nul.
    price: { type: Number, required: [true, 'Le prix est obligatoire'], min: [0, 'Le prix doit être positif'] },
    // Quantité disponible, positive ou nulle.
    stock: { type: Number, default: 0, min: [0, 'Le stock doit être positif'] },
    // Note entre 0 et 5.
    rating: { type: Number, default: 0, min: 0, max: 5 },
         // Nombre d'avis ; rating devient la moyenne de ces avis.
    ratingCount: { type: Number, default: 0, min: 0 },    // URL de l'image miniature.
    thumbnail: { type: String, default: '' },
  },
  // Ajoute createdAt et updatedAt.
  { timestamps: true }
);

// Crée et exporte le modèle Product.
module.exports = mongoose.model('Product', productSchema);