import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Sequelize } from 'sequelize';

// Por defecto se usa SQLite (no requiere instalar un servidor de base de datos).
// Para PostgreSQL, definir DB_DIALECT=postgres y las variables DB_* en el archivo .env.
const dialect = process.env.DB_DIALECT || 'sqlite';

function crearConexion() {
  if (dialect === 'postgres') {
    return new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      dialect: 'postgres',
      logging: false,
    });
  }
  // Ruta relativa a la carpeta backend, sin importar desde dónde se inicie el servidor.
  const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const storage = process.env.DB_STORAGE || path.join(backendDir, 'data', 'iglesia.sqlite');
  if (storage !== ':memory:') fs.mkdirSync(path.dirname(storage), { recursive: true });
  return new Sequelize({ dialect: 'sqlite', storage, logging: false });
}

export const sequelize = crearConexion();
