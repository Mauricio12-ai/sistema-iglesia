# Sistema de Gestión y Seguimiento de Actividades Comunitarias de la Iglesia

MVP del Release 1: sistema web responsive para registrar actividades comunitarias, inscribir voluntarios, registrar personas atendidas y darles seguimiento, y consultar métricas por periodo.

**Tecnologías:** React + Vite (frontend), Node.js + Express 5 + Sequelize (backend), SQLite por defecto (también funciona con PostgreSQL).

## Sistema publicado

- **Uso real:** https://sistema-iglesia-real.onrender.com (modo real, base PostgreSQL en Neon)
- **Demo / capacitación:** https://sistema-iglesia-i00y.onrender.com (modo demo, datos de prueba)

## Cómo ejecutarlo

Requisito: Node.js 20 o superior.

```bash
# 1. Backend
cd backend
npm install
npm run dev          # API en http://localhost:3001

# 2. Frontend (en otra terminal)
cd frontend
npm install
npm run dev          # abrir http://localhost:5173
```

La primera vez que arranca, el backend crea la base de datos en `backend/data/` y carga datos de prueba.

**Versión para entregar o publicar:** `cd frontend && npm run build`, luego `cd backend && npm start`. El backend sirve también el frontend en http://localhost:3001.

Otros comandos del backend:

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta las pruebas de la API (base de datos en memoria) |
| `npm run seed` | Borra la base de datos y vuelve a cargar los datos de prueba |

Para usar PostgreSQL, copiar `backend/.env.example` como `backend/.env` y completar las variables `DB_*`. En cualquier entorno real, cambiar `JWT_SECRET`.

## Usuarios de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin1@iglesia.test | Admin2026! |
| Administrador | admin2@iglesia.test | Admin2026! |
| Administrador (cliente) | ivan@iglesia.test | Ivan2026! |
| Responsable | responsable@iglesia.test | Resp2026! |
| Voluntario | voluntario@iglesia.test | Volu2026! |
| Voluntario | voluntario2@iglesia.test | Volu2026! |

Son solo para pruebas (están en `backend/src/seed.js`). Antes de usar el sistema con datos reales, crear las cuentas de verdad y desactivar estas.

## Qué puede hacer cada rol

| Función | Voluntario | Responsable | Administrador |
|---|:---:|:---:|:---:|
| Ver actividades e inscribirse / cancelar | ✓ | ✓ | ✓ |
| Crear actividades, cerrarlas y ver inscritos | | ✓ (las suyas) | ✓ (todas) |
| Registrar personas atendidas y su seguimiento | | ✓ | ✓ |
| Panel de métricas | | ✓ | ✓ |
| Exportar a Excel | | | ✓ |
| Gestionar usuarios, roles y transferir el rol de administrador | | | ✓ |

Los permisos se validan en el servidor, no solo en la pantalla.

## Historias de usuario implementadas

| HU | Dónde está |
|---|---|
| 1 Inicio de sesión seguro | `routes/auth.js`, `pages/Login.jsx` (JWT, contraseñas con bcrypt) |
| 2 Roles de usuario y administrador | `middleware/auth.js`, `routes/usuarios.js`, `pages/Usuarios.jsx` |
| 3 Transferencia del rol administrativo | `POST /api/usuarios/transferir-admin`; no permite quedarse sin administradores |
| 4–6 Registrar, consultar/filtrar y cambiar estado de actividades | `routes/actividades.js`, `pages/Actividades*.jsx` |
| 7–8 Inscripción y cancelación de voluntarios | Un registro por voluntario y actividad (índice único); solo actividades abiertas |
| 9 Consulta de participantes | Visible solo para responsables y administradores |
| 10 Donación material opcional | Solo si la actividad lo permite; no se registra dinero |
| 11–12 Persona atendida e interés en estudios bíblicos | Exige consentimiento (dato sensible, Ley 29733) |
| 13 Ficha e historial | `pages/PersonaDetalle.jsx`, orden cronológico |
| 14–15 Seguimiento y próxima visita | Estados pendiente/completado, lista de pendientes y vencidos (sin notificaciones) |
| 16–17 Panel de métricas y consulta histórica | `routes/metricas.js`, `pages/Panel.jsx`; solo conteos, sin datos personales |
| 18 Exportación a Excel | `routes/exportar.js`; no incluye teléfono, dirección, edad ni observaciones |
| 19 Protección y minimización de datos | Control por rol en cada ruta, consentimiento, exportación reducida |
| 20 Diseño responsive | `styles.css` (menú plegable y tarjetas en celular) |
| 21 Guía básica de aprendizaje | `pages/Guia.jsx` (cambia según el rol) |
| 22–23 Taller y pruebas de usabilidad | Actividades del equipo con la iglesia (no son código) |

## Estructura

```
backend/
  src/models/index.js     modelos y relaciones (Usuario, Actividad, Inscripcion, Persona, Seguimiento)
  src/routes/             una ruta por módulo
  src/middleware/auth.js  autenticación y control de roles
  src/seed.js             datos de prueba
  test/api.test.js        pruebas de la API por historia de usuario
frontend/
  src/pages/              una pantalla por función
  src/components/         menú y componentes comunes
```

## Publicarlo en internet (Render)

El repositorio ya trae `render.yaml` y un `package.json` en la raíz con los comandos de compilación y arranque.

1. Subir esta carpeta a un repositorio de GitHub.
2. En https://render.com, entrar con la cuenta de GitHub, elegir **New → Blueprint** y seleccionar el repositorio.
3. Render instala, compila el frontend y arranca el servidor. Al terminar da una dirección del tipo `https://sistema-iglesia.onrender.com`.

En el plan gratuito el servicio se duerme tras 15 minutos sin uso (la primera visita tarda unos 50 segundos en despertar) y la base SQLite se reinicia con los datos de prueba cada vez que el servicio se reinicia o se vuelve a publicar. Para conservar datos reales hay que usar PostgreSQL (variables `DB_*`).

## Modo demo y modo real

El sistema tiene dos modos, que se eligen con la variable de entorno `MODO`:

| | Modo demo (por defecto) | Modo real (`MODO=real`) |
|---|---|---|
| Al arrancar por primera vez | Carga datos de prueba (actividades, personas, usuarios `@iglesia.test`) | Arranca **vacío**: solo crea el primer administrador |
| Cuentas | Las de prueba de la tabla de arriba | Solo la del administrador definido en `ADMIN_EMAIL` |
| Para qué sirve | Presentaciones, pruebas y capacitación | Uso diario en la iglesia |

### Pasar a uso real (en Render)

1. **Crear una base de datos permanente.** Por ejemplo, en https://neon.tech (plan gratuito, no se borra): crear un proyecto y copiar la *connection string* (`postgresql://...`).
   La base PostgreSQL gratuita de Render se elimina a los 30 días, por eso no se recomienda para datos reales.
2. En Render → servicio → **Environment**, agregar:

   | Variable | Valor |
   |---|---|
   | `MODO` | `real` |
   | `DATABASE_URL` | la connection string del paso 1 |
   | `ADMIN_NOMBRE` | nombre del administrador (ej. `Hno. Iván`) |
   | `ADMIN_EMAIL` | su correo real |
   | `ADMIN_PASSWORD` | una contraseña segura (mínimo 8 caracteres), que escribe el propio administrador |

   Mantener `JWT_SECRET`, `NODE_ENV` y `NODE_VERSION`.
3. **Manual Deploy → Deploy latest commit.** El log debe mostrar `Sistema iniciado vacío. Primer administrador: ...`.
4. El administrador entra con su correo, crea las cuentas de los responsables y voluntarios en **Usuarios**, y desde ahí el sistema se llena con el uso.

`ADMIN_*` solo se usa la primera vez (cuando no hay ningún usuario). Con `DATABASE_URL` los datos ya no se pierden al reiniciar o volver a publicar.
