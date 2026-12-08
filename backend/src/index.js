import { app } from './app.js';
import { prisma } from './lib/prisma.js';

// Si PORT falta o esta vacio, se usa 3000.
const PORT = Number(process.env.PORT) || 3000;

const servidor = app.listen(PORT, '127.0.0.1', () => {
  console.log(`API escuchando en http://127.0.0.1:${PORT}`);
});

async function cerrar(senal) {
  console.log(`Cerrando por ${senal}...`);
  servidor.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => cerrar('SIGINT'));
process.on('SIGTERM', () => cerrar('SIGTERM'));
