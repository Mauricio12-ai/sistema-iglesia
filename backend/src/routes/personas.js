import { Router } from 'express';
import { Op } from 'sequelize';
import { Persona, Seguimiento, Actividad, Usuario, TIPOS_SEGUIMIENTO } from '../models/index.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
// HU19 - Solo administradores y responsables acceden a datos de personas atendidas.
router.use(requireAuth, requireRol('administrador', 'responsable'));

const CAMPOS = ['nombres', 'telefono', 'referencia', 'edad', 'necesidad', 'observaciones', 'interesEstudiosBiblicos', 'actividadId'];

function limpiar(body) {
  const datos = {};
  for (const c of CAMPOS) if (body[c] !== undefined) datos[c] = body[c] === '' ? null : body[c];
  if (datos.edad != null) datos.edad = Number(datos.edad);
  if (datos.actividadId != null) datos.actividadId = Number(datos.actividadId);
  if (datos.interesEstudiosBiblicos !== undefined) datos.interesEstudiosBiblicos = Boolean(datos.interesEstudiosBiblicos);
  return datos;
}

router.get('/tipos-seguimiento', (req, res) => res.json(TIPOS_SEGUIMIENTO));

router.get('/', async (req, res) => {
  const { q, interes } = req.query;
  const where = {};
  if (q) where.nombres = { [Op.like]: `%${q}%` };
  if (interes === 'true') where.interesEstudiosBiblicos = true;
  const personas = await Persona.findAll({
    where,
    attributes: ['id', 'nombres', 'necesidad', 'interesEstudiosBiblicos', 'createdAt'],
    include: [{ model: Seguimiento, as: 'seguimientos', attributes: ['id', 'estado', 'fecha'] }],
    order: [['nombres', 'ASC']],
  });
  res.json(personas.map((p) => {
    const j = p.toJSON();
    const pendientes = j.seguimientos.filter((s) => s.estado === 'pendiente');
    return {
      id: j.id, nombres: j.nombres, necesidad: j.necesidad, interesEstudiosBiblicos: j.interesEstudiosBiblicos, createdAt: j.createdAt,
      totalSeguimientos: j.seguimientos.length,
      proximaAccion: pendientes.map((s) => s.fecha).sort()[0] || null,
    };
  }));
});

// HU13 - Ficha e historial cronológico de una persona
router.get('/:id', async (req, res) => {
  const persona = await Persona.findByPk(req.params.id, {
    include: [
      { model: Actividad, as: 'actividad', attributes: ['id', 'titulo', 'fecha', 'tipo'] },
      { model: Usuario, as: 'registradoPor', attributes: ['id', 'nombre'] },
      { model: Seguimiento, as: 'seguimientos', include: [{ model: Usuario, as: 'responsable', attributes: ['id', 'nombre'] }] },
    ],
    order: [[{ model: Seguimiento, as: 'seguimientos' }, 'fecha', 'DESC'], [{ model: Seguimiento, as: 'seguimientos' }, 'id', 'DESC']],
  });
  if (!persona) return res.status(404).json({ error: 'Persona no encontrada' });
  res.json(persona);
});

// HU11 y HU12 - Registrar persona atendida e interés en estudios bíblicos
router.post('/', async (req, res) => {
  const body = req.body || {};
  const datos = limpiar(body);
  datos.consentimiento = body.consentimiento === true;
  datos.fechaConsentimiento = datos.consentimiento ? new Date() : null;
  datos.registradoPorId = req.usuario.id;
  const persona = await Persona.create(datos);
  res.status(201).json(persona);
});

router.put('/:id', async (req, res) => {
  const persona = await Persona.findByPk(req.params.id);
  if (!persona) return res.status(404).json({ error: 'Persona no encontrada' });
  await persona.update(limpiar(req.body || {}));
  res.json(persona);
});

// HU14 y HU15 - Registrar una acción de seguimiento o programar la próxima
router.post('/:id/seguimientos', async (req, res) => {
  const persona = await Persona.findByPk(req.params.id);
  if (!persona) return res.status(404).json({ error: 'Persona no encontrada' });
  const { fecha, tipo, observaciones, estado } = req.body || {};
  const seg = await Seguimiento.create({
    personaId: persona.id, responsableId: req.usuario.id, fecha, tipo,
    observaciones: observaciones || null, estado: estado || 'completado',
  });
  res.status(201).json(seg);
});

export default router;
