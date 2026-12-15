// Module os de Node, transmis au driver MongoDB (contournement d'un bug avec Jest).
const os = require('os');
// Importe Supertest pour envoyer des requêtes à l'application.
const request = require('supertest');
// Importe Mongoose pour gérer la connexion à la base de test.
const mongoose = require('mongoose');
// Importe l'application Express (sans ouvrir de port).
const app = require('../app');
// Importe les modèles pour préparer les données.
const User = require('../src/models/User');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');

// Produits créés avant chaque test.
let phone;
let cream;

// Connecte la base de test une fois avant tous les tests.
beforeAll(async () => {
  // Sécurité : ne jamais vider une base qui n'est pas une base de test.
  if (!process.env.MONGO_URI.includes('test')) {
    throw new Error('La base utilisée pour les tests doit contenir "test" dans son nom');
  }
     // runtimeAdapters : évite l'échec de connexion du driver MongoDB ≥ 7.6 sous Jest.
  await mongoose.connect(process.env.MONGO_URI, { runtimeAdapters: { os } 
});
});

// Supprime la base de test et ferme la connexion à la fin.
afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

// Repart de données propres avant chaque test.
beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Order.deleteMany({})]);
  // create() déclenche le hachage des mots de passe.
  await User.create({ nom: 'Admin', email: 'admin@test.com', password: 'Admin1234', role: 'admin' });
  await User.create({ nom: 'Ali', email: 'ali@test.com', password: 'motdepasse1' });
  [phone, cream] = await Product.create([
    { title: 'iPhone', category: 'smartphones', price: 500, stock: 5 },
    { title: 'Crème', category: 'beauty', price: 10, stock: 2 },
    { title: 'Samsung', category: 'smartphones', price: 300, stock: 3 },
  ]);
});

// Se connecte et renvoie le jeton.
const login = async (email, password) => {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body.token;
};

describe('GET /api/v1/products', () => {
  test('200 : renvoie la liste avec les informations de pagination', async () => {
    const res = await request(app).get('/api/v1/products');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body).toMatchObject({ page: 1, total: 3, pages: 1 });
  });

  test('pagination : page 2 avec limit=2', async () => {
    const res = await request(app).get('/api/v1/products?page=2&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body).toMatchObject({ page: 2, total: 3, pages: 2 });
  });

  test('filtre : uniquement la catégorie demandée', async () => {
    const res = await request(app).get('/api/v1/products?category=beauty');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data.every((p) => p.category === 'beauty')).toBe(true);
  });
});

describe('GET /api/v1/products/:id', () => {
  test('200 : renvoie le produit', async () => {
    const res = await request(app).get(`/api/v1/products/${phone._id}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('iPhone');
  });

  test('404 : produit inexistant', async () => {
    const res = await request(app).get('/api/v1/products/000000000000000000000000');
    expect(res.status).toBe(404);
  });
});

describe('POST /api/v1/auth/register', () => {
  test('201 : crée un compte user sans renvoyer le mot de passe', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ nom: 'Sara', email: 'sara@test.com', password: 'motdepasse2', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });

  test('400 : données invalides', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ nom: 'Sara', email: 'pasunemail', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('409 : email déjà utilisé', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ nom: 'Ali', email: 'ali@test.com', password: 'motdepasse1' });
    expect(res.status).toBe(409);
  });
});

describe('POST /api/v1/auth/login', () => {
  test('200 : renvoie un jeton', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.com', password: 'Admin1234' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('401 : mauvais mot de passe', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.com', password: 'faux12345' });
    expect(res.status).toBe(401);
  });
});

describe('POST /api/v1/products', () => {
  const newProduct = { title: 'Tablette', category: 'tablets', price: 200, stock: 4 };

  test('401 : sans jeton', async () => {
    const res = await request(app).post('/api/v1/products').send(newProduct);
    expect(res.status).toBe(401);
  });

  test('403 : avec un compte user', async () => {
    const token = await login('ali@test.com', 'motdepasse1');
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send(newProduct);
    expect(res.status).toBe(403);
  });

  test('201 : avec un compte admin', async () => {
    const token = await login('admin@test.com', 'Admin1234');
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send(newProduct);
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Tablette');
  });
});

describe('POST /api/v1/orders', () => {
  test('201 : total recalculé par le serveur et stock décrémenté', async () => {
    const token = await login('ali@test.com', 'motdepasse1');
    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: String(phone._id), quantity: 2, price: 1 }] });
    expect(res.status).toBe(201);
    // Le prix envoyé par le client (1) est ignoré : 2 × 500.
    expect(res.body.total).toBe(1000);
    const updated = await Product.findById(phone._id);
    expect(updated.stock).toBe(3);
  });

  test('400 : stock insuffisant, le stock reste inchangé', async () => {
    const token = await login('ali@test.com', 'motdepasse1');
    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ items: [{ productId: String(cream._id), quantity: 5 }] });
    expect(res.status).toBe(400);
    const unchanged = await Product.findById(cream._id);
    expect(unchanged.stock).toBe(2);
  });
});

describe('GET /api/v1/orders/:id', () => {
  test("403 : un utilisateur ne peut pas voir la commande d'un autre", async () => {
    const aliToken = await login('ali@test.com', 'motdepasse1');
    const created = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${aliToken}`)
      .send({ items: [{ productId: String(phone._id), quantity: 1 }] });

    await User.create({ nom: 'Sara', email: 'sara@test.com', password: 'motdepasse2' });
    const saraToken = await login('sara@test.com', 'motdepasse2');
    const res = await request(app)
      .get(`/api/v1/orders/${created.body._id}`)
      .set('Authorization', `Bearer ${saraToken}`);
    expect(res.status).toBe(403);
  });
});