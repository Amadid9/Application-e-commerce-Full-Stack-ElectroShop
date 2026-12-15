const { request, app, mongoose, connectDb, closeDb, createUser, createProduct, bearer } = require('./helpers');
const Product = require('../src/models/Product');

let alice, bob, product, aliceReviewId;
const url = () => `/api/v1/products/${product._id}/reviews`;

beforeAll(async () => {
  await connectDb('reviews');
  alice = await createUser('alice');
  bob = await createUser('bob');
  product = await createProduct();
});
afterAll(closeDb);

describe('Avis produits', () => {
  test('401 sans jeton', async () => {
    const res = await request(app).post(url()).send({ rating: 4 });
    expect(res.status).toBe(401);
  });

  test('400 si la note est hors 1–5', async () => {
    const res = await request(app).post(url()).set(bearer(alice)).send({ rating: 6 });
    expect(res.status).toBe(400);
  });

  test('404 si le produit n\'existe pas', async () => {
    const id = new mongoose.Types.ObjectId();
    const res = await request(app).post(`/api/v1/products/${id}/reviews`).set(bearer(alice)).send({ rating: 4 });
    expect(res.status).toBe(404);
  });

  test('201 crée les avis et recalcule la note moyenne', async () => {
    const r1 = await request(app).post(url()).set(bearer(alice)).send({ rating: 4, comment: 'Bien' });
    const r2 = await request(app).post(url()).set(bearer(bob)).send({ rating: 2 });
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    aliceReviewId = r1.body._id;

    const p = await Product.findById(product._id).lean();
    expect(p.rating).toBe(3);
    expect(p.ratingCount).toBe(2);
  });

  test('409 si le même utilisateur note deux fois', async () => {
    const res = await request(app).post(url()).set(bearer(alice)).send({ rating: 5 });
    expect(res.status).toBe(409);
  });

  test('pagination par curseur : nextCursor puis null', async () => {
    const page1 = await request(app).get(`${url()}?limit=1`);
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(1);
    expect(page1.body.nextCursor).toBeTruthy();

    const page2 = await request(app).get(`${url()}?limit=1&cursor=${page1.body.nextCursor}`);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.nextCursor).toBeNull();
  });

  test('400 si le curseur est invalide', async () => {
    const res = await request(app).get(`${url()}?cursor=abc`);
    expect(res.status).toBe(400);
  });

  test('403 si on supprime l\'avis d\'un autre utilisateur', async () => {
    const res = await request(app).delete(`/api/v1/reviews/${aliceReviewId}`).set(bearer(bob));
    expect(res.status).toBe(403);
  });

  test('204 suppression par l\'auteur et nouvelle moyenne', async () => {
    const res = await request(app).delete(`/api/v1/reviews/${aliceReviewId}`).set(bearer(alice));
    expect(res.status).toBe(204);

    const p = await Product.findById(product._id).lean();
    expect(p.rating).toBe(2);
    expect(p.ratingCount).toBe(1);
  });
});