const { request, app, connectDb, closeDb, createUser, bearer } = require('./helpers');

let user;

beforeAll(async () => {
  await connectDb('security');
  user = await createUser('secu');
});
afterAll(closeDb);

describe('Sécurité', () => {
  test('injection NoSQL dans le login : 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
    expect(res.body.token).toBeUndefined();
  });

  test('le mot de passe n\'est jamais renvoyé', async () => {
    const res = await request(app).get('/api/v1/auth/me').set(bearer(user));
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  test('en-têtes helmet présents', async () => {
    const res = await request(app).get('/api/v1/products');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('corps trop gros (> 10 ko) : 413', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'a@a.com', password: 'x'.repeat(20000) });
    expect(res.status).toBe(413);
  });
});