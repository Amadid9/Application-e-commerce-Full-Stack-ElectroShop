// Importe Mongoose pour définir les schémas.
const mongoose = require('mongoose');

// Définit une ligne de commande (un produit commandé).
const orderItemSchema = new mongoose.Schema(
  {
    // Référence vers le produit commandé.
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    // Titre copié au moment de la commande.
    title: { type: String, required: true },
    // Prix unitaire copié au moment de la commande.
    price: { type: Number, required: true, min: 0 },
    // Quantité commandée, au moins 1.
    quantity: { type: Number, required: true, min: 1 },
  },
  // Pas d'identifiant séparé pour chaque ligne.
  { _id: false }
);

// Définit la structure d'une commande.
const orderSchema = new mongoose.Schema(
  {
    // Référence vers l'utilisateur qui a passé la commande.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Lignes de la commande.
    items: {
      type: [orderItemSchema],
      validate: [(items) => items.length > 0, 'La commande doit contenir au moins un produit'],
    },
    // Total calculé par le serveur.
    total: { type: Number, required: true, min: 0 },
    // État de la commande : en attente, validée ou annulée par l'admin (paid et shipped conservés).
    status: {
      type: String,
      enum: ['pending', 'validated', 'cancelled', 'paid', 'shipped'],
      default: 'pending',
    },
  },
  // Ajoute createdAt et updatedAt.
  { timestamps: true }
);
// Accélère « mes commandes » (filtre par utilisateur, tri par date) et les statistiques mensuelles.
orderSchema.index({ user: 1, createdAt: -1 });
// Crée et exporte le modèle Order.
module.exports = mongoose.model('Order', orderSchema);
