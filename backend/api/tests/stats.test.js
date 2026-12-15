const { request, app, connectDb, closeDb, createUser, bearer } = require('./helpers');

let client, admin;

beforeAll(async () => {
  await connectDb('stats');
  client = await createUser('client');
  admin = await createUser('patron', 'admin');
});
afterAll(closeDb);

describe('Statistiques (admin)', () => {
  test('401 sans jeton', async () => {
    const res = await request(app).get('/api/v1/stats/top-customers');
    expect(res.status).toBe(401);
  });

  test('403 pour un client', async () => {
    const res = await request(app).get('/api/v1/stats/top-customers').set(bearer(client));
    expect(res.status).toBe(403);
  });

  test('200 pour l\'admin : 5 clients max, sans mot de passe', async () => {
    const res = await request(app).get('/api/v1/stats/top-customers').set(bearer(admin));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeLessThanOrEqual(5);
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  test('400 si l\'année est invalide', async () => {
    const res = await request(app).get('/api/v1/stats/monthly-revenue?year=abc').set(bearer(admin));
    expect(res.status).toBe(400);
  });
});