import path from 'node:path';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// El .env vive en la raiz del repo. En Docker llega por variables de entorno.
config({ path: path.resolve(import.meta.dirname, '../../../.env') });

if (!process.env.DATABASE_URL) {
  throw new Error('Falta DATABASE_URL. Revisa el .env de la raiz del proyecto.');
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

// Una sola instancia, aunque nodemon recargue el archivo.
const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
