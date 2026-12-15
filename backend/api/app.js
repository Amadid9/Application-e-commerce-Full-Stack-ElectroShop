// Importe Express pour créer l'application.
const express = require('express');
// Importe les middlewares de sécurité.
const cors = require('cors');
const helmet = require('helmet');
// Importe les routeurs.
const productRoutes = require('./src/routes/productRoutes');
const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes');
const favoriteRoutes = require('./src/routes/favoriteRoutes');
const statsRoutes = require('./src/routes/statsRoutes');
// Importe les middlewares de protection et de fin de chaîne.
const sanitize = require('./src/middlewares/sanitize');
const notFound = require('./src/middlewares/notFound');
const errorHandler = require('./src/middlewares/errorHandler');

const app = express();

// Origines autorisées (CLIENT_URL, séparées par des virgules).
const allowedOrigins = (process.env.CLIENT_URL || '').split(',').map((u) => u.trim()).filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '10kb' }));
// Rejette les opérateurs MongoDB (après la lecture du JSON, avant les routes).
app.use(sanitize);

app.get('/api/v1/health', (req, res) => res.json({ status: 'OK' }));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
// Avis : /api/v1/products/:id/reviews et /api/v1/reviews/:id.
app.use('/api/v1', reviewRoutes);
// Favoris AVANT /users : sinon authorize('admin') de userRoutes les bloquerait.
app.use('/api/v1/users/me/favorites', favoriteRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/orders', orderRoutes);
// Statistiques (admin uniquement).
app.use('/api/v1/stats', statsRoutes);

// Route inconnue puis gestion centralisée des erreurs (toujours en dernier).
app.use(notFound);
app.use(errorHandler);

module.exports = app;
