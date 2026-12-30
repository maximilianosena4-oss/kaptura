import 'dotenv/config';
import { createApp } from './app.js';
import { crearPool } from './db/pool.js';
import { origenesPermitidos } from './config.js';

const { DATABASE_URL, JWT_SECRET } = process.env;
if (!DATABASE_URL || !JWT_SECRET) {
  console.error('Faltan variables de entorno: DATABASE_URL y JWT_SECRET (ver .env.example)');
  process.exit(1);
}

const port = Number(process.env.PORT ?? 3000);
const app = createApp({
  pool: crearPool(DATABASE_URL),
  jwtSecret: JWT_SECRET,
  origenesPermitidos: origenesPermitidos(process.env.FRONTEND_URL),
});

app.listen(port, () => {
  console.log(`Kaptura backend en http://localhost:${port}`);
});
