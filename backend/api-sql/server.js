// Démarre l'API SQL sur le port 3001.
import 'dotenv/config';
import app from './src/app.js';
import { prisma } from './src/db.js';

const PORT = process.env.PORT || 3001;

await prisma.$connect();
console.log('PostgreSQL connecté (Prisma)');
app.listen(PORT, () => console.log(`API SQL démarrée sur http://localhost:${PORT}`));