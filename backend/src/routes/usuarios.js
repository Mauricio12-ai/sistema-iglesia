import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { Usuario, ROLES, sequelize } from '../models/index.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// Lista de responsables posibles para una actividad (admin y responsables).
router.get('/responsables', requireRol('administrador', 'responsable'), async (req, res) => {
  const lista = await Usuario.findAll({
    where: { activo: true, rol: { [Op.in]: ['administrador', 'responsable'] } },
    attributes: ['id', 'nombre', 'rol'],
    order: [['nombre', 'ASC']],
  });
  res.json(lista);
});

router.use(requireRol('administrador'));

// HU2 - Roles de usuario y administrador
router.get('/', async (req, res) => {
  res.json(await Usuario.findAll({ order: [['rol', 'ASC'], ['nombre', 'ASC']] }));
});

router.post('/', async (req, res) => {
  const { nombre, email, password, rol } = req.body || {};
  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
  }
  if (rol && !ROLES.includes(rol)) return res.status(400).json({ error: 'Rol no válido' });
  if (await Usuario.findOne({ where: { email: String(email || '').trim().toLowerCase() } })) {
    return res.status(409).json({ error: 'Ya existe un usuario con ese correo' });
  }
  const usuario = await Usuario.create({
    nombre, email, rol: rol || 'voluntario', passwordHash: await bcrypt.hash(String(password), 10),
  });
  res.status(201).json(usuario);
});

async function adminsActivosExcepto(id, transaction) {
  return Usuario.count({ where: { rol: 'administrador', activo: true, id: { [Op.ne]: id } }, transaction });
}

// HU3 - Asignar o retirar roles, protegiendo al último administrador.
router.patch('/:id', async (req, res) => {
  const usuario = await Usuario.findByPk(req.params.id);
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
  const { nombre, rol, activo, password } = req.body || {};

  if (rol !== undefined && !ROLES.includes(rol)) return res.status(400).json({ error: 'Rol no válido' });
  const dejaDeSerAdmin = usuario.rol === 'administrador' && ((rol && rol !== 'administrador') || activo === false);
  if (dejaDeSerAdmin && (await adminsActivosExcepto(usuario.id)) === 0) {
    return res.status(409).json({ error: 'Debe quedar al menos un administrador activo. Asigne primero el rol a otra persona.' });
  }
  if (nombre !== undefined) usuario.nombre = nombre;
  if (rol !== undefined) usuario.rol = rol;
  if (activo !== undefined) usuario.activo = Boolean(activo);
  if (password) {
    if (String(password).length < 8) return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres' });
    usuario.passwordHash = await bcrypt.hash(String(password), 10);
  }
  await usuario.save();
  res.json(usuario);
});

// HU3 - Transferir el rol de administrador: el destino pasa a administrador
// y quien transfiere queda como responsable. La información histórica no se toca.
router.post('/transferir-admin', async (req, res) => {
  const destino = await Usuario.findByPk(req.body?.usuarioId);
  if (!destino || !destino.activo) return res.status(404).json({ error: 'Seleccione un usuario activo' });
  if (destino.id === req.usuario.id) return res.status(400).json({ error: 'No puede transferirse el rol a sí mismo' });
  await sequelize.transaction(async (t) => {
    destino.rol = 'administrador';
    await destino.save({ transaction: t });
    req.usuario.rol = 'responsable';
    await req.usuario.save({ transaction: t });
  });
  res.json({ mensaje: `El rol de administrador fue transferido a ${destino.nombre}` });
});

export default router;
