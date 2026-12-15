// Application Express de l'API SQL.
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/v1/health', (req, res) => res.json({ status: 'ok', db: 'postgresql' }));
app.use('/api/v1', routes);

app.use((req, res) => res.status(404).json({ message: 'Route introuvable' }));

// Gestion centrale des erreurs (Express 5 transmet les erreurs async ici).
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.code === 'P2002') return res.status(409).json({ message: 'Doublon' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Erreur serveur' : err.message });
});

export default app;