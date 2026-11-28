import jwt from 'jsonwebtoken';
import { Usuario } from '../models/index.js';

const SECRET = process.env.JWT_SECRET || 'cambiar-esta-clave-en-produccion';
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('ADVERTENCIA: defina JWT_SECRET en el archivo .env');
}

export function firmarToken(usuario) {
  return jwt.sign({ id: usuario.id }, SECRET, { expiresIn: '8h' });
}

// Verifica el token y carga el usuario desde la BD, para que un cambio de rol
// o una desactivación tenga efecto inmediato.
export async function requireAuth(req, res, next) {
  const header = req.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Debe iniciar sesión' });
  let payload;
  try {
    payload = jwt.verify(token, SECRET);
  } catch {
    return res.status(401).json({ error: 'La sesión expiró o no es válida' });
  }
  const usuario = await Usuario.findByPk(payload.id);
  if (!usuario || !usuario.activo) return res.status(401).json({ error: 'Usuario no autorizado' });
  req.usuario = usuario;
  next();
}

export function requireRol(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.rol)) {
      return res.status(403).json({ error: 'No tiene permiso para realizar esta acción' });
    }
    next();
  };
}

export const puedeVerPersonas = (u) => u.rol === 'administrador' || u.rol === 'responsable';
