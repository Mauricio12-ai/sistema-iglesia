import { DataTypes } from 'sequelize';
import { sequelize } from '../db.js';

export const ROLES = ['administrador', 'responsable', 'voluntario'];
export const TIPOS_ACTIVIDAD = [
  'Visita',
  'Desayuno misionero',
  'Campaña de salud',
  'Campaña de limpieza',
  'Entrega de bienes o materiales',
  'Apoyo a personas necesitadas',
  'Otra',
];
export const TIPOS_SEGUIMIENTO = ['Visita', 'Llamada', 'Mensaje', 'Estudio bíblico', 'Otro'];

// ---------------------------------------------------------------- Usuario
export const Usuario = sequelize.define('Usuario', {
  nombre: { type: DataTypes.STRING(100), allowNull: false, validate: { notEmpty: { msg: 'El nombre es obligatorio' } } },
  email: {
    type: DataTypes.STRING(120), allowNull: false, unique: true,
    validate: { isEmail: { msg: 'El correo no es válido' } },
    set(v) { this.setDataValue('email', String(v || '').trim().toLowerCase()); },
  },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  rol: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'voluntario', validate: { isIn: { args: [ROLES], msg: 'Rol no válido' } } },
  activo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, { tableName: 'usuarios' });

// Nunca devolver el hash de la contraseña en las respuestas.
Usuario.prototype.toJSON = function () {
  const v = { ...this.get() };
  delete v.passwordHash;
  return v;
};

// ---------------------------------------------------------------- Actividad
export const Actividad = sequelize.define('Actividad', {
  titulo: { type: DataTypes.STRING(150), allowNull: false, validate: { notEmpty: { msg: 'El título es obligatorio' } } },
  tipo: { type: DataTypes.STRING(60), allowNull: false, validate: { isIn: { args: [TIPOS_ACTIVIDAD], msg: 'Tipo de actividad no válido' } } },
  fecha: { type: DataTypes.DATEONLY, allowNull: false, validate: { isDate: { msg: 'La fecha no es válida' } } },
  hora: { type: DataTypes.STRING(5), allowNull: true },
  lugar: { type: DataTypes.STRING(150), allowNull: false, validate: { notEmpty: { msg: 'El lugar es obligatorio' } } },
  descripcion: { type: DataTypes.TEXT, allowNull: true },
  estado: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'abierta', validate: { isIn: { args: [['abierta', 'cerrada']], msg: 'Estado no válido' } } },
  admiteDonaciones: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
}, { tableName: 'actividades' });

// ---------------------------------------------------------------- Inscripción de voluntarios
export const Inscripcion = sequelize.define('Inscripcion', {
  estado: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'inscrito', validate: { isIn: [['inscrito', 'cancelado']] } },
  donacionMaterial: { type: DataTypes.STRING(200), allowNull: true },
}, {
  tableName: 'inscripciones',
  // Un voluntario solo puede tener un registro por actividad (evita inscripciones duplicadas).
  indexes: [{ unique: true, fields: ['actividadId', 'usuarioId'] }],
});

// ---------------------------------------------------------------- Persona atendida
export const Persona = sequelize.define('Persona', {
  nombres: { type: DataTypes.STRING(120), allowNull: false, validate: { notEmpty: { msg: 'El nombre es obligatorio' } } },
  telefono: { type: DataTypes.STRING(30), allowNull: true },
  referencia: { type: DataTypes.STRING(200), allowNull: true },
  edad: { type: DataTypes.INTEGER, allowNull: true, validate: { min: { args: [0], msg: 'Edad no válida' }, max: { args: [120], msg: 'Edad no válida' } } },
  necesidad: { type: DataTypes.STRING(200), allowNull: false, validate: { notEmpty: { msg: 'La necesidad identificada es obligatoria' } } },
  observaciones: { type: DataTypes.TEXT, allowNull: true },
  interesEstudiosBiblicos: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  // Ley 29733: el interés religioso es un dato sensible y requiere consentimiento expreso.
  consentimiento: {
    type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false,
    validate: { esVerdadero(v) { if (v !== true) throw new Error('Se requiere el consentimiento de la persona para registrar sus datos'); } },
  },
  fechaConsentimiento: { type: DataTypes.DATE, allowNull: true },
}, { tableName: 'personas' });

// ---------------------------------------------------------------- Seguimiento
export const Seguimiento = sequelize.define('Seguimiento', {
  fecha: { type: DataTypes.DATEONLY, allowNull: false, validate: { isDate: { msg: 'La fecha no es válida' } } },
  tipo: { type: DataTypes.STRING(30), allowNull: false, validate: { isIn: { args: [TIPOS_SEGUIMIENTO], msg: 'Tipo de seguimiento no válido' } } },
  observaciones: { type: DataTypes.TEXT, allowNull: true },
  estado: { type: DataTypes.STRING(12), allowNull: false, defaultValue: 'completado', validate: { isIn: { args: [['pendiente', 'completado']], msg: 'Estado no válido' } } },
}, { tableName: 'seguimientos' });

// ---------------------------------------------------------------- Relaciones
Actividad.belongsTo(Usuario, { as: 'responsable', foreignKey: 'responsableId' });
Usuario.hasMany(Actividad, { as: 'actividadesACargo', foreignKey: 'responsableId' });

Actividad.hasMany(Inscripcion, { as: 'inscripciones', foreignKey: 'actividadId', onDelete: 'CASCADE' });
Inscripcion.belongsTo(Actividad, { as: 'actividad', foreignKey: 'actividadId' });
Usuario.hasMany(Inscripcion, { as: 'inscripciones', foreignKey: 'usuarioId' });
Inscripcion.belongsTo(Usuario, { as: 'voluntario', foreignKey: 'usuarioId' });

Persona.belongsTo(Actividad, { as: 'actividad', foreignKey: 'actividadId' });
Actividad.hasMany(Persona, { as: 'personas', foreignKey: 'actividadId' });
Persona.belongsTo(Usuario, { as: 'registradoPor', foreignKey: 'registradoPorId' });

Persona.hasMany(Seguimiento, { as: 'seguimientos', foreignKey: 'personaId', onDelete: 'CASCADE' });
Seguimiento.belongsTo(Persona, { as: 'persona', foreignKey: 'personaId' });
Seguimiento.belongsTo(Usuario, { as: 'responsable', foreignKey: 'responsableId' });

export { sequelize };
