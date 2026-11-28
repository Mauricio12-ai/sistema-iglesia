import { app } from './app.js';
import { sequelize, Usuario } from './models/index.js';
import bcrypt from 'bcryptjs';
import { sembrar } from './seed.js';

const PORT = Number(process.env.PORT || 3001);

await sequelize.sync();
if ((await Usuario.count()) === 0) {
  await sembrar();
  console.log('Base de datos vacía: se cargaron los datos de prueba (ver README).');
}
// Cuenta del cliente (Hno. Iván) para la revisión del Release 1.
if (!(await Usuario.findOne({ where: { email: 'ivan@iglesia.test' } }))) {
  await Usuario.create({ nombre: 'Hno. Iván (primer anciano)', email: 'ivan@iglesia.test', rol: 'administrador', passwordHash: await bcrypt.hash('Ivan2026!', 10) });
}
app.listen(PORT, () => console.log(`API lista en http://localhost:${PORT}`));
