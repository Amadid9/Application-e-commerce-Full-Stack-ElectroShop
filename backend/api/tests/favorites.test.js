const { request, app, connectDb, closeDb, createUser, createProduct, bearer } = require('./helpers');

let user, product;
const list = (res) => (Array.isArray(res.body) ? res.body : res.body.data);

beforeAll(async () => {
  await connectDb('favorites');
  user = await createUser('fan');
  product = await createProduct({ title: 'Parfum' });
});
afterAll(closeDb);

describe('Favoris', () => {
  test('401 sans jeton', async () => {
    const res = await request(app).get('/api/v1/users/me/favorites');
    expect(res.status).toBe(401);
  });

  test('ajout deux fois : pas de doublon ($addToSet)', async () => {
    const url = `/api/v1/users/me/favorites/${product._id}`;
    expect((await request(app).post(url).set(bearer(user))).status).toBe(201);
    expect((await request(app).post(url).set(bearer(user))).status).toBe(201);

    const res = await request(app).get('/api/v1/users/me/favorites').set(bearer(user));
    expect(res.status).toBe(200);
    expect(list(res)).toHaveLength(1);
    expect(list(res)[0].title).toBe('Parfum');
  });

  test('suppression ($pull) : 204 puis liste vide', async () => {
    const del = await request(app).delete(`/api/v1/users/me/favorites/${product._id}`).set(bearer(user));
    expect(del.status).toBe(204);

    const res = await request(app).get('/api/v1/users/me/favorites').set(bearer(user));
    expect(list(res)).toHaveLength(0);
  });
});