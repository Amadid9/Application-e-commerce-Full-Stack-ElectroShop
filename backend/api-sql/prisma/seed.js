// Remplit PostgreSQL avec les mêmes données que la base MongoDB :
// 30 produits DummyJSON, 1 admin + 50 clients, 300 avis, 200 commandes sur 12 mois.
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db.js';

const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[randInt(0, arr.length - 1)];
const STATUSES = ['pending', 'paid', 'paid', 'shipped', 'shipped', 'cancelled'];
const COMMENTS = ['Très bon produit', 'Correct', 'Déçu', 'Excellent rapport qualité/prix', 'Livraison rapide', null];

async function main() {
  // 1) Vide les tables (enfants avant parents à cause des clés étrangères).
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  // 2) Produits depuis DummyJSON.
  const res = await fetch('https://dummyjson.com/products?limit=30');
  const { products } = await res.json();
  await prisma.product.createMany({
    data: products.map((p) => ({
      title: p.title,
      description: p.description,
      price: p.price,
      category: p.category,
      stock: p.stock,
      thumbnail: p.thumbnail,
    })),
  });

  // 3) Utilisateurs : hash calculé une seule fois pour aller vite.
  const clientHash = await bcrypt.hash('motdepasse1', 10);
  const adminHash = await bcrypt.hash('Admin1234', 10);
  await prisma.user.createMany({
    data: [
      { nom: 'Administrateur', email: 'admin@catalogue.com', password: adminHash, role: 'admin' },
      ...Array.from({ length: 50 }, (_, i) => ({
        nom: `Client ${i + 1}`,
        email: `client${i + 1}@test.com`,
        password: clientHash,
      })),
    ],
  });

  const allProducts = await prisma.product.findMany();
  const clients = await prisma.user.findMany({ where: { role: 'user' } });

  // 4) 300 avis avec des paires (produit, utilisateur) uniques.
  const pairs = new Set();
  const reviews = [];
  while (reviews.length < 300) {
    const product = pick(allProducts);
    const user = pick(clients);
    const key = `${product.id}-${user.id}`;
    if (pairs.has(key)) continue;
    pairs.add(key);
    reviews.push({
      productId: product.id,
      userId: user.id,
      rating: randInt(1, 5),
      comment: pick(COMMENTS),
    });
  }
  await prisma.review.createMany({ data: reviews });

  // 5) Note moyenne recalculée avec groupBy (équivalent du $group MongoDB).
  const stats = await prisma.review.groupBy({
    by: ['productId'],
    _avg: { rating: true },
    _count: { _all: true },
  });
  await prisma.$transaction(
    stats.map((s) =>
      prisma.product.update({
        where: { id: s.productId },
        data: { rating: Math.round(s._avg.rating * 10) / 10, ratingCount: s._count._all },
      }),
    ),
  );

  // 6) 200 commandes réparties sur les 12 derniers mois, avec leurs lignes.
  const now = Date.now();
  for (let i = 0; i < 200; i++) {
    const lines = Array.from({ length: randInt(1, 3) }, () => {
      const p = pick(allProducts);
      return { productId: p.id, title: p.title, price: p.price, quantity: randInt(1, 3) };
    });
    const total = lines.reduce((sum, l) => sum + Number(l.price) * l.quantity, 0);
    await prisma.order.create({
      data: {
        userId: pick(clients).id,
        status: pick(STATUSES),
        totalAmount: Math.round(total * 100) / 100,
        createdAt: new Date(now - randInt(0, 364) * 24 * 3600 * 1000),
        items: { create: lines },
      },
    });
  }

  console.log(`Seed terminé : ${allProducts.length} produits, ${clients.length + 1} utilisateurs, ${reviews.length} avis, 200 commandes.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());