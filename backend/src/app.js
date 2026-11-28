import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ValidationError } from 'sequelize';
import authRoutes from './routes/auth.js';
import usuariosRoutes from './routes/usuarios.js';
import actividadesRoutes from './routes/actividades.js';
import personasRoutes from './routes/personas.js';
import seguimientosRoutes from './routes/seguimientos.js';
import metricasRoutes from './routes/metricas.js';
import exportarRoutes from './routes/exportar.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

app.get('/api/salud', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/actividades', actividadesRoutes);
app.use('/api/personas', personasRoutes);
app.use('/api/seguimientos', seguimientosRoutes);
app.use('/api/metricas', metricasRoutes);
app.use('/api/exportar', exportarRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// En producción el backend también sirve el frontend ya compilado.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*ruta}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Manejo centralizado de errores (Express 5 captura los errores de funciones async).
app.use((err, req, res, next) => {
  if (err instanceof ValidationError) {
    return res.status(400).json({ error: err.errors.map((e) => e.message).join('. ') });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Formato de datos inválido' });
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Ocurrió un error inesperado. Intente nuevamente.' });
});
