// Outils communs aux tests de la partie 3.
require('dotenv').config({ quiet: true });
process.env.BCRYPT_ROUNDS = '4'; // hachage rapide pendant les tests

const os = require('os');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const User = require('../src/models/User');
const Product = require('../src/models/Product');
require('../src/models/Review');
require('../src/models/Order');

jest.setTimeout(30000);

// Connexion à une base de test propre à chaque fichier.
async function connectDb(name) {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(process.env.MONGO_URI_TEST, {
    dbName: `catalogue_test_${name}`,
    runtimeAdapters: { os },
  });
  await mongoose.connection.dropDatabase();
  // Crée les index (ex. avis unique produit + utilisateur).
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
}

async function closeDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

// Crée un utilisateur puis récupère son jeton via la vraie route de connexion.
async function createUser(nom, role) {
  const email = `${nom}@test.com`;
  const user = await User.create({ nom, email, password: 'motdepasse1', ...(role && { role }) });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: 'motdepasse1' });
  return { id: String(user._id), token: res.body.token };
}

function createProduct(data = {}) {
  return Product.create({
    title: 'Produit test',
    description: 'Description test',
    price: 10,
    category: 'beauty',
    stock: 10,
    thumbnail: 'https://example.com/a.jpg',
    ...data,
  });
}

const bearer = (u) => ({ Authorization: `Bearer ${u.token}` });

module.exports = { request, app, mongoose, connectDb, closeDb, createUser, createProduct, bearer };