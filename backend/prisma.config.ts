import path from 'node:path';
import { config } from 'dotenv';
import { defineConfig } from 'prisma/config';

// El archivo .env vive en la raiz del repo. Se carga sin imprimir valores.
// En Docker la variable llega por el entorno y no hay .env.
config({ path: path.resolve(process.cwd(), '../.env') });
config({ path: path.resolve(process.cwd(), '.env') });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
