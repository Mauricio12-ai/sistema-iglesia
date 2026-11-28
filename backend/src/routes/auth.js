import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Usuario } from '../models/index.js';
import { firmarToken, requireAuth } from '../middleware/auth.js';

const router = Router();

// HU1 - Inicio de sesión seguro
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Ingrese su correo y contraseña' });
  const usuario = await Usuario.findOne({ where: { email: String(email).trim().toLowerCase() } });
  // Mismo mensaje para correo o contraseña incorrectos, para no revelar qué cuentas existen.
  if (!usuario || !(await bcrypt.compare(String(password), usuario.passwordHash))) {
    return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
  }
  if (!usuario.activo) return res.status(403).json({ error: 'Su cuenta está desactivada. Comuníquese con un administrador.' });
  res.json({ token: firmarToken(usuario), usuario });
});

router.get('/me', requireAuth, (req, res) => res.json(req.usuario));

export default router;
