// Importe Mongoose pour ouvrir une session de transaction.
const mongoose = require('mongoose');
// Importe les modèles nécessaires.
const Order = require('../models/Order');
const Product = require('../models/Product');

// Crée une erreur avec un code HTTP (traitée par errorHandler).
const httpError = (status, message) => Object.assign(new Error(message), { status });

// POST /api/v1/orders : création transactionnelle de la commande.
exports.createOrder = async (req, res) => {
  // Regroupe les quantités si un même produit apparaît plusieurs fois.
  const wanted = new Map();
  for (const { productId, quantity } of req.body.items) {
    wanted.set(productId, (wanted.get(productId) || 0) + quantity);
  }

  const session = await mongoose.startSession();
  let order;
  try {
    // Tout ce qui est fait avec { session } est validé ensemble, ou annulé ensemble.
    await session.withTransaction(async () => {
      const lines = [];
      for (const [productId, quantity] of wanted) {
        // Décrémente seulement si le stock suffit (condition et mise à jour en une opération).
        const product = await Product.findOneAndUpdate(
          { _id: productId, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { session, returnDocument: 'after' }
        );
        if (!product) {
          // null : produit inexistant ou stock insuffisant. On lève une erreur → annulation.
          const existing = await Product.findById(productId).select('title stock').session(session);
          if (!existing) throw httpError(404, `Produit introuvable : ${productId}`);
          throw httpError(400, `Stock insuffisant pour ${existing.title} (disponible : ${existing.stock})`);
        }
        // Prix et titre lus en base, jamais envoyés par le client.
        lines.push({ product: product._id, title: product.title, price: product.price, quantity });
      }
      // Total recalculé côté serveur, arrondi au centime.
      const total = Math.round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) / 100;
      // create() avec une session attend un tableau.
      [order] = await Order.create([{ user: req.user.id, items: lines, total }], { session });
    });
  } finally {
    await session.endSession();
  }
  res.status(201).json(order);
};

// GET /api/v1/orders : ses commandes, ou toutes pour un admin.
exports.getOrders = async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user.id };
  const orders = await Order.find(filter).sort({ createdAt: -1 }).populate('user', 'nom email').lean();
  res.json(orders);
};

// GET /api/v1/orders/:id : détails d'une commande (propriétaire ou admin).
exports.getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'nom email');
  if (!order) return res.status(404).json({ message: 'Commande introuvable' });
  const ownerId = String(order.user?._id ?? order.user);
  if (req.user.role !== 'admin' && ownerId !== req.user.id) {
    return res.status(403).json({ message: 'Accès refusé à cette commande' });
  }
  res.json(order);
};

// PATCH /api/v1/orders/:id/status : l'admin valide ou annule une commande en attente.
exports.updateOrderStatus = async (req, res) => {
  // Réservé aux administrateurs.
  if (req.user.role !== 'admin') throw httpError(403, 'Accès refusé');

  // Seuls ces deux nouveaux états sont autorisés.
  const { status } = req.body;
  if (!['validated', 'cancelled'].includes(status)) {
    throw httpError(400, 'Statut invalide : "validated" ou "cancelled" attendu');
  }

  const session = await mongoose.startSession();
  let order;
  try {
    // Changement d'état et remise en stock validés ensemble, ou annulés ensemble.
    await session.withTransaction(async () => {
      // Ne modifie la commande que si elle est encore en attente.
      order = await Order.findOneAndUpdate(
        { _id: req.params.id, status: 'pending' },
        { status },
        { session, returnDocument: 'after' }
      );
      if (!order) {
        const existing = await Order.findById(req.params.id).select('status').session(session);
        if (!existing) throw httpError(404, 'Commande introuvable');
        throw httpError(409, 'Seule une commande en attente peut être modifiée');
      }
      // Annulation : les quantités commandées retournent en stock.
      if (status === 'cancelled') {
        for (const item of order.items) {
          await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } }, { session });
        }
      }
    });
  } finally {
    await session.endSession();
  }
  res.json(order);
};
