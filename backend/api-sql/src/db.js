// Client Prisma unique pour toute l'API (Prisma 7 : connexion via l'adaptateur pg).
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// LOG_QUERIES=true affiche chaque requête SQL générée (utile pour le rapport).
export const prisma = new PrismaClient({
  adapter,
  log: process.env.LOG_QUERIES === 'true' ? ['query'] : ['warn', 'error'],
});