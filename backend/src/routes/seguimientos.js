import { Router } from 'express';
import { Op } from 'sequelize';
import { Seguimiento, Persona, Usuario } from '../models/index.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRol('administrador', 'responsable'));

// HU15 - Seguimientos pendientes (sin notificaciones automáticas)
router.get('/pendientes', async (req, res) => {
  const where = { estado: 'pendiente' };
  if (req.query.hasta) where.fecha = { [Op.lte]: req.query.hasta };
  const lista = await Seguimiento.findAll({
    where,
    include: [
      { model: Persona, as: 'persona', attributes: ['id', 'nombres'] },
      { model: Usuario, as: 'responsable', attributes: ['id', 'nombre'] },
    ],
    order: [['fecha', 'ASC']],
  });
  res.json(lista);
});

// HU15 - Actualizar estado, fecha u observaciones de un seguimiento
router.patch('/:id', async (req, res) => {
  const seg = await Seguimiento.findByPk(req.params.id);
  if (!seg) return res.status(404).json({ error: 'Seguimiento no encontrado' });
  const { estado, fecha, observaciones, tipo } = req.body || {};
  if (estado !== undefined) seg.estado = estado;
  if (fecha !== undefined) seg.fecha = fecha;
  if (tipo !== undefined) seg.tipo = tipo;
  if (observaciones !== undefined) seg.observaciones = observaciones || null;
  await seg.save();
  res.json(seg);
});

export default router;
