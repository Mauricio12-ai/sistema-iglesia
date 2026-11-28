import { Router } from 'express';
import { Op } from 'sequelize';
import ExcelJS from 'exceljs';
import { Actividad, Inscripcion, Persona, Seguimiento, Usuario } from '../models/index.js';
import { requireAuth, requireRol } from '../middleware/auth.js';
import { rango } from './metricas.js';

const router = Router();
// HU18 - Exportación básica a Excel (solo administradores).
router.use(requireAuth, requireRol('administrador'));

async function enviar(res, nombre, columnas, filas) {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet(nombre.split('_')[0]); // Excel limita el nombre de hoja a 31 caracteres
  hoja.columns = columnas;
  hoja.getRow(1).font = { bold: true };
  filas.forEach((f) => hoja.addRow(f));
  hoja.views = [{ state: 'frozen', ySplit: 1 }];
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${nombre}.xlsx"`);
  await libro.xlsx.write(res);
  res.end();
}

router.get('/actividades', async (req, res) => {
  const { desde, hasta } = rango(req.query);
  const where = { fecha: { [Op.between]: [desde, hasta] } };
  if (req.query.estado) where.estado = req.query.estado;
  if (req.query.tipo) where.tipo = req.query.tipo;
  const acts = await Actividad.findAll({
    where,
    include: [
      { model: Usuario, as: 'responsable', attributes: ['nombre'] },
      { model: Inscripcion, as: 'inscripciones', where: { estado: 'inscrito' }, required: false, attributes: ['id'] },
    ],
    order: [['fecha', 'ASC']],
  });
  await enviar(res, `actividades_${desde}_${hasta}`, [
    { header: 'Fecha', key: 'fecha', width: 12 }, { header: 'Título', key: 'titulo', width: 35 },
    { header: 'Tipo', key: 'tipo', width: 26 }, { header: 'Lugar', key: 'lugar', width: 25 },
    { header: 'Responsable', key: 'responsable', width: 22 }, { header: 'Estado', key: 'estado', width: 10 },
    { header: 'Voluntarios inscritos', key: 'inscritos', width: 20 },
  ], acts.map((a) => ({
    fecha: a.fecha, titulo: a.titulo, tipo: a.tipo, lugar: a.lugar,
    responsable: a.responsable?.nombre || '', estado: a.estado, inscritos: a.inscripciones.length,
  })));
});

// Minimización de datos: no se exportan teléfono, dirección, edad ni observaciones.
router.get('/personas', async (req, res) => {
  const { desde, hasta } = rango(req.query);
  const personas = await Persona.findAll({
    where: { createdAt: { [Op.between]: [new Date(`${desde}T00:00:00`), new Date(`${hasta}T23:59:59.999`)] } },
    include: [
      { model: Actividad, as: 'actividad', attributes: ['titulo'] },
      { model: Seguimiento, as: 'seguimientos', attributes: ['estado'] },
    ],
    order: [['createdAt', 'ASC']],
  });
  await enviar(res, `personas_${desde}_${hasta}`, [
    { header: 'Fecha de registro', key: 'fecha', width: 16 }, { header: 'Nombres', key: 'nombres', width: 30 },
    { header: 'Necesidad identificada', key: 'necesidad', width: 35 }, { header: 'Interés en estudios bíblicos', key: 'interes', width: 26 },
    { header: 'Actividad de origen', key: 'actividad', width: 30 }, { header: 'Seguimientos completados', key: 'comp', width: 24 },
    { header: 'Seguimientos pendientes', key: 'pend', width: 24 },
  ], personas.map((p) => ({
    fecha: p.createdAt.toISOString().slice(0, 10), nombres: p.nombres, necesidad: p.necesidad,
    interes: p.interesEstudiosBiblicos ? 'Sí' : 'No', actividad: p.actividad?.titulo || '',
    comp: p.seguimientos.filter((s) => s.estado === 'completado').length,
    pend: p.seguimientos.filter((s) => s.estado === 'pendiente').length,
  })));
});

router.get('/seguimientos', async (req, res) => {
  const { desde, hasta } = rango(req.query);
  const segs = await Seguimiento.findAll({
    where: { fecha: { [Op.between]: [desde, hasta] } },
    include: [
      { model: Persona, as: 'persona', attributes: ['nombres'] },
      { model: Usuario, as: 'responsable', attributes: ['nombre'] },
    ],
    order: [['fecha', 'ASC']],
  });
  await enviar(res, `seguimientos_${desde}_${hasta}`, [
    { header: 'Fecha', key: 'fecha', width: 12 }, { header: 'Persona', key: 'persona', width: 30 },
    { header: 'Tipo', key: 'tipo', width: 16 }, { header: 'Estado', key: 'estado', width: 12 },
    { header: 'Responsable', key: 'responsable', width: 22 },
  ], segs.map((s) => ({
    fecha: s.fecha, persona: s.persona?.nombres || '', tipo: s.tipo, estado: s.estado, responsable: s.responsable?.nombre || '',
  })));
});

export default router;
