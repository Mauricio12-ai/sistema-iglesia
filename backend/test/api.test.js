// Pruebas funcionales de la API: node --test test/
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

process.env.DB_STORAGE = ':memory:';
const { app } = await import('../src/app.js');
const { sequelize } = await import('../src/models/index.js');
const { sembrar } = await import('../src/seed.js');

let server, base;
before(async () => {
  await sequelize.sync({ force: true });
  await sembrar();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => { server.close(); await sequelize.close(); });

async function api(ruta, { token, method = 'GET', body } = {}) {
  const r = await fetch(base + ruta, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const tipo = r.headers.get('content-type') || '';
  return { status: r.status, data: tipo.includes('json') ? await r.json() : await r.arrayBuffer(), tipo };
}
const login = async (email, password) => (await api('/auth/login', { method: 'POST', body: { email, password } })).data.token;

test('HU1: rechaza credenciales incorrectas y protege rutas sin sesión', async () => {
  assert.equal((await api('/auth/login', { method: 'POST', body: { email: 'admin1@iglesia.test', password: 'mala' } })).status, 401);
  assert.equal((await api('/actividades')).status, 401);
  const r = await api('/auth/login', { method: 'POST', body: { email: 'ADMIN1@iglesia.test', password: 'Admin2026!' } });
  assert.equal(r.status, 200);
  assert.ok(r.data.token);
  assert.equal(r.data.usuario.passwordHash, undefined);
});

test('HU2/HU19: un voluntario no accede a usuarios ni a personas atendidas', async () => {
  const t = await login('voluntario@iglesia.test', 'Volu2026!');
  assert.equal((await api('/usuarios', { token: t })).status, 403);
  assert.equal((await api('/personas', { token: t })).status, 403);
  assert.equal((await api('/metricas', { token: t })).status, 403);
  assert.equal((await api('/exportar/personas', { token: t })).status, 403);
});

test('HU3: protege al último administrador y permite transferir el rol', async () => {
  const t1 = await login('admin1@iglesia.test', 'Admin2026!');
  const usuarios = (await api('/usuarios', { token: t1 })).data;
  const admin2 = usuarios.find((u) => u.email === 'admin2@iglesia.test');
  const resp = usuarios.find((u) => u.email === 'responsable@iglesia.test');
  assert.equal((await api(`/usuarios/${admin2.id}`, { token: t1, method: 'PATCH', body: { rol: 'responsable' } })).status, 200);
  const yo = usuarios.find((u) => u.email === 'admin1@iglesia.test');
  const r = await api(`/usuarios/${yo.id}`, { token: t1, method: 'PATCH', body: { rol: 'voluntario' } });
  assert.equal(r.status, 409, 'no debe quedar el sistema sin administradores');
  assert.equal((await api('/usuarios/transferir-admin', { token: t1, method: 'POST', body: { usuarioId: resp.id } })).status, 200);
  assert.equal((await api('/usuarios', { token: t1 })).status, 403, 'quien transfirió ya no es administrador');
  const tResp = await login('responsable@iglesia.test', 'Resp2026!');
  assert.equal((await api('/usuarios', { token: tResp })).status, 200);
  // Restaurar para las demás pruebas
  await api(`/usuarios/${yo.id}`, { token: tResp, method: 'PATCH', body: { rol: 'administrador' } });
  await api(`/usuarios/${admin2.id}`, { token: tResp, method: 'PATCH', body: { rol: 'administrador' } });
  await api(`/usuarios/${resp.id}`, { token: tResp, method: 'PATCH', body: { rol: 'responsable' } });
});

test('HU4-HU10: actividad, estado, inscripción única, donación y cancelación', async () => {
  const tR = await login('responsable@iglesia.test', 'Resp2026!');
  const tV = await login('voluntario@iglesia.test', 'Volu2026!');
  assert.equal((await api('/actividades', { token: tR, method: 'POST', body: { titulo: '', tipo: 'Visita', fecha: '2026-11-30', lugar: 'X' } })).status, 400);
  assert.equal((await api('/actividades', { token: tV, method: 'POST', body: { titulo: 'X', tipo: 'Visita', fecha: '2026-11-30', lugar: 'X' } })).status, 403);
  const act = (await api('/actividades', { token: tR, method: 'POST', body: { titulo: 'Visita de prueba', tipo: 'Visita', fecha: '2026-11-30', lugar: 'Sector 1' } })).data;
  assert.equal(act.estado, 'abierta');

  assert.equal((await api(`/actividades/${act.id}/inscripcion`, { token: tV, method: 'POST', body: { donacionMaterial: 'Arroz' } })).status, 400, 'no admite donaciones');
  assert.equal((await api(`/actividades/${act.id}/inscripcion`, { token: tV, method: 'POST', body: {} })).status, 201);
  assert.equal((await api(`/actividades/${act.id}/inscripcion`, { token: tV, method: 'POST', body: {} })).status, 409, 'no permite inscribirse dos veces');

  const vistaV = (await api(`/actividades/${act.id}`, { token: tV })).data;
  assert.equal(vistaV.participantes, undefined, 'el voluntario no ve la lista de participantes');
  assert.ok(vistaV.miInscripcion);
  const vistaR = (await api(`/actividades/${act.id}`, { token: tR })).data;
  assert.equal(vistaR.participantes.length, 1);

  assert.equal((await api(`/actividades/${act.id}/inscripcion`, { token: tV, method: 'DELETE' })).status, 200);
  assert.equal((await api(`/actividades/${act.id}`, { token: tR })).data.totalInscritos, 0);

  assert.equal((await api(`/actividades/${act.id}/estado`, { token: tR, method: 'PATCH', body: { estado: 'cerrada' } })).status, 200);
  assert.equal((await api(`/actividades/${act.id}/inscripcion`, { token: tV, method: 'POST', body: {} })).status, 409, 'cerrada no admite inscripciones');

  const filtradas = (await api('/actividades?estado=cerrada&desde=2026-11-01&hasta=2026-11-30', { token: tR })).data;
  assert.ok(filtradas.every((a) => a.estado === 'cerrada' && a.fecha >= '2026-11-01' && a.fecha <= '2026-11-30'));
  assert.ok(filtradas.some((a) => a.id === act.id));
});

test('HU11-HU15: persona con consentimiento, historial y seguimiento pendiente', async () => {
  const tR = await login('responsable@iglesia.test', 'Resp2026!');
  const sin = await api('/personas', { token: tR, method: 'POST', body: { nombres: 'Pedro', necesidad: 'Víveres' } });
  assert.equal(sin.status, 400, 'exige consentimiento');
  const p = (await api('/personas', { token: tR, method: 'POST', body: { nombres: 'Pedro Ríos', necesidad: 'Víveres', interesEstudiosBiblicos: true, consentimiento: true } })).data;
  assert.ok(p.fechaConsentimiento);
  await api(`/personas/${p.id}/seguimientos`, { token: tR, method: 'POST', body: { fecha: '2026-11-01', tipo: 'Visita', estado: 'completado' } });
  const pend = (await api(`/personas/${p.id}/seguimientos`, { token: tR, method: 'POST', body: { fecha: '2026-11-20', tipo: 'Llamada', estado: 'pendiente' } })).data;
  const ficha = (await api(`/personas/${p.id}`, { token: tR })).data;
  assert.deepEqual(ficha.seguimientos.map((s) => s.fecha), ['2026-11-20', '2026-11-01'], 'historial en orden cronológico');
  assert.ok((await api('/seguimientos/pendientes', { token: tR })).data.some((s) => s.id === pend.id));
  await api(`/seguimientos/${pend.id}`, { token: tR, method: 'PATCH', body: { estado: 'completado' } });
  assert.ok(!(await api('/seguimientos/pendientes', { token: tR })).data.some((s) => s.id === pend.id));
});

test('HU16-HU18: métricas por periodo sin datos personales y exportación a Excel', async () => {
  const tA = await login('admin1@iglesia.test', 'Admin2026!');
  const m2025 = (await api('/metricas?desde=2025-01-01&hasta=2025-12-31', { token: tA })).data;
  assert.equal(m2025.actividades.total, 2);
  assert.equal(m2025.personas.nuevas, 1);
  assert.ok(!JSON.stringify(m2025).includes('Jorge'), 'no expone nombres');
  assert.equal((await api('/metricas?desde=2026-12-31&hasta=2026-01-01', { token: tA })).status, 400);
  const x = await api('/exportar/actividades?desde=2025-01-01&hasta=2026-12-31', { token: tA });
  assert.equal(x.status, 200);
  assert.match(x.tipo, /spreadsheetml/);
  assert.equal(Buffer.from(x.data).subarray(0, 2).toString(), 'PK', 'es un archivo .xlsx válido');
});
