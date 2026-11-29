import bcrypt from 'bcryptjs';
import { app } from './app.js';
import { sequelize, Usuario } from './models/index.js';
import { sembrar } from './seed.js';

const PORT = Number(process.env.PORT || 3001);
// MODO=demo (por defecto): carga datos de prueba para presentaciones.
// MODO=real: arranca vacío, solo con el administrador inicial definido en ADMIN_*.
const MODO = process.env.MODO === 'real' ? 'real' : 'demo';

await sequelize.sync();

if (MODO === 'real') {
  if ((await Usuario.count()) === 0) {
    const { ADMIN_NOMBRE, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) {
      console.error('MODO=real: defina ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 8 caracteres) para crear el primer administrador.');
      process.exit(1);
    }
    await Usuario.create({
      nombre: ADMIN_NOMBRE || 'Administrador',
      email: ADMIN_EMAIL.trim().toLowerCase(),
      rol: 'administrador',
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    });
    console.log(`Sistema iniciado vacío. Primer administrador: ${ADMIN_EMAIL}`);
  }
} else {
  if ((await Usuario.count()) === 0) {
    await sembrar();
    console.log('Base de datos vacía: se cargaron los datos de prueba (ver README).');
  }
  // Cuenta del cliente (Hno. Iván) para la revisión del Release 1.
  if (!(await Usuario.findOne({ where: { email: 'ivan@iglesia.test' } }))) {
    await Usuario.create({ nombre: 'Hno. Iván (primer anciano)', email: 'ivan@iglesia.test', rol: 'administrador', passwordHash: await bcrypt.hash('Ivan2026!', 10) });
  }
}

app.listen(PORT, () => console.log(`Sistema en modo ${MODO}. API lista en http://localhost:${PORT}`));
