// Routes de l'API SQL : mêmes besoins que l'API MongoDB, écrits avec Prisma.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from './db.js';
import { auth, authorize } from './middlewares/auth.js';

const router = Router();

// Erreur avec code HTTP.
const httpError = (status, message) => Object.assign(new Error(message), { status });
// Prisma renvoie les Decimal en texte : on les convertit en nombre pour le JSON.
const num = (d) => (d === null || d === undefined ? d : Number(d));
// Identifiant entier positif, sinon 400.
const toId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw httpError(400, 'Identifiant invalide');
  return id;
};

// ---------- Authentification ----------

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') throw httpError(400, 'Email et mot de passe requis');
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) throw httpError(401, 'Identifiants invalides');
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES });
  res.json({ token, user: { id: user.id, nom: user.nom, email: user.email, role: user.role } });
});

// ---------- Route 1 : catalogue filtré et paginé (findMany + count) ----------

router.get('/products', async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  // Filtre dynamique : devient une clause WHERE.
  const where = {};
  if (req.query.category) where.category = String(req.query.category);
  if (req.query.q) where.title = { contains: String(req.query.q), mode: 'insensitive' };
  const min = parseFloat(req.query.minPrice);
  const max = parseFloat(req.query.maxPrice);
  if (!Number.isNaN(min) || !Number.isNaN(max)) {
    where.price = {};
    if (!Number.isNaN(min)) where.price.gte = min;
    if (!Number.isNaN(max)) where.price.lte = max;
  }
  if (req.query.inStock === 'true') where.stock = { gt: 0 };

  const sorts = { price: { price: 'asc' }, '-price': { price: 'desc' }, rating: { rating: 'desc' } };
  const orderBy = sorts[req.query.sort] || { createdAt: 'desc' };

  // Les deux requêtes partent ensemble dans une même transaction.
  const [rows, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      select: { id: true, title: true, price: true, category: true, thumbnail: true, stock: true, rating: true, ratingCount: true },
    }),
    prisma.product.count({ where }),
  ]);

  res.json({ data: rows.map((p) => ({ ...p, price: num(p.price) })), page, total, pages: Math.ceil(total / limit) });
});

// ---------- Route 2 : détail d'un produit avec ses 5 derniers avis (jointure) ----------

router.get('/products/:id', async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: toId(req.params.id) },
    include: {
      reviews: {
        orderBy: { id: 'desc' },
        take: 5,
        select: { id: true, rating: true, comment: true, createdAt: true, user: { select: { nom: true } } },
      },
    },
  });
  if (!product) throw httpError(404, 'Produit introuvable');
  res.json({ ...product, price: num(product.price) });
});

// ---------- Route 3 : commande dans une transaction interactive ($transaction) ----------

router.post('/orders', auth, async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw httpError(400, 'La commande doit contenir au moins un produit');

  // Regroupe les quantités d'un même produit.
  const merged = new Map();
  for (const item of items) {
    const productId = toId(item.productId);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) throw httpError(400, 'La quantité doit être un entier ≥ 1');
    merged.set(productId, (merged.get(productId) || 0) + quantity);
  }

  // Tout réussit ou tout est annulé (ROLLBACK si une erreur est levée).
  const order = await prisma.$transaction(async (tx) => {
    const lines = [];
    let total = 0;
    for (const [productId, quantity] of merged) {
      // UPDATE ... WHERE stock >= quantité : décrément atomique, pas de stock négatif.
      const updated = await tx.product.updateMany({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw httpError(404, `Produit ${productId} introuvable`);
      if (updated.count === 0) throw httpError(400, `Stock insuffisant pour ${product.title} (disponible : ${product.stock})`);

      // Prix lu en base, jamais envoyé par le client.
      lines.push({ productId, title: product.title, price: product.price, quantity });
      total += Number(product.price) * quantity;
    }
    return tx.order.create({
      data: { userId: req.user.id, totalAmount: Math.round(total * 100) / 100, items: { create: lines } },
      include: { items: true },
    });
  });

  res.status(201).json({
    ...order,
    totalAmount: num(order.totalAmount),
    items: order.items.map((i) => ({ ...i, price: num(i.price) })),
  });
});

// ---------- Route 4 : statistiques en SQL brut ($queryRaw) ----------

router.get('/stats/top-customers', auth, authorize('admin'), async (req, res) => {
  // Requête paramétrée par Prisma (gabarit `...`) : pas d'injection SQL possible.
  const rows = await prisma.$queryRaw`
    SELECT u.id AS "userId", u.nom, u.email,
           COUNT(o.id)::int AS "orderCount",
           ROUND(SUM(o."totalAmount"), 2)::float AS "totalSpent"
    FROM orders o
    JOIN users u ON u.id = o."userId"
    WHERE o.status IN ('paid', 'shipped')
    GROUP BY u.id, u.nom, u.email
    ORDER BY "totalSpent" DESC
    LIMIT 5`;
  res.json(rows);
});

router.get('/stats/sales-by-category', auth, authorize('admin'), async (req, res) => {
  const rows = await prisma.$queryRaw`
    SELECT p.category,
           SUM(oi.quantity)::int AS quantity,
           ROUND(SUM(oi.price * oi.quantity), 2)::float AS revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi."orderId"
    JOIN products p ON p.id = oi."productId"
    WHERE o.status IN ('paid', 'shipped')
    GROUP BY p.category
    ORDER BY revenue DESC`;
  res.json(rows);
});

export default router;