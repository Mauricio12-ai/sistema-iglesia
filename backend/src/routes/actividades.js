import { Router } from 'express';
import { Op, UniqueConstraintError } from 'sequelize';
import { Actividad, Inscripcion, Usuario, TIPOS_ACTIVIDAD } from '../models/index.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const esGestor = (u) => u.rol === 'administrador' || u.rol === 'responsable';
const puedeEditar = (u, act) => u.rol === 'administrador' || (u.rol === 'responsable' && act.responsableId === u.id);
const RESPONSABLE = { model: Usuario, as: 'responsable', attributes: ['id', 'nombre'] };

router.get('/tipos', (req, res) => res.json(TIPOS_ACTIVIDAD));

// HU5 - Consultar y filtrar actividades
router.get('/', async (req, res) => {
  const { estado, tipo, desde, hasta, q } = req.query;
  const where = {};
  if (estado) where.estado = estado;
  if (tipo) where.tipo = tipo;
  if (desde || hasta) {
    where.fecha = {};
    if (desde) where.fecha[Op.gte] = desde;
    if (hasta) where.fecha[Op.lte] = hasta;
  }
  if (q) where[Op.or] = [{ titulo: { [Op.like]: `%${q}%` } }, { lugar: { [Op.like]: `%${q}%` } }];

  const actividades = await Actividad.findAll({ where, include: [RESPONSABLE], order: [['fecha', 'DESC'], ['id', 'DESC']] });
  const ids = actividades.map((a) => a.id);
  const inscritas = ids.length
    ? await Inscripcion.findAll({ where: { actividadId: ids, estado: 'inscrito' }, attributes: ['actividadId', 'usuarioId'] })
    : [];
  res.json(actividades.map((a) => {
    const deEsta = inscritas.filter((i) => i.actividadId === a.id);
    return { ...a.toJSON(), totalInscritos: deEsta.length, inscrito: deEsta.some((i) => i.usuarioId === req.usuario.id) };
  }));
});

router.get('/:id', async (req, res) => {
  const act = await Actividad.findByPk(req.params.id, { include: [RESPONSABLE] });
  if (!act) return res.status(404).json({ error: 'Actividad no encontrada' });
  const inscripciones = await Inscripcion.findAll({
    where: { actividadId: act.id, estado: 'inscrito' },
    include: [{ model: Usuario, as: 'voluntario', attributes: ['id', 'nombre'] }],
    order: [['createdAt', 'ASC']],
  });
  const mia = await Inscripcion.findOne({ where: { actividadId: act.id, usuarioId: req.usuario.id } });
  const respuesta = {
    ...act.toJSON(),
    totalInscritos: inscripciones.length,
    miInscripcion: mia && mia.estado === 'inscrito' ? mia : null,
    puedeEditar: puedeEditar(req.usuario, act),
  };
  // HU9 - La lista de participantes solo la ven administradores y responsables.
  if (esGestor(req.usuario)) {
    respuesta.participantes = inscripciones.map((i) => ({
      id: i.id, voluntario: i.voluntario, donacionMaterial: i.donacionMaterial, fecha: i.createdAt,
    }));
  }
  res.json(respuesta);
});

function datosActividad(body, usuario) {
  const datos = {
    titulo: body.titulo, tipo: body.tipo, fecha: body.fecha, hora: body.hora || null,
    lugar: body.lugar, descripcion: body.descripcion || null, admiteDonaciones: Boolean(body.admiteDonaciones),
  };
  if (body.estado) datos.estado = body.estado;
  // Solo un administrador puede asignar la actividad a otro responsable.
  if (usuario.rol === 'administrador' && body.responsableId) datos.responsableId = Number(body.responsableId);
  return datos;
}

// HU4 - Registrar una actividad comunitaria
router.post('/', requireRol('administrador', 'responsable'), async (req, res) => {
  const datos = datosActividad(req.body || {}, req.usuario);
  if (!datos.responsableId) datos.responsableId = req.usuario.id;
  const act = await Actividad.create(datos);
  res.status(201).json(await Actividad.findByPk(act.id, { include: [RESPONSABLE] }));
});

router.put('/:id', requireRol('administrador', 'responsable'), async (req, res) => {
  const act = await Actividad.findByPk(req.params.id);
  if (!act) return res.status(404).json({ error: 'Actividad no encontrada' });
  if (!puedeEditar(req.usuario, act)) return res.status(403).json({ error: 'Solo el responsable de la actividad o un administrador puede editarla' });
  await act.update(datosActividad(req.body || {}, req.usuario));
  res.json(await Actividad.findByPk(act.id, { include: [RESPONSABLE] }));
});

// HU6 - Gestionar estado (abierta / cerrada)
router.patch('/:id/estado', requireRol('administrador', 'responsable'), async (req, res) => {
  const act = await Actividad.findByPk(req.params.id);
  if (!act) return res.status(404).json({ error: 'Actividad no encontrada' });
  if (!puedeEditar(req.usuario, act)) return res.status(403).json({ error: 'Solo el responsable de la actividad o un administrador puede cambiar su estado' });
  const { estado } = req.body || {};
  if (!['abierta', 'cerrada'].includes(estado)) return res.status(400).json({ error: 'El estado debe ser abierta o cerrada' });
  act.estado = estado;
  await act.save();
  res.json(act);
});

// HU7 y HU10 - Inscripción de voluntarios con donación material opcional
router.post('/:id/inscripcion', async (req, res) => {
  const act = await Actividad.findByPk(req.params.id);
  if (!act) return res.status(404).json({ error: 'Actividad no encontrada' });
  if (act.estado !== 'abierta') return res.status(409).json({ error: 'La actividad está cerrada y no admite inscripciones' });

  let donacion = (req.body?.donacionMaterial || '').trim() || null;
  if (donacion && !act.admiteDonaciones) return res.status(400).json({ error: 'Esta actividad no recibe donaciones materiales' });
  if (donacion && donacion.length > 200) return res.status(400).json({ error: 'La descripción de la donación es muy larga' });

  const existente = await Inscripcion.findOne({ where: { actividadId: act.id, usuarioId: req.usuario.id } });
  if (existente?.estado === 'inscrito') return res.status(409).json({ error: 'Ya está inscrito en esta actividad' });
  try {
    if (existente) {
      existente.estado = 'inscrito';
      existente.donacionMaterial = donacion;
      await existente.save();
      return res.status(201).json(existente);
    }
    const nueva = await Inscripcion.create({ actividadId: act.id, usuarioId: req.usuario.id, donacionMaterial: donacion });
    res.status(201).json(nueva);
  } catch (e) {
    // Si llegan dos solicitudes a la vez (doble clic), el índice único lo impide.
    if (e instanceof UniqueConstraintError) return res.status(409).json({ error: 'Ya está inscrito en esta actividad' });
    throw e;
  }
});

// HU8 - Cancelación de inscripción
router.delete('/:id/inscripcion', async (req, res) => {
  const act = await Actividad.findByPk(req.params.id);
  if (!act) return res.status(404).json({ error: 'Actividad no encontrada' });
  const insc = await Inscripcion.findOne({ where: { actividadId: act.id, usuarioId: req.usuario.id, estado: 'inscrito' } });
  if (!insc) return res.status(404).json({ error: 'No tiene una inscripción activa en esta actividad' });
  if (act.estado !== 'abierta') return res.status(409).json({ error: 'La actividad ya está cerrada; comuníquese con el responsable' });
  insc.estado = 'cancelado';
  await insc.save();
  res.json({ mensaje: 'Inscripción cancelada' });
});

export default router;
