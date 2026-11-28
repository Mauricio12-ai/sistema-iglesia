// Datos de prueba para desarrollo y demostración.
// Las contraseñas son valores de prueba: cámbienlas antes de usar el sistema con datos reales.
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { sequelize, Usuario, Actividad, Inscripcion, Persona, Seguimiento } from './models/index.js';

export const USUARIOS_PRUEBA = [
  { nombre: 'Administrador Uno', email: 'admin1@iglesia.test', password: 'Admin2026!', rol: 'administrador' },
  { nombre: 'Administrador Dos', email: 'admin2@iglesia.test', password: 'Admin2026!', rol: 'administrador' },
  { nombre: 'Rosa Quispe', email: 'responsable@iglesia.test', password: 'Resp2026!', rol: 'responsable' },
  { nombre: 'Luis Huamán', email: 'voluntario@iglesia.test', password: 'Volu2026!', rol: 'voluntario' },
  { nombre: 'Carmen Flores', email: 'voluntario2@iglesia.test', password: 'Volu2026!', rol: 'voluntario' },
];

export async function sembrar() {
  const u = {};
  for (const d of USUARIOS_PRUEBA) {
    u[d.email] = await Usuario.create({ ...d, passwordHash: await bcrypt.hash(d.password, 10) });
  }
  const resp = u['responsable@iglesia.test'];
  const v1 = u['voluntario@iglesia.test'];
  const v2 = u['voluntario2@iglesia.test'];

  const acts = await Actividad.bulkCreate([
    { titulo: 'Campaña de salud en el AA.HH. Santa Rosa', tipo: 'Campaña de salud', fecha: '2025-08-16', lugar: 'Local comunal Santa Rosa', estado: 'cerrada', responsableId: resp.id },
    { titulo: 'Desayuno misionero de fin de año', tipo: 'Desayuno misionero', fecha: '2025-12-13', lugar: 'Parque central', estado: 'cerrada', responsableId: resp.id, admiteDonaciones: true },
    { titulo: 'Visitas a familias del sector 3', tipo: 'Visita', fecha: '2026-09-20', lugar: 'Sector 3', estado: 'cerrada', responsableId: resp.id },
    { titulo: 'Entrega de víveres', tipo: 'Entrega de bienes o materiales', fecha: '2026-10-25', lugar: 'Iglesia', estado: 'cerrada', responsableId: u['admin1@iglesia.test'].id, admiteDonaciones: true },
    { titulo: 'Campaña de limpieza del parque', tipo: 'Campaña de limpieza', fecha: '2026-11-21', hora: '08:00', lugar: 'Parque Los Olivos', estado: 'abierta', responsableId: resp.id, descripcion: 'Llevar guantes y bolsas.' },
    { titulo: 'Desayuno misionero de diciembre', tipo: 'Desayuno misionero', fecha: '2026-12-12', hora: '07:30', lugar: 'Parque central', estado: 'abierta', responsableId: resp.id, admiteDonaciones: true },
  ]);

  await Inscripcion.bulkCreate([
    { actividadId: acts[0].id, usuarioId: v1.id },
    { actividadId: acts[1].id, usuarioId: v1.id, donacionMaterial: 'Pan y leche' },
    { actividadId: acts[1].id, usuarioId: v2.id },
    { actividadId: acts[2].id, usuarioId: v2.id },
    { actividadId: acts[3].id, usuarioId: v1.id, donacionMaterial: 'Arroz (5 kg)' },
    { actividadId: acts[4].id, usuarioId: v2.id },
  ]);

  const p = await Persona.bulkCreate([
    { nombres: 'María Torres', telefono: '999111222', referencia: 'Sector 3, frente a la loza deportiva', necesidad: 'Apoyo con víveres', interesEstudiosBiblicos: true, consentimiento: true, fechaConsentimiento: new Date('2026-09-20'), actividadId: acts[2].id, registradoPorId: resp.id },
    { nombres: 'Jorge Ramírez', necesidad: 'Control de presión arterial', interesEstudiosBiblicos: false, consentimiento: true, fechaConsentimiento: new Date('2025-08-16'), actividadId: acts[0].id, registradoPorId: resp.id },
    { nombres: 'Ana Castillo', telefono: '988777666', necesidad: 'Acompañamiento familiar', interesEstudiosBiblicos: true, consentimiento: true, fechaConsentimiento: new Date('2026-10-25'), actividadId: acts[3].id, registradoPorId: resp.id },
  ]);
  // Fechas de registro coherentes con la actividad de origen (para la consulta histórica).
  await sequelize.query('UPDATE personas SET "createdAt" = :f WHERE id = :id', { replacements: { f: new Date('2025-08-16T12:00:00'), id: p[1].id } });
  await sequelize.query('UPDATE personas SET "createdAt" = :f WHERE id = :id', { replacements: { f: new Date('2026-10-25T12:00:00'), id: p[2].id } });
  await sequelize.query('UPDATE personas SET "createdAt" = :f WHERE id = :id', { replacements: { f: new Date('2026-09-20T12:00:00'), id: p[0].id } });

  await Seguimiento.bulkCreate([
    { personaId: p[0].id, responsableId: resp.id, fecha: '2026-09-27', tipo: 'Visita', observaciones: 'Se entregaron víveres.', estado: 'completado' },
    { personaId: p[0].id, responsableId: resp.id, fecha: '2026-10-10', tipo: 'Estudio bíblico', observaciones: 'Primer estudio.', estado: 'completado' },
    { personaId: p[0].id, responsableId: resp.id, fecha: '2026-11-15', tipo: 'Estudio bíblico', estado: 'pendiente' },
    { personaId: p[1].id, responsableId: resp.id, fecha: '2025-09-01', tipo: 'Llamada', observaciones: 'Se recomendó control mensual.', estado: 'completado' },
    { personaId: p[2].id, responsableId: resp.id, fecha: '2026-11-02', tipo: 'Visita', estado: 'pendiente' },
  ]);
}

// Ejecución directa: npm run seed  (borra y vuelve a crear la base de datos)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await sequelize.sync({ force: process.argv.includes('--reset') });
  await sembrar();
  console.log('Datos de prueba cargados.');
  await sequelize.close();
}
