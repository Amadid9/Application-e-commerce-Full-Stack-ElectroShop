// Mesure l'effet d'un index sur 50 000 produits (base distincte catalogue_bench).
require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');

const CATEGORIES = ['smartphones', 'laptops', 'beauty', 'groceries', 'furniture', 'fragrances', 'tablets', 'sports', 'shoes', 'watches'];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Récupère tous les noms d'étapes du plan d'exécution (ex. SORT > COLLSCAN).
function stages(plan) {
  if (!plan) return [];
  const p = plan.queryPlan || plan;
  const children = [p.inputStage, ...(p.inputStages || [])].filter(Boolean);
  return [p.stage, ...children.flatMap(stages)];
}

// Exécute la requête avec explain('executionStats') et garde les chiffres demandés.
async function measure(Model, label, filter, sort) {
  const exp = await Model.find(filter).sort(sort).explain('executionStats');
  const s = exp.executionStats;
  return {
    mesure: label,
    stage: stages(exp.queryPlanner.winningPlan).join(' > '),
    totalKeysExamined: s.totalKeysExamined,
    totalDocsExamined: s.totalDocsExamined,
    nReturned: s.nReturned,
    executionTimeMillis: s.executionTimeMillis,
  };
}

async function main() {
  // ---------- 1) Base catalogue_bench : 50 000 produits ----------
  const bench = await mongoose.createConnection(process.env.MONGO_URI_BENCH).asPromise();
  const BenchProduct = bench.model('Product', Product.schema);

  await BenchProduct.collection.drop().catch(() => {});
  console.time('Insertion de 50 000 produits');
  // Insertion par lots de 5 000 avec insertMany.
  for (let lot = 0; lot < 10; lot++) {
    const docs = Array.from({ length: 5000 }, (_, i) => ({
      title: `Produit ${lot * 5000 + i}`,
      category: CATEGORIES[randInt(0, CATEGORIES.length - 1)],
      price: randInt(1, 2000),
      stock: randInt(0, 100),
    }));
    await BenchProduct.insertMany(docs, { lean: true });
  }
  console.timeEnd('Insertion de 50 000 produits');

  // Requête : catégorie donnée, prix entre 100 et 800, triée par prix.
  const filter = { category: 'smartphones', price: { $gte: 100, $lte: 800 } };
  const sort = { price: 1 };

  const avant = await measure(BenchProduct, 'Sans index', filter, sort);
  console.time("Création de l'index { category: 1, price: 1 }");
  await BenchProduct.collection.createIndex({ category: 1, price: 1 });
  console.timeEnd("Création de l'index { category: 1, price: 1 }");
  const apres = await measure(BenchProduct, 'Avec index { category: 1, price: 1 }', filter, sort);

  console.log('\nRequête produits : avant / après');
  console.table([avant, apres]);
  await bench.close();

  // ---------- 2) Base catalogue : index des avis pour la pagination par curseur ----------
  await mongoose.connect(process.env.MONGO_URI);
  const review = await Review.findOne().sort({ _id: -1 }).lean();
  if (review) {
    const r = await measure(Review, 'Avis : { product, _id < curseur } trié _id -1',
      { product: review.product, _id: { $lt: review._id } }, { _id: -1 });
    console.log('\nPagination des avis');
    console.table([r]);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});