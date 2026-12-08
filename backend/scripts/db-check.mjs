// Comprueba que Prisma Client se conecta a PostgreSQL.
// Uso: npm run db:check   (desde backend/)
import { prisma } from '../src/lib/prisma.js';

try {
  const filas = await prisma.$queryRaw`SELECT 1 AS ok`;
  console.log('CONEXION_OK', JSON.stringify(filas));
  process.exitCode = 0;
} catch (error) {
  console.error('CONEXION_FALLO', error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
