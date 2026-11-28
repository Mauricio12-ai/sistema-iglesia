import { Router } from 'express';
import { Op } from 'sequelize';
import { Actividad, Inscripcion, Persona, Seguimiento } from '../models/index.js';
import { requireAuth, requireRol } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRol('administrador', 'responsable'));

const hoy = () => new Date().toISOString().slice(0, 10);

export function rango(query) {
  const anio = new Date().getFullYear();
  const desde = query.desde || `${anio}-01-01`;
  const hasta = query.hasta || `${anio}-12-31`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || !/^\d{4}-\d{2}-\d{2}$/.test(hasta) || desde > hasta) {
    const err = new Error('El rango de fechas no es válido');
    err.status = 400;
    throw err;
  }
  return { desde, hasta };
}

// HU16 y HU17 - Panel de métricas por periodo. Solo devuelve conteos, nunca datos personales.
router.get('/', async (req, res) => {
  const { desde, hasta } = rango(req.query);
  const inicio = new Date(`${desde}T00:00:00`);
  const fin = new Date(`${hasta}T23:59:59.999`);

  const actividades = await Actividad.findAll({ where: { fecha: { [Op.between]: [desde, hasta] } }, attributes: ['id', 'tipo', 'estado', 'fecha'] });
  const ids = actividades.map((a) => a.id);
  const inscripciones = ids.length
    ? await Inscripcion.findAll({ where: { actividadId: ids, estado: 'inscrito' }, attributes: ['actividadId', 'usuarioId', 'donacionMaterial'] })
    : [];
  const personasNuevas = await Persona.findAll({ where: { createdAt: { [Op.between]: [inicio, fin] } }, attributes: ['id', 'interesEstudiosBiblicos'] });
  const seguimientos = await Seguimiento.findAll({ where: { fecha: { [Op.between]: [desde, hasta] } }, attributes: ['personaId', 'estado'] });
  const vencidos = await Seguimiento.count({ where: { estado: 'pendiente', fecha: { [Op.lt]: hoy() } } });

  const contar = (arr, fn) => arr.reduce((acc, x) => { const k = fn(x); acc[k] = (acc[k] || 0) + 1; return acc; }, {});
  const porMes = contar(actividades, (a) => String(a.fecha).slice(0, 7));

  res.json({
    periodo: { desde, hasta },
    actividades: {
      total: actividades.length,
      abiertas: actividades.filter((a) => a.estado === 'abierta').length,
      cerradas: actividades.filter((a) => a.estado === 'cerrada').length,
      porTipo: contar(actividades, (a) => a.tipo),
      porMes: Object.keys(porMes).sort().map((mes) => ({ mes, total: porMes[mes] })),
    },
    voluntarios: {
      inscripciones: inscripciones.length,
      participantesDistintos: new Set(inscripciones.map((i) => i.usuarioId)).size,
      promedioPorActividad: actividades.length ? Math.round((inscripciones.length / actividades.length) * 10) / 10 : 0,
      donacionesMateriales: inscripciones.filter((i) => i.donacionMaterial).length,
    },
    personas: {
      nuevas: personasNuevas.length,
      interesadasEstudiosBiblicos: personasNuevas.filter((p) => p.interesEstudiosBiblicos).length,
      atendidasConSeguimiento: new Set(seguimientos.filter((s) => s.estado === 'completado').map((s) => s.personaId)).size,
    },
    seguimientos: {
      completados: seguimientos.filter((s) => s.estado === 'completado').length,
      pendientes: seguimientos.filter((s) => s.estado === 'pendiente').length,
      vencidosHoy: vencidos,
    },
  });
});

// Años con información, para la consulta histórica.
router.get('/anios', async (req, res) => {
  const primera = await Actividad.min('fecha');
  const actual = new Date().getFullYear();
  const desde = primera ? Number(String(primera).slice(0, 4)) : actual;
  const anios = [];
  for (let a = actual; a >= Math.min(desde, actual); a--) anios.push(a);
  res.json(anios);
});

export default router;
