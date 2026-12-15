const { request, app, connectDb, closeDb, createUser, createProduct, bearer } = require('./helpers');
const Product = require('../src/models/Product');
const Order = require('../src/models/Order');

let client, a, b;

beforeAll(async () => {
  await connectDb('transactions');
  client = await createUser('acheteur');
  a = await createProduct({ title: 'Produit A', stock: 5 });
  b = await createProduct({ title: 'Produit B', stock: 2 });
});
afterAll(closeDb);

describe('Transactions de commande', () => {
  test('stock insuffisant : 400 et rollback complet', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .set(bearer(client))
      .send({ items: [
        { productId: String(a._id), quantity: 1 },
        { productId: String(b._id), quantity: 10 },
      ] });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Stock insuffisant/);
    // Le stock de A a été décrémenté dans la transaction puis annulé.
    expect((await Product.findById(a._id).lean()).stock).toBe(5);
    expect(await Order.countDocuments()).toBe(0);
  });

  test('commande valide : 201 et stock décrémenté', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .set(bearer(client))
      .send({ items: [{ productId: String(a._id), quantity: 2 }] });

    expect(res.status).toBe(201);
    expect((await Product.findById(a._id).lean()).stock).toBe(3);
    expect(await Order.countDocuments()).toBe(1);
  });
});