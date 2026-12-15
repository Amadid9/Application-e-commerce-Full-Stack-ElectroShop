// Charge les variables du fichier .env.
require('dotenv').config();
// Importe Mongoose et bcrypt.
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
// Importe les modèles.
const Product = require('../models/Product');
const User = require('../models/User');
const Review = require('../models/Review');
const Order = require('../models/Order');

// Petits utilitaires aléatoires.
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[randInt(0, arr.length - 1)];
const COMMENTS = ['Très bon produit', 'Conforme à la description', 'Qualité moyenne', 'Livraison rapide', 'Je recommande', 'Déçu', ''];
const STATUSES = ['pending', 'paid', 'shipped'];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connecté à MongoDB');

  // Vide les collections pour pouvoir relancer le script.
  await Promise.all([Product.deleteMany({}), User.deleteMany({}), Review.deleteMany({}), Order.deleteMany({})]);

  // Attend la création des index (dont l'index unique des avis) avant d'insérer.
  await Promise.all([User.init(), Review.init(), Order.init(), Product.init()]);

  // 1) 30 produits depuis DummyJSON (la note sera recalculée à partir des avis).
  const res = await fetch('https://dummyjson.com/products?limit=30');
  if (!res.ok) throw new Error(`Erreur DummyJSON (${res.status})`);
  const { products } = await res.json();
  const savedProducts = await Product.insertMany(
    products.map((p) => ({
      title: p.title,
      description: p.description,
      category: p.category,
      price: p.price,
      stock: p.stock,
      thumbnail: p.thumbnail,
      rating: 0,
      ratingCount: 0,
    }))
  );
  console.log(`${savedProducts.length} produits insérés`);

  // 2) Utilisateurs : le mot de passe est haché UNE seule fois et réutilisé.
  //    insertMany ne déclenche pas le hook pre('save'), donc pas de double hachage.
  const userHash = await bcrypt.hash('motdepasse1', 10);
  const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);
  const users = await User.insertMany([
    { nom: 'Administrateur', email: process.env.ADMIN_EMAIL, password: adminHash, role: 'admin' },
    ...Array.from({ length: 50 }, (_, i) => ({
      nom: `Client ${i + 1}`,
      email: `client${i + 1}@test.com`,
      password: userHash,
    })),
  ]);
  const clients = users.filter((u) => u.role === 'user');
  console.log(`${users.length} utilisateurs insérés (mot de passe des clients : motdepasse1)`);

  // 3) 300 avis : couples (produit, utilisateur) tous différents.
  const pairs = new Set();
  const reviews = [];
  while (reviews.length < 300) {
    const product = pick(savedProducts);
    const user = pick(clients);
    const key = `${product._id}-${user._id}`;
    if (pairs.has(key)) continue;
    pairs.add(key);
    reviews.push({ product: product._id, user: user._id, rating: randInt(1, 5), comment: pick(COMMENTS) });
  }
  await Review.insertMany(reviews);
  console.log(`${reviews.length} avis insérés`);

  // Note moyenne et nombre d'avis par produit, calculés par agrégation.
  const stats = await Review.aggregate([
    { $group: { _id: '$product', rating: { $avg: '$rating' }, ratingCount: { $sum: 1 } } },
  ]);
  await Product.bulkWrite(
    stats.map((s) => ({
      updateOne: {
        filter: { _id: s._id },
        update: { $set: { rating: Math.round(s.rating * 10) / 10, ratingCount: s.ratingCount } },
      },
    }))
  );
  console.log('Notes des produits recalculées');

  // 4) 200 commandes réparties sur les 12 derniers mois.
  const now = Date.now();
  const YEAR = 365 * 24 * 60 * 60 * 1000;
  const orders = Array.from({ length: 200 }, () => {
    // 1 à 3 produits différents par commande.
    const chosen = [...new Set(Array.from({ length: randInt(1, 3) }, () => pick(savedProducts)))];
    const items = chosen.map((p) => ({ product: p._id, title: p.title, price: p.price, quantity: randInt(1, 3) }));
    const total = Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
    const createdAt = new Date(now - Math.random() * YEAR);
    return { user: pick(clients)._id, items, total, status: pick(STATUSES), createdAt, updatedAt: createdAt };
  });
  // timestamps: false pour garder les dates aléatoires.
  await Order.insertMany(orders, { timestamps: false });
  console.log(`${orders.length} commandes insérées`);
}

seed()
  .catch((err) => {
    console.error('Erreur seed :', err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());