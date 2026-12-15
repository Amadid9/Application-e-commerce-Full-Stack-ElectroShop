// Importe le modèle Product.
const Product = require('../models/Product');

// Associe chaque valeur de "sort" à un tri MongoDB autorisé.
const SORTS = {
  price: { price: 1 },
  '-price': { price: -1 },
  rating: { rating: -1 },
};

// Champs qu'un client a le droit d'envoyer pour un produit.
const FIELDS = ['title', 'description', 'category', 'price', 'stock', 'rating', 'thumbnail'];

// Champs utiles à la liste du catalogue (pas de description : allège la réponse).
const LIST_FIELDS = 'title price category thumbnail stock rating ratingCount';

// Garde uniquement les champs autorisés présents dans le corps.
const pickFields = (body) => {
  const data = {};
  for (const key of FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  return data;
};

// Échappe les caractères spéciaux pour une recherche texte sûre.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/v1/products : liste paginée, filtrable (catégorie, texte, prix, stock) et triable.
exports.getProducts = async (req, res) => {
  // Page demandée, au minimum 1.
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  // Nombre par page, entre 1 et 50 (plafond imposé).
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  // Construit le filtre MongoDB dynamiquement.
  const filter = {};
  // Filtre par catégorie exacte.
  if (req.query.category) filter.category = String(req.query.category);
  // Recherche insensible à la casse dans le titre.
  if (req.query.q) filter.title = { $regex: escapeRegex(String(req.query.q)), $options: 'i' };

  // Fourchette de prix : $gte (≥) et $lte (≤), seulement si ce sont des nombres.
  const minPrice = parseFloat(req.query.minPrice);
  const maxPrice = parseFloat(req.query.maxPrice);
  if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
    filter.price = {};
    if (!Number.isNaN(minPrice)) filter.price.$gte = minPrice;
    if (!Number.isNaN(maxPrice)) filter.price.$lte = maxPrice;
  }

  // Produits disponibles uniquement : stock strictement positif.
  if (req.query.inStock === 'true') filter.stock = { $gt: 0 };

  // Tri demandé, ou les plus récents par défaut.
  const sort = SORTS[req.query.sort] || { createdAt: -1 };

  // Requête et comptage en parallèle ; select + lean = moins de données, objets JS simples.
  const [data, total] = await Promise.all([
    Product.find(filter)
      .select(LIST_FIELDS)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  // Renvoie les produits et les informations de pagination.
  res.json({ data, page, total, pages: Math.ceil(total / limit) });
};

// GET /api/v1/products/categories : liste des catégories distinctes.
exports.getCategories = async (req, res) => {
  const categories = await Product.distinct('category');
  res.json(categories.sort());
};

// GET /api/v1/products/:id : détails d'un produit.
exports.getProduct = async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  // Répond 404 si aucun produit ne correspond.
  if (!product) return res.status(404).json({ message: 'Produit introuvable' });
  res.json(product);
};

// POST /api/v1/products : création d'un produit.
exports.createProduct = async (req, res) => {
  const product = await Product.create(pickFields(req.body));
  // 201 = ressource créée.
  res.status(201).json(product);
};

// PUT /api/v1/products/:id : modification d'un produit.
exports.updateProduct = async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, pickFields(req.body), {
    // Renvoie le produit après modification.
    returnDocument: 'after',
    // Applique aussi les règles du schéma (min, required...).
    runValidators: true,
  });
  if (!product) return res.status(404).json({ message: 'Produit introuvable' });
  res.json(product);
};

// DELETE /api/v1/products/:id : suppression d'un produit.
exports.deleteProduct = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: 'Produit introuvable' });
  // 204 = succès sans contenu.
  res.status(204).end();
};